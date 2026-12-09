/* global process */

/*
 * POST /api/audit  { email, siteUrl, website (honeypot), source, page, utm*, submissionId }
 *
 * Runs the free lead-leak audit on the visitor's homepage and returns the report as JSON:
 *   1. validate the email and the address (https:// added if missing; the homepage is audited)
 *   2. SSRF gate (api/_audit/net.js): public hosts only, every redirect hop re-checked
 *   3. fetch the homepage, robots.txt and the sitemap; run Google PageSpeed Insights (mobile)
 *   4. score it (api/_audit/analyze.js documents the checks and weights)
 *   5. email the report to the visitor (reply-to John) and a summary to John, via Resend,
 *      exactly like api/contact.js. If email fails, the page still gets the report.
 * Env: RESEND_API_KEY, RESEND_FROM_EMAIL (optional), CONTACT_NOTIFICATION_EMAIL (optional),
 *      PSI_API_KEY (optional; PageSpeed works without one at low volume).
 */

import { AuditFetchError, assertPublicHost, assertPublicUrl, safeFetch } from './_audit/net.js';
import { buildReport, extractPsi, looksLikeSitemap, parseRobots } from './_audit/analyze.js';
import { renderFailureNotification, renderNotification, renderReportEmail } from './_audit/email.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 4; // audits are heavier than a contact form
const MAX_BODY_LENGTH = 20_000;
const TOTAL_BUDGET_MS = 50_000; // leaves ~10 s of the 60 s function limit for email + response
const PSI_TIMEOUT_MS = 40_000;
const EMAIL_TIMEOUT_MS = 8_000;
const JOHN_INBOX = 'theprovidersystem@gmail.com';
const requestTimestampsByIp = new Map();

const normalizeField = (value, maxLength = 500) => String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);

const getHeader = (req, name) => {
    const value = req.headers?.[name];
    return Array.isArray(value) ? value[0] : value || '';
};

const getClientIp = (req) => {
    const forwardedFor = getHeader(req, 'x-forwarded-for');
    return normalizeField(forwardedFor.split(',')[0] || req.socket?.remoteAddress || 'unknown', 100);
};

// Same sliding-window throttle as api/contact.js (per warm instance).
const consumeRateLimit = (ip) => {
    const now = Date.now();
    const recentRequests = (requestTimestampsByIp.get(ip) || [])
        .filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);

    if (recentRequests.length >= RATE_LIMIT_MAX_REQUESTS) {
        const retryAfterMs = RATE_LIMIT_WINDOW_MS - (now - recentRequests[0]);
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
    }

    recentRequests.push(now);
    requestTimestampsByIp.set(ip, recentRequests);

    if (requestTimestampsByIp.size > 500) {
        for (const [storedIp, timestamps] of requestTimestampsByIp) {
            if (timestamps.every((timestamp) => now - timestamp >= RATE_LIMIT_WINDOW_MS)) {
                requestTimestampsByIp.delete(storedIp);
            }
        }
    }
    return { allowed: true, retryAfterSeconds: 0 };
};

const parseBody = (body) => {
    if (typeof body === 'string') return JSON.parse(body);
    return body && typeof body === 'object' ? body : {};
};

// `website` is the spam trap (as in api/contact.js); the visitor's site travels as `siteUrl`.
const isHoneypotSpam = (body) => Boolean(normalizeField(body.website, 200));

/** "Acme.com/plumbing " -> { url: https://acme.com/, schemeGiven: false } */
export function normalizeSiteInput(value) {
    const trimmed = String(value ?? '').trim().slice(0, 300);
    if (!trimmed) return null;
    if (/\s/.test(trimmed)) throw new AuditFetchError('invalid_url', 'That does not look like a website address.');
    const schemeGiven = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
    const withScheme = schemeGiven ? trimmed : `https://${trimmed.replace(/^\/+/, '')}`;
    const url = assertPublicUrl(withScheme);
    return { url: new URL('/', url), schemeGiven };
}

const attributionLines = (body, req) => {
    const line = (label, value) => `${label}: ${value || 'Not provided'}`;
    return [
        line('Source', normalizeField(body.source || 'audit', 80)),
        line('Page', normalizeField(body.page, 500)),
        line('Landing page', normalizeField(body.landingPage, 500)),
        line('Referrer', normalizeField(body.referrer, 1000)),
        line('UTM source', normalizeField(body.utmSource, 200)),
        line('UTM medium', normalizeField(body.utmMedium, 200)),
        line('UTM campaign', normalizeField(body.utmCampaign, 200)),
        line('UTM term', normalizeField(body.utmTerm, 200)),
        line('UTM content', normalizeField(body.utmContent, 200)),
        line('User agent', normalizeField(getHeader(req, 'user-agent'), 500)),
    ];
};

async function sendEmail(payload, idempotencyKey) {
    if (!process.env.RESEND_API_KEY) {
        console.error('Audit email unavailable: RESEND_API_KEY is not configured.');
        return false;
    }
    try {
        const headers = {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
        };
        if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers,
            signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
            body: JSON.stringify({
                from: process.env.RESEND_FROM_EMAIL || 'The Provider System <notifications@mail.theprovidersystem.com>',
                ...payload,
            }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            console.error('Resend API error (audit):', data);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Audit email error:', error);
        return false;
    }
}

async function runPageSpeed(url, timeoutMs) {
    if (timeoutMs < 5_000) return { measured: false, reason: 'no_time' };
    const params = new URLSearchParams({ url, strategy: 'mobile', category: 'performance' });
    if (process.env.PSI_API_KEY) params.set('key', process.env.PSI_API_KEY);
    try {
        const response = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, {
            signal: AbortSignal.timeout(timeoutMs),
            headers: { Accept: 'application/json' },
        });
        const json = await response.json().catch(() => null);
        if (!response.ok || !json) {
            console.error('PageSpeed Insights error:', response.status, json?.error?.message || '');
            return { measured: false, reason: response.status === 429 ? 'quota' : 'error' };
        }
        return extractPsi(json);
    } catch (error) {
        console.error('PageSpeed Insights failed:', error?.name === 'TimeoutError' ? 'timeout' : error);
        return { measured: false, reason: error?.name === 'TimeoutError' ? 'timeout' : 'error' };
    }
}

async function fetchHomepage(target) {
    try {
        return await safeFetch(target.url);
    } catch (error) {
        // "acme.com" typed without a scheme: if https:// doesn't answer, try the plain address.
        if (!target.schemeGiven && target.url.protocol === 'https:' && ['tls', 'connect', 'timeout'].includes(error.code)) {
            const plain = new URL(target.url.href);
            plain.protocol = 'http:';
            return safeFetch(plain);
        }
        throw error;
    }
}

async function inspectRobotsAndSitemap(finalUrl) {
    const origin = new URL(finalUrl).origin;
    const robots = { present: false, blocksAll: false, sitemaps: [] };
    try {
        const response = await safeFetch(`${origin}/robots.txt`, { maxBytes: 512 * 1024, truncate: true, accept: 'text/plain,*/*;q=0.5' });
        const isHtml = /text\/html/i.test(String(response.headers['content-type'] || '')) || /<html\b/i.test(response.body.slice(0, 500));
        if (response.status === 200 && !isHtml) {
            Object.assign(robots, { present: true, ...parseRobots(response.body) });
        }
    } catch (error) {
        robots.error = error.code || 'error';
    }

    const candidates = [...new Set([
        ...robots.sitemaps.slice(0, 2),
        `${origin}/sitemap.xml`,
        `${origin}/sitemap_index.xml`,
        `${origin}/wp-sitemap.xml`,
    ])];
    const results = await Promise.allSettled(candidates.map(async (candidate) => {
        const response = await safeFetch(candidate, { maxBytes: 256 * 1024, truncate: true, accept: 'application/xml,text/xml,*/*;q=0.5' });
        if (response.status === 200 && looksLikeSitemap(response.body)) return candidate;
        throw new Error('not a sitemap');
    }));
    const hit = results.find((result) => result.status === 'fulfilled');
    const allNetworkErrors = results.every((result) => result.status === 'rejected' && result.reason instanceof AuditFetchError);
    let path = '';
    if (hit) {
        const url = new URL(hit.value);
        path = url.origin === origin ? url.pathname : url.href;
    }
    return { robots, sitemap: { found: Boolean(hit), path, unknown: !hit && allNetworkErrors } };
}

const FRIENDLY_FETCH_ERROR = {
    dns: 'We couldn’t find that site. Check the address and try again.',
    connect: 'We couldn’t open that site. Check the address and try again.',
    timeout: 'That site took too long to open (over 8 seconds). Check the address and try again.',
    tls: 'We couldn’t open that site securely (its security certificate has a problem). Check the address and try again.',
    redirects: 'That site keeps redirecting, so we couldn’t open it. Check the address and try again.',
    too_large: 'That page is too large for us to check.',
};

export default async function handler(req, res) {
    const startedAt = Date.now();
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed.' });
    }

    let body;
    try {
        const bodyLength = typeof req.body === 'string' ? req.body.length : JSON.stringify(req.body || {}).length;
        if (bodyLength > MAX_BODY_LENGTH) return res.status(413).json({ error: 'The request is too large.' });
        body = parseBody(req.body);
    } catch {
        return res.status(400).json({ error: 'The request body is invalid.' });
    }

    if (isHoneypotSpam(body)) return res.status(200).json({ success: true });

    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 320);
    if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ error: 'Enter an email address we can send the report to.', field: 'email' });
    }

    let target;
    try {
        target = normalizeSiteInput(body.siteUrl);
    } catch (error) {
        return res.status(400).json({ error: error.message, field: 'siteUrl' });
    }
    if (!target) return res.status(400).json({ error: 'Enter your website address.', field: 'siteUrl' });

    const rateLimit = consumeRateLimit(getClientIp(req));
    if (!rateLimit.allowed) {
        res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
        return res.status(429).json({ error: 'That’s a lot of audits in a few minutes. Try again in a little while.' });
    }

    const submissionId = normalizeField(body.submissionId, 120).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
    const attribution = attributionLines(body, req);
    const tellJohnItFailed = async (reason) => {
        const note = renderFailureNotification({ email, siteUrl: target.url.href, reason, attribution });
        return sendEmail({
            to: process.env.CONTACT_NOTIFICATION_EMAIL || JOHN_INBOX,
            reply_to: email,
            subject: note.subject,
            text: note.text,
        }, submissionId ? `audit-failed-${submissionId}` : undefined);
    };

    // Fail fast on hosts that resolve to private space (the socket-level lookup re-checks anyway).
    try {
        await assertPublicHost(target.url.hostname);
    } catch (error) {
        if (error.code === 'dns') {
            await tellJohnItFailed('domain does not resolve');
            return res.status(422).json({ error: FRIENDLY_FETCH_ERROR.dns, field: 'siteUrl' });
        }
        return res.status(400).json({ error: error.message, field: 'siteUrl' });
    }

    let page;
    try {
        page = await fetchHomepage(target);
    } catch (error) {
        if (error.code === 'blocked_url' || error.code === 'invalid_url') {
            return res.status(400).json({ error: error.message, field: 'siteUrl' });
        }
        console.error('Audit fetch failed:', target.url.href, error.code || error);
        await tellJohnItFailed(`homepage fetch failed (${error.code || 'error'})`);
        return res.status(422).json({ error: FRIENDLY_FETCH_ERROR[error.code] || FRIENDLY_FETCH_ERROR.connect, field: 'siteUrl' });
    }

    const contentType = String(page.headers['content-type'] || '');
    if (page.status >= 400) {
        const server = String(page.headers.server || '').toLowerCase();
        const challenged = [401, 403, 429, 503].includes(page.status)
            && (server.includes('cloudflare') || page.headers['cf-mitigated'] || /captcha|challenge|access denied|attention required/i.test(page.body.slice(0, 5000)));
        const told = await tellJohnItFailed(`homepage answered HTTP ${page.status}${challenged ? ' (bot protection)' : ''}`);
        return res.status(422).json({
            error: challenged
                ? `That site turned our checker away (its security settings block automated visits), so we couldn’t run the audit.${told ? ' We’ve let John know; he’ll look at it by hand and email you.' : ''}`
                : `That site answered with an error (${page.status}), so we couldn’t check it. Check the address and try again.`,
            field: 'siteUrl',
        });
    }
    if (contentType && !/html|xml/i.test(contentType)) {
        return res.status(422).json({ error: 'That address doesn’t lead to a web page. Enter your homepage address.', field: 'siteUrl' });
    }

    const remaining = () => TOTAL_BUDGET_MS - (Date.now() - startedAt);
    const [speed, crawl] = await Promise.all([
        runPageSpeed(page.url, Math.min(PSI_TIMEOUT_MS, remaining())),
        inspectRobotsAndSitemap(page.url),
    ]);

    const report = buildReport(page.body, {
        inputUrl: target.url.href,
        finalUrl: page.url,
        headers: page.headers,
        upgradedToHttps: target.url.protocol === 'http:' ? page.url.startsWith('https:') : page.redirects.length > 0 && page.url.startsWith('https:'),
        robots: crawl.robots,
        sitemap: crawl.sitemap,
        speed,
    });

    const visitorEmail = renderReportEmail(report);
    const notification = renderNotification(report, { email, attribution });
    const [visitorSent, johnSent] = await Promise.all([
        sendEmail({
            to: email,
            reply_to: JOHN_INBOX,
            subject: visitorEmail.subject,
            html: visitorEmail.html,
            text: visitorEmail.text,
        }, submissionId ? `audit-report-${submissionId}` : undefined),
        sendEmail({
            to: process.env.CONTACT_NOTIFICATION_EMAIL || JOHN_INBOX,
            reply_to: email,
            subject: notification.subject,
            text: notification.text,
        }, submissionId ? `audit-notify-${submissionId}` : undefined),
    ]);
    if (!johnSent) console.error('Audit notification to John failed for', email, report.site.url);

    return res.status(200).json({
        ok: true,
        report,
        email: { sent: visitorSent, to: email },
        tookMs: Date.now() - startedAt,
    });
}
