// "Grade my website" — fetches a public homepage and scores the basics a
// service business needs. Fast, no third-party APIs.
import { lookup } from 'node:dns/promises';
import net from 'node:net';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const hits = new Map();

const clientIp = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';

function limited(ip) {
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_PER_WINDOW) return true;
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 1000) hits.clear();
    return false;
}

function isPrivate(ip) {
    if (net.isIPv6(ip)) {
        const v = ip.toLowerCase();
        return v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80') || v.startsWith('::ffff:127.') || v === '::';
    }
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

async function assertPublic(url) {
    if (!/^https?:$/.test(url.protocol)) throw new Error('Only http and https sites can be checked.');
    if (url.port && !['80', '443'].includes(url.port)) throw new Error('That address cannot be checked.');
    const host = url.hostname;
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('That address cannot be checked.');
    const { address } = await lookup(host);
    if (isPrivate(address)) throw new Error('That address cannot be checked.');
}

async function fetchPublic(startUrl) {
    let url = startUrl;
    const started = Date.now();
    for (let hop = 0; hop < 4; hop += 1) {
        await assertPublic(url);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 9000);
        const res = await fetch(url, {
            redirect: 'manual',
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ProviderSystemGrader/1.0)' },
        }).finally(() => clearTimeout(timer));
        if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
            url = new URL(res.headers.get('location'), url);
            continue;
        }
        const reader = res.body?.getReader();
        let html = '';
        let size = 0;
        if (reader) {
            const decoder = new TextDecoder();
            while (size < 1_500_000) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.length;
                html += decoder.decode(value, { stream: true });
            }
            reader.cancel().catch(() => {});
        }
        return { finalUrl: url, status: res.status, html, size, ms: Date.now() - started };
    }
    throw new Error('That site redirects too many times.');
}

const has = (re, html) => re.test(html);

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
    if (limited(clientIp(req))) return res.status(429).json({ error: 'Too many checks. Try again in a few minutes.' });

    let raw = String(req.query?.url || '').trim().slice(0, 300);
    if (!raw) return res.status(400).json({ error: 'Enter your website address.' });
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;

    let target;
    try {
        target = new URL(raw);
    } catch {
        return res.status(400).json({ error: 'That does not look like a website address.' });
    }

    let page;
    try {
        page = await fetchPublic(target);
    } catch (error) {
        const msg = error.name === 'AbortError' ? 'The site took longer than 9 seconds to answer.' : error.message;
        return res.status(200).json({ unreachable: true, error: msg || 'We could not reach that site.' });
    }

    const html = page.html;
    const head = html.slice(0, 60_000);
    const title = (head.match(/<title[^>]*>([^<]{0,140})/i) || [])[1]?.trim() || '';
    const year = new Date().getFullYear();
    const yearsFound = [...html.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => Number(m[1]));
    const copyrightYear = yearsFound.length ? Math.max(...yearsFound) : null;

    // Sites that build their page with JavaScript send an almost-empty HTML shell.
    // We can't run their JavaScript, so content checks become "unknown" instead of failing.
    const bodyHtml = (html.match(/<body[\s\S]*$/i) || [html])[0];
    const visibleText = bodyHtml
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z#0-9]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const jsShell = visibleText.length < 250;
    const content = (pass) => (jsShell ? null : pass);

    const checks = [
        {
            key: 'https',
            label: 'Secure (https)',
            pass: page.finalUrl.protocol === 'https:',
            tip: 'Browsers mark sites without https as "Not secure" — customers notice.',
        },
        {
            key: 'speed',
            label: 'Loads fast',
            pass: page.ms < 1800,
            value: `${(page.ms / 1000).toFixed(1)}s`,
            tip: 'Over half of mobile visitors leave if a page takes more than 3 seconds.',
        },
        {
            key: 'mobile',
            label: 'Built for phones',
            pass: has(/<meta[^>]+name=["']viewport["']/i, head),
            tip: 'Most of your customers find you on a phone.',
        },
        {
            key: 'call',
            label: 'Tap-to-call button',
            pass: content(has(/href=["']tel:/i, html)),
            tip: 'One tap should call you. No copying numbers.',
        },
        {
            key: 'form',
            label: 'Quote / contact form',
            pass: content(has(/<form[\s>]/i, html) || has(/(typeform|jotform|hsforms|calendly|gohighlevel|leadconnector)/i, html)),
            tip: 'People who will not call at 10pm will fill a form.',
        },
        {
            key: 'title',
            label: 'Google title tag',
            pass: title.length >= 15 && title.length <= 70,
            value: title ? `"${title.slice(0, 60)}${title.length > 60 ? '…' : ''}"` : 'missing',
            tip: 'Your title is the blue link people click in Google.',
        },
        {
            key: 'description',
            label: 'Google description',
            pass: has(/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{50,}/i, head) || has(/<meta[^>]+content=["'][^"']{50,}["'][^>]+name=["']description["']/i, head),
            tip: 'The two lines under your link that convince people to click.',
        },
        {
            key: 'schema',
            label: 'Business info for Google',
            pass: has(/application\/ld\+json/i, html) && has(/(LocalBusiness|Organization|Plumber|Roofing|HVAC|Electrician|HomeAndConstructionBusiness|ProfessionalService)/i, html),
            tip: 'Structured data tells Google your services, hours and service area.',
        },
        {
            key: 'h1',
            label: 'Clear main headline',
            pass: content(has(/<h1[\s>]/i, html)),
            tip: 'Visitors decide in 5 seconds whether you do what they need.',
        },
        {
            key: 'fresh',
            label: 'Looks up to date',
            pass: jsShell && !copyrightYear ? null : copyrightYear ? copyrightYear >= year - 1 : true,
            value: copyrightYear ? `© ${copyrightYear}` : undefined,
            tip: 'An old copyright year quietly says "nobody runs this site."',
        },
    ];

    checks.push({
        key: 'readable',
        label: 'Content Google can read',
        pass: !jsShell,
        value: jsShell ? 'page is built by JavaScript' : undefined,
        tip: 'Your words only appear after JavaScript runs. Google can be slow to see them, and some AI search tools never do.',
    });
    for (const c of checks) {
        if (c.pass === null) c.tip = 'Could not check: this page is built with JavaScript.';
    }

    const known = checks.filter((c) => c.pass !== null);
    const passed = known.filter((c) => c.pass).length;
    const score = Math.round((passed / known.length) * 100);
    const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'F';

    return res.status(200).json({
        url: page.finalUrl.toString(),
        host: page.finalUrl.hostname.replace(/^www\./, ''),
        status: page.status,
        score,
        grade,
        loadMs: page.ms,
        checks,
    });
}
