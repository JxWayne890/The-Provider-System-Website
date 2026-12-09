/*
 * SSRF-safe fetching for the lead-leak audit.
 *
 * Every request (and every redirect hop) goes through the same gate:
 *   - http/https only, default ports only, no credentials in the URL
 *   - no IP literals, no localhost / .local / .internal / single-label hosts
 *   - DNS is resolved by OUR lookup function, which rejects private, loopback, link-local,
 *     CGNAT, metadata, multicast and reserved ranges (IPv4 and IPv6, including IPv4-mapped /
 *     NAT64 / 6to4 forms). The socket connects to the exact address that was checked, so a
 *     DNS answer cannot change between the check and the connection (no rebinding window).
 *   - max 5 redirects, one deadline for the whole chain (8 s by default), body capped (3 MB).
 * Files under api/_audit are helpers: Vercel does not turn underscore folders into functions.
 */

import { Buffer } from 'node:buffer';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';

export const FETCH_TIMEOUT_MS = 8_000;
export const MAX_BODY_BYTES = 3 * 1024 * 1024;
export const MAX_REDIRECTS = 5;
export const USER_AGENT =
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 '
    + 'ProviderSystemAudit/1.0 (+https://theprovidersystem.com/audit)';

export class AuditFetchError extends Error {
    constructor(code, message) {
        super(message);
        this.name = 'AuditFetchError';
        this.code = code;
    }
}

// ---------------------------------------------------------------- address policy --

const blockedV4 = new net.BlockList();
[
    ['0.0.0.0', 8], // "this" network
    ['10.0.0.0', 8], // private
    ['100.64.0.0', 10], // carrier-grade NAT
    ['127.0.0.0', 8], // loopback
    ['169.254.0.0', 16], // link-local, cloud metadata (169.254.169.254)
    ['172.16.0.0', 12], // private
    ['192.0.0.0', 24], // IETF protocol assignments
    ['192.0.2.0', 24], // TEST-NET-1
    ['192.88.99.0', 24], // 6to4 relay anycast
    ['192.168.0.0', 16], // private
    ['198.18.0.0', 15], // benchmarking
    ['198.51.100.0', 24], // TEST-NET-2
    ['203.0.113.0', 24], // TEST-NET-3
    ['224.0.0.0', 4], // multicast
    ['240.0.0.0', 4], // reserved + broadcast
].forEach(([address, prefix]) => blockedV4.addSubnet(address, prefix, 'ipv4'));

const blockedV6 = new net.BlockList();
[
    ['::', 128], // unspecified
    ['::1', 128], // loopback
    ['::', 96], // IPv4-compatible (deprecated)
    ['100::', 64], // discard
    ['2001::', 23], // IETF protocol assignments (Teredo, ORCHID, ...)
    ['2001:db8::', 32], // documentation
    ['fc00::', 7], // unique local (includes AWS fd00:ec2::254 metadata)
    ['fe80::', 10], // link-local
    ['fec0::', 10], // site-local (deprecated)
    ['ff00::', 8], // multicast
].forEach(([address, prefix]) => blockedV6.addSubnet(address, prefix, 'ipv6'));

const expandV6 = (address) => {
    // Returns 8 hextets as numbers, or null. Handles "::" and a dotted IPv4 tail.
    let text = address.toLowerCase().split('%')[0];
    const tail = text.match(/(\d+\.\d+\.\d+\.\d+)$/);
    if (tail) {
        const parts = tail[1].split('.').map(Number);
        if (parts.some((part) => part > 255)) return null;
        text = text.slice(0, -tail[1].length)
            + `${((parts[0] << 8) | parts[1]).toString(16)}:${((parts[2] << 8) | parts[3]).toString(16)}`;
    }
    const halves = text.split('::');
    if (halves.length > 2) return null;
    const head = halves[0] ? halves[0].split(':') : [];
    const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
    const groups = [...head, ...Array(Math.max(fill, 0)).fill('0'), ...rest];
    if (groups.length !== 8) return null;
    const numbers = groups.map((group) => parseInt(group, 16));
    return numbers.some((value) => Number.isNaN(value) || value > 0xffff) ? null : numbers;
};

const v4FromHextets = (high, low) => `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;

export function isBlockedAddress(address) {
    const family = net.isIP(address);
    if (family === 4) return blockedV4.check(address, 'ipv4');
    if (family !== 6) return true;
    if (blockedV6.check(address, 'ipv6')) return true;
    const h = expandV6(address);
    if (!h) return true;
    // IPv4-mapped ::ffff:a.b.c.d
    if (h.slice(0, 5).every((value) => value === 0) && h[5] === 0xffff) {
        return isBlockedAddress(v4FromHextets(h[6], h[7]));
    }
    // NAT64 64:ff9b::/96
    if (h[0] === 0x64 && h[1] === 0xff9b && h.slice(2, 6).every((value) => value === 0)) {
        return isBlockedAddress(v4FromHextets(h[6], h[7]));
    }
    // 6to4 2002:wwxx:yyzz::/16 embeds an IPv4 address
    if (h[0] === 0x2002) return isBlockedAddress(v4FromHextets(h[1], h[2]));
    return false;
}

const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home', '.intranet', '.corp', '.arpa', '.test', '.invalid', '.example'];

/** Throws AuditFetchError if the URL is not something we will ever request. Returns a URL. */
export function assertPublicUrl(input) {
    let url;
    try {
        url = input instanceof URL ? new URL(input.href) : new URL(input);
    } catch {
        throw new AuditFetchError('invalid_url', 'That does not look like a website address.');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new AuditFetchError('invalid_url', 'Only normal website addresses (http or https) can be checked.');
    }
    if (url.username || url.password) {
        throw new AuditFetchError('invalid_url', 'Leave any username or password out of the address.');
    }
    if (url.port && !((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443'))) {
        throw new AuditFetchError('blocked_url', 'Use your site’s normal address, without a port number.');
    }
    const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
    if (net.isIP(host)) {
        throw new AuditFetchError('blocked_url', 'Enter your website’s name (like yourbusiness.com), not an IP address.');
    }
    if (
        host === 'localhost'
        || !host.includes('.')
        || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
    ) {
        throw new AuditFetchError('blocked_url', 'That address isn’t a public website we can check.');
    }
    return url;
}

/**
 * DNS lookup used for every socket we open. Resolves all addresses and refuses the host if ANY
 * of them is non-public (a public A record next to a private one is a classic rebinding trick).
 */
export function safeLookup(hostname, options, callback) {
    const opts = typeof options === 'function' ? {} : (options || {});
    const done = typeof options === 'function' ? options : callback;
    dns.lookup(hostname, { all: true, family: opts.family || 0, hints: opts.hints }, (error, addresses) => {
        if (error) {
            done(new AuditFetchError('dns', 'That address could not be found. Check the spelling.'));
            return;
        }
        const list = (addresses || []).filter((entry) => entry && entry.address);
        if (!list.length || list.some((entry) => isBlockedAddress(entry.address))) {
            done(new AuditFetchError('blocked_url', 'That address points to a private network, so it can’t be checked.'));
            return;
        }
        if (opts.all) done(null, list);
        else done(null, list[0].address, list[0].family);
    });
}

/** Resolve once up front so obviously-private hosts fail fast with a clear message. */
export function assertPublicHost(hostname) {
    return new Promise((resolve, reject) => {
        safeLookup(hostname, { all: true }, (error, list) => (error ? reject(error) : resolve(list)));
    });
}

// ------------------------------------------------------------------- the request --

function requestOnce(url, { deadline, maxBytes, truncate, accept }) {
    return new Promise((resolve, reject) => {
        const remaining = deadline - Date.now();
        if (remaining <= 0) {
            reject(new AuditFetchError('timeout', 'The site took too long to respond.'));
            return;
        }
        const transport = url.protocol === 'https:' ? https : http;
        const req = transport.request(url, {
            method: 'GET',
            lookup: safeLookup,
            agent: false,
            headers: {
                'User-Agent': USER_AGENT,
                Accept: accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
            },
        });

        let settled = false;
        const finish = (error, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (error) reject(error);
            else resolve(value);
        };
        const timer = setTimeout(() => {
            req.destroy(new AuditFetchError('timeout', 'The site took too long to respond.'));
        }, remaining);

        req.on('error', (error) => {
            if (error instanceof AuditFetchError) finish(error);
            else if (/CERT|SSL|TLS|self.signed|altname/i.test(`${error.code} ${error.message}`)) {
                finish(new AuditFetchError('tls', 'The site’s security certificate is not valid.'));
            } else if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') {
                finish(new AuditFetchError('dns', 'That address could not be found. Check the spelling.'));
            } else {
                finish(new AuditFetchError('connect', 'We couldn’t connect to that site.'));
            }
        });

        req.on('response', (res) => {
            const status = res.statusCode || 0;
            const headers = res.headers;
            if (status >= 300 && status < 400 && headers.location) {
                res.resume();
                finish(null, { status, headers, redirect: headers.location, body: '' });
                return;
            }
            const encoding = String(headers['content-encoding'] || '').toLowerCase().trim();
            let stream = res;
            if (encoding === 'gzip' || encoding === 'x-gzip') stream = res.pipe(zlib.createGunzip());
            else if (encoding === 'deflate') stream = res.pipe(zlib.createInflate());
            else if (encoding === 'br') stream = res.pipe(zlib.createBrotliDecompress());

            const declared = Number(headers['content-length'] || 0);
            if (!encoding && declared > maxBytes && !truncate) {
                res.destroy();
                finish(new AuditFetchError('too_large', 'That page is too large to check.'));
                return;
            }

            const chunks = [];
            let size = 0;
            let truncated = false;
            stream.on('data', (chunk) => {
                if (settled) return;
                size += chunk.length;
                if (size > maxBytes) {
                    if (!truncate) {
                        res.destroy();
                        finish(new AuditFetchError('too_large', 'That page is too large to check.'));
                        return;
                    }
                    chunks.push(chunk.subarray(0, chunk.length - (size - maxBytes)));
                    truncated = true;
                    res.destroy();
                    finish(null, { status, headers, body: Buffer.concat(chunks).toString('utf8'), truncated });
                    return;
                }
                chunks.push(chunk);
            });
            stream.on('end', () => finish(null, { status, headers, body: Buffer.concat(chunks).toString('utf8'), truncated }));
            stream.on('error', () => {
                if (chunks.length) finish(null, { status, headers, body: Buffer.concat(chunks).toString('utf8'), truncated: true });
                else finish(new AuditFetchError('connect', 'The site sent a response we couldn’t read.'));
            });
            res.on('aborted', () => finish(new AuditFetchError('connect', 'The site closed the connection.')));
        });

        req.end();
    });
}

/**
 * GET a public URL, following up to 5 redirects, each hop re-checked.
 * Resolves { url, status, headers, body, redirects, truncated }. Rejects AuditFetchError.
 */
export async function safeFetch(input, {
    timeoutMs = FETCH_TIMEOUT_MS,
    maxBytes = MAX_BODY_BYTES,
    truncate = false,
    accept,
} = {}) {
    const deadline = Date.now() + timeoutMs;
    let url = assertPublicUrl(input);
    const redirects = [];
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        const result = await requestOnce(url, { deadline, maxBytes, truncate, accept });
        if (!result.redirect) {
            return { ...result, url: url.href, redirects };
        }
        if (hop === MAX_REDIRECTS) {
            throw new AuditFetchError('redirects', 'That site redirects too many times.');
        }
        let next;
        try {
            next = new URL(result.redirect, url);
        } catch {
            throw new AuditFetchError('redirects', 'That site redirects to an invalid address.');
        }
        redirects.push(next.href);
        url = assertPublicUrl(next);
    }
    throw new AuditFetchError('redirects', 'That site redirects too many times.');
}
