/* global process */
// "Is this you?" — finds a business on Google (Places API, New) so the homepage
// mockup can be filled with its real rating, reviews, hours and photo.
// Needs GOOGLE_PLACES_API_KEY in the Vercel project. Without it the endpoint
// answers { disabled: true } and the homepage quietly skips the lookup.

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 12;
const hits = new Map();
const cache = new Map();

const FIELD_MASK = [
    'places.id',
    'places.displayName',
    'places.primaryTypeDisplayName',
    'places.formattedAddress',
    'places.addressComponents',
    'places.nationalPhoneNumber',
    'places.rating',
    'places.userRatingCount',
    'places.reviews',
    'places.regularOpeningHours.weekdayDescriptions',
    'places.websiteUri',
    'places.photos',
    'places.businessStatus',
].join(',');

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

async function photoUri(name, key) {
    if (!name) return null;
    try {
        const res = await fetch(
            `https://places.googleapis.com/v1/${name}/media?maxWidthPx=1400&skipHttpRedirect=true`,
            { headers: { 'X-Goog-Api-Key': key } }
        );
        if (!res.ok) return null;
        const data = await res.json();
        return data.photoUri || null;
    } catch {
        return null;
    }
}

function cityOf(components = []) {
    const locality = components.find((c) => c.types?.includes('locality'));
    return locality?.longText || locality?.shortText || '';
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) return res.status(200).json({ disabled: true, results: [] });

    const q = String(req.query?.q || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (q.length < 3) return res.status(400).json({ error: 'Type a little more of the business name.' });

    const cacheKey = q.toLowerCase();
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.at < 60 * 60 * 1000) return res.status(200).json(cached.body);

    if (limited(clientIp(req))) {
        return res.status(429).json({ error: 'Too many lookups. Try again in a few minutes.' });
    }

    try {
        const search = await fetch('https://places.googleapis.com/v1/places:searchText', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': key,
                'X-Goog-FieldMask': FIELD_MASK,
            },
            // Bias toward Texas when no state was typed.
            body: JSON.stringify({ textQuery: /,|\btx\b|texas/i.test(q) ? q : `${q} Texas`, pageSize: 3 }),
        });

        if (!search.ok) {
            console.error('Places search failed', search.status, await search.text());
            return res.status(502).json({ error: 'Google lookup is unavailable right now.' });
        }

        const data = await search.json();
        const places = (data.places || []).filter((p) => p.businessStatus !== 'CLOSED_PERMANENTLY').slice(0, 3);

        const results = await Promise.all(
            places.map(async (p) => ({
                id: p.id,
                name: p.displayName?.text || 'Unknown business',
                category: p.primaryTypeDisplayName?.text || '',
                address: p.formattedAddress || '',
                city: cityOf(p.addressComponents),
                phone: p.nationalPhoneNumber || '',
                rating: typeof p.rating === 'number' ? p.rating : null,
                reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
                website: p.websiteUri || '',
                hours: p.regularOpeningHours?.weekdayDescriptions || [],
                reviews: (p.reviews || [])
                    .filter((r) => (r.rating || 0) >= 4 && r.text?.text)
                    .slice(0, 3)
                    .map((r) => ({
                        author: r.authorAttribution?.displayName || 'Google reviewer',
                        rating: r.rating,
                        text: r.text.text.slice(0, 280),
                        when: r.relativePublishTimeDescription || '',
                    })),
                photo: await photoUri(p.photos?.[0]?.name, key),
            }))
        );

        const body = { results };
        cache.set(cacheKey, { at: Date.now(), body });
        if (cache.size > 500) cache.clear();
        return res.status(200).json(body);
    } catch (error) {
        console.error('Lookup error', error);
        return res.status(502).json({ error: 'Google lookup is unavailable right now.' });
    }
}
