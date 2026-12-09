/*
 * Lead-leak audit: deterministic checks on a homepage's HTML (plus robots.txt, sitemap and
 * Google PageSpeed numbers), grouped into four questions a customer asks without knowing it:
 *
 *   Found     Can people find you on Google?
 *   Trusted   Does the site look like a real, local business they can trust?
 *   Captured  When they're ready, can they reach you in one tap?
 *   Fast      Does it load fast on a phone?
 *
 * SCORING (documented here and in the report footer):
 *   - Every check returns pass (1 point), warn (0.5) or fail (0), times its weight.
 *   - A section's score is its weighted points / its total weight, 0-100.
 *     Fast is Google's own Lighthouse performance score (mobile).
 *   - Overall = Found 25% + Trusted 20% + Captured 35% + Fast 20%.
 *     If Google's speed test could not run, Fast is left out and the other three are
 *     re-weighted proportionally (Found 31%, Trusted 25%, Captured 44%), and the report says so.
 *   - Top 3 fixes: failed checks first, then warnings, ranked by `impact` (how directly the
 *     problem costs leads), 1-10.
 *
 * Everything here reads the HTML the server sends. Pages built entirely in the browser with
 * JavaScript can hide things from us; when the page looks like that, the report says so.
 */

export const SECTION_WEIGHTS = { found: 0.25, trusted: 0.2, captured: 0.35, fast: 0.2 };

export const LIMITATION_LINE =
    'What we can’t see from outside: how fast you reply when someone reaches out. That’s where most jobs are lost.';

export const SCORING_NOTE =
    'How we score: each check is a pass (full points), a maybe (half) or a miss (none), weighted by how much it affects leads. '
    + 'Overall = Found 25%, Trusted 20%, Captured 35%, Fast 20% (Fast is Google’s own mobile speed score).';

const POINTS = { pass: 1, warn: 0.5, fail: 0 };

// ------------------------------------------------------------------ HTML helpers --

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', copy: '©', reg: '®', trade: '™', bull: '•', middot: '·' };

export function decodeEntities(text) {
    return String(text || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
        if (code[0] === '#') {
            const value = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
            try {
                return Number.isFinite(value) && value > 0 ? String.fromCodePoint(value) : match;
            } catch {
                return match;
            }
        }
        const named = ENTITIES[code.toLowerCase()];
        return named ?? match;
    });
}

const squash = (text) => decodeEntities(text).replace(/\s+/g, ' ').trim();

export function parseAttributes(source) {
    const attributes = {};
    const pattern = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let match;
    while ((match = pattern.exec(source || ''))) {
        const name = match[1].toLowerCase();
        if (!(name in attributes)) attributes[name] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
    }
    return attributes;
}

const stripTags = (html) => squash(String(html || '').replace(/<[^>]*>/g, ' '));

function tagsOf(html, tag) {
    const list = [];
    const pattern = new RegExp(`<${tag}\\b([^>]*)>`, 'gi');
    let match;
    while ((match = pattern.exec(html))) list.push({ attrs: parseAttributes(match[1]), index: match.index });
    return list;
}

function pairedTags(html, tag) {
    const list = [];
    const pattern = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}\\s*>`, 'gi');
    let match;
    while ((match = pattern.exec(html))) {
        list.push({ attrs: parseAttributes(match[1]), inner: match[2], text: stripTags(match[2]), index: match.index });
    }
    return list;
}

const truncateText = (text, max = 60) => (text.length > max ? `${text.slice(0, max - 1).trim()}…` : text);

// "Quoted text." with the closing period added only when the quote doesn't already end in punctuation.
const quoted = (text, max = 60, end = '.') => {
    const short = truncateText(String(text || '').trim(), max);
    return `“${short}${/[.!?…]$/.test(short) ? '' : end}”`;
};

/** Splits the raw HTML into the pieces every check needs. */
export function preparePage(rawHtml, pageUrl) {
    const raw = String(rawHtml || '');
    const jsonLd = [];
    const scriptSources = [];
    const inlineScripts = [];
    raw.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (whole, attrSource, body) => {
        const attrs = parseAttributes(attrSource);
        if (/ld\+json/i.test(attrs.type || '')) jsonLd.push(body);
        else {
            if (attrs.src) scriptSources.push(attrs.src);
            if (body.trim()) inlineScripts.push(body.slice(0, 20_000));
        }
        return '';
    });

    // Markup with code, styles, comments, inline SVG and templates removed.
    const clean = raw
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<script\b[\s\S]*?<\/script\s*>/gi, ' ')
        .replace(/<style\b[\s\S]*?<\/style\s*>/gi, ' ')
        .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, ' ')
        .replace(/<template\b[\s\S]*?<\/template\s*>/gi, ' ')
        .replace(/<svg\b[\s\S]*?<\/svg\s*>/gi, ' ');

    const headEnd = clean.search(/<\/head\s*>|<body\b/i);
    const head = headEnd > -1 ? clean.slice(0, headEnd) : clean;
    const bodyStart = clean.search(/<body\b/i);
    const body = bodyStart > -1 ? clean.slice(bodyStart) : clean;
    const text = stripTags(body.replace(/<(br|p|div|li|h[1-6]|td|tr|section|header|footer|span|a)\b/gi, ' <$1'));

    let base;
    try {
        base = new URL(pageUrl);
    } catch {
        base = null;
    }
    const links = pairedTags(body, 'a').map((link) => {
        let resolved = null;
        try {
            resolved = base && link.attrs.href ? new URL(link.attrs.href.trim(), base) : null;
        } catch {
            resolved = null;
        }
        const label = link.text || link.attrs['aria-label'] || link.attrs.title || '';
        return { ...link, href: (link.attrs.href || '').trim(), url: resolved, label: squash(label) };
    });

    return {
        raw,
        clean,
        head,
        body,
        text,
        links,
        jsonLd,
        scriptSources,
        inlineScripts,
        metas: tagsOf(head.length < clean.length ? head : clean, 'meta').map((meta) => meta.attrs),
        host: base ? base.hostname.replace(/^www\./, '') : '',
        url: base,
    };
}

function metaContent(page, key, value) {
    const found = page.metas.find((meta) => (meta[key] || '').toLowerCase() === value);
    return found ? squash(found.content || '') : '';
}

function isInternal(page, url) {
    if (!url || !page.url) return false;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return url.hostname.replace(/^www\./, '') === page.host;
}

function collectSchemaTypes(page) {
    const types = [];
    const extras = { areaServed: [], locality: [], ratings: false, parseErrors: 0 };
    const walk = (node, depth = 0) => {
        if (!node || depth > 12) return;
        if (Array.isArray(node)) {
            node.forEach((item) => walk(item, depth + 1));
            return;
        }
        if (typeof node !== 'object') return;
        const type = node['@type'];
        (Array.isArray(type) ? type : [type]).filter(Boolean).forEach((value) => types.push(String(value).replace(/^.*[/#]/, '')));
        if (node.areaServed) extras.areaServed.push(node.areaServed);
        if (node.address && typeof node.address === 'object' && node.address.addressLocality) extras.locality.push(node.address.addressLocality);
        if (node.aggregateRating || node.review) extras.ratings = true;
        Object.values(node).forEach((value) => {
            if (value && typeof value === 'object') walk(value, depth + 1);
        });
    };
    page.jsonLd.forEach((block) => {
        try {
            walk(JSON.parse(block.trim().replace(/^<!\[CDATA\[|\]\]>$/g, '')));
        } catch {
            extras.parseErrors += 1;
        }
    });
    page.clean.replace(/itemtype\s*=\s*["']?https?:\/\/schema\.org\/([A-Za-z]+)/gi, (whole, type) => {
        types.push(type);
        return '';
    });
    return { types: [...new Set(types)], ...extras };
}

// Checks that read the visible page body (as opposed to the head, headers, robots or speed).
const BODY_DEPENDENT = new Set(['h1', 'local', 'contact-info', 'service-pages', 'reviews', 'privacy', 'form', 'tel', 'booking', 'chat', 'cta']);

const NON_BUSINESS_TYPES = new Set(['Service', 'GovernmentService', 'BroadcastService', 'CableOrSatelliteService', 'WebSite', 'WebPage']);
const isLocalBusinessType = (type) => !NON_BUSINESS_TYPES.has(type) && (
    /LocalBusiness|Business$|Service$|Contractor|Electrician|Plumber|Locksmith|MovingCompany|HousePainter|Store$|Restaurant|Dentist|Physician|AutoRepair|AutoBodyShop|AutoDealer|RealEstateAgent|Attorney|Notary|ChildCare|DryCleaning|SportsActivityLocation|Rink|Clinic|Agency$|Bakery|CafeOrCoffeeShop|BarOrPub|Hotel|Motel|Salon|Spa$|Gym$|HealthClub|Pharmacy|Optician|VeterinaryCare|Winery|Brewery|Campground|Library$|Shop$|AmusementPark|BowlingAlley|GolfCourse/.test(type)
);
const isOrganizationType = (type) => /^(Organization|Corporation|NGO|OnlineBusiness|OnlineStore)$/.test(type);

const US_STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'];
const STATE_CODES = 'AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY';
const CITY_STATE = new RegExp(`\\b([A-Z][a-zA-Z.'-]+(?:\\s[A-Z][a-zA-Z.'-]+){0,2}),\\s*(${STATE_CODES}|${US_STATES.join('|')})\\b`);
const STATE_NAME = new RegExp(`\\b(${US_STATES.join('|')})\\b`);
const SERVICE_AREA_PHRASE = /\b(?:serving|service areas?|areas? we serve|proudly serv\w+|locally owned|based in)\b[^.]{0,60}/i;

const PHONE_TEXT = /(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s?|\b\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/;
const STREET_ADDRESS = /\b\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Z0-9][\w.'-]*(?:\s+[A-Z0-9][\w.'-]*){0,4}\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Hwy|Highway|Pkwy|Parkway|Way|Ct|Court|Pl|Place|Loop|Fwy|Freeway|Cir|Circle|Trl|Trail)\b\.?/;
const STATE_ZIP = new RegExp(`\\b(?:${STATE_CODES})\\s+\\d{5}(?:-\\d{4})?\\b`);

const SERVICE_WORDS = /service|repair|install|replac|clean|janitor|plumb|drain|sewer|water-?heater|electric|wiring|panel|generator|hvac|air-?condition|heating|cooling|furnace|roof|gutter|paint|remodel|renovat|landscap|lawn|irrigation|pest|termite|pool|garage|door|window|floor|carpet|tile|concrete|fenc|deck|tree|mold|restoration|water-?damage|moving|junk|haul|pressure-?wash|power-?wash|detail|maintenance|inspection|cabinet|countertop|siding|insulation|solar|septic|well|excavat|demolition|weld|towing|locksmith|appliance|handyman|construction|commercial|residential|emergency|hunt|lesson|party|parties|rental|event|skating|guide/i;
const NON_SERVICE_PATHS = /^\/?(?:$|#|contact|about|privacy|terms|blog|news|careers|jobs|login|account|cart|checkout|faq|reviews?|testimonials?|gallery|sitemap|wp-|tag\/|category\/|author\/|feed)/i;

const BOOKING_HOSTS = [
    ['calendly.com', 'Calendly'], ['getjobber.com', 'Jobber'], ['jobber.com', 'Jobber'], ['housecallpro.com', 'Housecall Pro'],
    ['servicetitan.com', 'ServiceTitan'], ['scheduler.servicetitan', 'ServiceTitan'], ['squareup.com/appointments', 'Square Appointments'],
    ['square.site', 'Square'], ['book.squareup.com', 'Square Appointments'], ['acuityscheduling.com', 'Acuity'], ['as.me', 'Acuity'],
    ['setmore.com', 'Setmore'], ['leadconnectorhq.com', 'GoHighLevel'], ['msgsndr.com', 'GoHighLevel'], ['gohighlevel.com', 'GoHighLevel'],
    ['tidycal.com', 'TidyCal'], ['youcanbook.me', 'YouCanBookMe'], ['simplybook.me', 'SimplyBook'], ['vagaro.com', 'Vagaro'],
    ['booksy.com', 'Booksy'], ['schedulicity.com', 'Schedulicity'], ['workiz.com', 'Workiz'], ['servicem8.com', 'ServiceM8'],
    ['fieldedge.com', 'FieldEdge'], ['markate.com', 'Markate'], ['zenbooker.com', 'Zenbooker'], ['bookingkoala.com', 'BookingKoala'],
    ['launch27.com', 'Launch27'], ['cal.com', 'Cal.com'], ['hubspot.com/meetings', 'HubSpot Meetings'], ['meetings.hubspot.com', 'HubSpot Meetings'],
    ['savvycal.com', 'SavvyCal'], ['appointy.com', 'Appointy'], ['10to8.com', '10to8'], ['fareharbor.com', 'FareHarbor'],
    ['checkfront.com', 'Checkfront'], ['peek.com', 'Peek'], ['resova.com', 'Resova'], ['bookeo.com', 'Bookeo'], ['opentable.com', 'OpenTable'],
    ['scheduleengine', 'Schedule Engine (ServiceTitan)'], ['online-booking.housecallpro', 'Housecall Pro'],
];

const CHAT_SIGNATURES = [
    ['tawk.to', 'Tawk.to'], ['intercom', 'Intercom'], ['js.driftt.com', 'Drift'], ['drift.com', 'Drift'], ['crisp.chat', 'Crisp'],
    ['tidio', 'Tidio'], ['livechatinc.com', 'LiveChat'], ['zopim', 'Zendesk Chat'], ['static.zdassets.com', 'Zendesk'],
    ['usemessages.com', 'HubSpot chat'], ['podium.com', 'Podium'], ['birdeye.com', 'Birdeye'], ['widgets.leadconnectorhq.com', 'GoHighLevel chat'],
    ['chat-widget', 'a chat widget'], ['customerchat', 'Facebook Messenger'], ['olark', 'Olark'], ['smartsupp', 'Smartsupp'],
    ['freshchat', 'Freshchat'], ['wchat.freshchat', 'Freshchat'], ['gorgias', 'Gorgias'], ['chatra', 'Chatra'], ['liveperson', 'LivePerson'],
    ['userlike', 'Userlike'], ['apexchat', 'ApexChat'], ['ngageics', 'Ngage'], ['signpost.com', 'Signpost'], ['scheduleengine', 'Schedule Engine web chat'], ['callrail.com/forms', 'CallRail'],
    ['webchat', 'web chat'], ['chatbot', 'a chatbot'], ['broadly', 'Broadly'], ['nicejob', 'NiceJob'], ['getsitekit', 'SiteKit'],
    ['elfsight.com', 'Elfsight chat'], ['manychat', 'ManyChat'], ['landbot', 'Landbot'], ['botpress', 'Botpress'], ['voiceflow', 'Voiceflow'],
];

const FORM_EMBEDS = /jotform|typeform|docs\.google\.com\/forms|forms\.gle|hsforms|hs-forms|wufoo|formstack|cognitoforms|leadconnectorhq\.com\/widget\/form|msgsndr|formsite|123formbuilder|paperform|tally\.so|getjobber\.com.*request|clienthub|housecallpro|servicetitan|formspree|netlify|wpforms|gravityforms|ninja-forms|elementor-form|wpcf7|fluentform/i;

const CTA_STRONG = /\b(call(?:\s+(?:now|us|today))?|get (?:a |your )?(?:free )?(?:quote|estimate)|free (?:quote|estimate)|request (?:a |an )?(?:quote|estimate|service|appointment)|quote|estimate|book(?:\s+(?:now|online|a|an|your))?|schedule(?:\s+(?:now|online|service|a|an))?|appointment|get started|hire us)\b/i;
const CTA_SOFT = /\b(contact(?:\s+us)?|get in touch|reach us|message us|text us|email us)\b/i;

// ----------------------------------------------------------------------- checks --

function check(section, id, label, status, detail, { weight = 1, impact = 5, fix = '' } = {}) {
    return { section, id, label, status, detail, weight, impact, fix };
}

function foundChecks(page, ctx) {
    const list = [];
    const titleTag = pairedTags(page.head, 'title')[0] || pairedTags(page.clean, 'title')[0];
    const title = titleTag ? titleTag.text : '';
    if (!title) {
        list.push(check('found', 'title', 'Page title', 'fail', 'Your homepage has no title. That’s the blue headline Google shows in search results.', {
            weight: 2, impact: 7,
            fix: 'Give your homepage a title that says what you do and where, like “Plumber in San Angelo, TX | Your Company.” It’s the headline people click in Google.',
        }));
    } else if (title.length < 15 || title.length > 65) {
        list.push(check('found', 'title', 'Page title', 'warn', `Your title is ${title.length} characters: ${quoted(title, 70)} ${title.length < 15 ? 'That’s too short to say what you do and where.' : 'Google cuts titles off around 60 characters.'}`, {
            weight: 2, impact: 4,
            fix: 'Rewrite your homepage title to about 50–60 characters: the service, the city, then your name. It’s the headline people click in Google.',
        }));
    } else {
        list.push(check('found', 'title', 'Page title', 'pass', `“${title}” (${title.length} characters).`, { weight: 2 }));
    }

    const description = metaContent(page, 'name', 'description');
    if (!description) {
        list.push(check('found', 'description', 'Search description', 'fail', 'No meta description, so Google picks a random sentence from your page to show under your name.', {
            weight: 1, impact: 4,
            fix: 'Write the two-line summary Google shows under your name: what you do, where, and why call you. About 150 characters.',
        }));
    } else if (description.length < 50 || description.length > 170) {
        list.push(check('found', 'description', 'Search description', 'warn', `Your description is ${description.length} characters. Around 120–160 reads best in Google.`, {
            weight: 1, impact: 2,
            fix: 'Tighten the summary Google shows under your name to about 150 characters: what you do, where, and why call you.',
        }));
    } else {
        list.push(check('found', 'description', 'Search description', 'pass', `Present (${description.length} characters).`, { weight: 1 }));
    }

    const h1s = pairedTags(page.body, 'h1');
    if (h1s.length === 1) {
        list.push(check('found', 'h1', 'Main headline (H1)', 'pass', `One main headline: ${quoted(h1s[0].text || '(an image)', 70)}`, { weight: 1 }));
    } else if (h1s.length === 0) {
        list.push(check('found', 'h1', 'Main headline (H1)', 'fail', 'We didn’t find a main headline (H1) on the page. Google leans on it to understand what the page is about.', {
            weight: 1, impact: 4,
            fix: 'Make the big headline at the top a real H1 that says what you do and where (“AC Repair in Midland”), not just a slogan.',
        }));
    } else {
        list.push(check('found', 'h1', 'Main headline (H1)', 'warn', `We found ${h1s.length} main headlines (H1s). One clear one is better: it tells Google what the page is about.`, {
            weight: 1, impact: 2,
            fix: 'Keep one main headline (H1) on the homepage that says what you do and where; make the others smaller headings.',
        }));
    }

    const viewport = metaContent(page, 'name', 'viewport');
    list.push(viewport
        ? check('found', 'viewport', 'Set up for phones', 'pass', 'The page tells phones to fit it to the screen.', { weight: 2 })
        : check('found', 'viewport', 'Set up for phones', 'fail', 'There’s no mobile viewport tag, so phones may show a tiny zoomed-out desktop page. Google ranks phone-friendly sites first.', {
            weight: 2, impact: 8,
            fix: 'Make the site phone-friendly. Right now phones may see a shrunken desktop page, and most of your visitors are on a phone.',
        }));

    list.push(ctx.finalUrl.startsWith('https:')
        ? check('found', 'https', 'Secure (HTTPS)', 'pass', ctx.upgradedToHttps ? 'Your site sends visitors to the secure https:// version.' : 'Your site loads over https://.', { weight: 2 })
        : check('found', 'https', 'Secure (HTTPS)', 'fail', 'Your site loads without https://, so browsers label it “Not secure” next to the address.', {
            weight: 2, impact: 7,
            fix: 'Turn on HTTPS. Browsers currently show “Not secure” next to your address, which scares people off before they call. Most hosts do this for free.',
        }));

    if (ctx.sitemap.found) {
        list.push(check('found', 'sitemap', 'Sitemap', 'pass', `Found at ${ctx.sitemap.path}.`, { weight: 1 }));
    } else {
        list.push(check('found', 'sitemap', 'Sitemap', ctx.sitemap.unknown ? 'warn' : 'fail', ctx.sitemap.unknown
            ? 'We couldn’t confirm a sitemap (the request didn’t complete).'
            : 'We looked for a sitemap (sitemap.xml, or one listed in robots.txt) and didn’t find one. It’s the list of pages Google uses to find everything.', {
            weight: 1, impact: 3,
            fix: 'Add a sitemap (sitemap.xml) and submit it in Google Search Console, so Google finds every page you have, not just the homepage.',
        }));
    }

    const metaRobots = `${metaContent(page, 'name', 'robots')} ${metaContent(page, 'name', 'googlebot')}`.toLowerCase();
    const headerRobots = String(ctx.headers['x-robots-tag'] || '').toLowerCase();
    if (/noindex/.test(metaRobots) || /noindex/.test(headerRobots)) {
        list.push(check('found', 'robots', 'Allowed in Google', 'fail', 'Your homepage tells Google not to list it (a “noindex” setting). It won’t show up in search.', {
            weight: 3, impact: 10,
            fix: 'Your site is telling Google to stay away (a “noindex” setting, often left over from when the site was built). Removing it is usually a one-line change, and nothing else here matters until it’s gone.',
        }));
    } else if (ctx.robots.blocksAll) {
        list.push(check('found', 'robots', 'Allowed in Google', 'fail', 'Your robots.txt file tells search engines not to crawl the site (“Disallow: /”).', {
            weight: 3, impact: 10,
            fix: 'Your robots.txt file blocks Google from the whole site, often a leftover from when the site was built. Fixing it is usually a one-line change, and nothing else here matters until it’s gone.',
        }));
    } else {
        list.push(check('found', 'robots', 'Allowed in Google', 'pass', ctx.robots.present ? 'robots.txt doesn’t block Google, and the page has no “noindex” setting.' : 'Nothing blocks Google (no robots.txt rules, no “noindex”).', { weight: 3 }));
    }

    const schema = ctx.schema;
    const localType = schema.types.find(isLocalBusinessType);
    const orgType = schema.types.find(isOrganizationType);
    if (localType) {
        list.push(check('found', 'schema', 'Business details for Google', 'pass', `Found ${localType} markup, which tells Google your business details directly.`, { weight: 1 }));
    } else if (orgType) {
        list.push(check('found', 'schema', 'Business details for Google', 'warn', `Found ${orgType} markup. LocalBusiness markup (with your address, phone, hours and service area) helps more in local search.`, {
            weight: 1, impact: 3,
            fix: 'Upgrade the hidden business details on your site to LocalBusiness markup (name, phone, address, hours, service area). It helps Google show you for searches near you.',
        }));
    } else {
        list.push(check('found', 'schema', 'Business details for Google', 'fail', 'We looked for LocalBusiness or Organization markup (hidden business details for Google) and didn’t find any.', {
            weight: 1, impact: 4,
            fix: 'Add LocalBusiness markup: a small hidden block that tells Google your name, phone, address, hours and service area. It helps you show up in “near me” searches.',
        }));
    }

    const cityState = page.text.match(CITY_STATE);
    const stateName = page.text.match(STATE_NAME);
    const areaPhrase = page.text.match(SERVICE_AREA_PHRASE);
    const schemaPlace = schema.locality[0] || (schema.areaServed.length ? 'a service area' : '');
    if (cityState) {
        const place = cityState[0].replace(/^(?:(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Hwy|Pkwy|Way|Ct|Pl|Loop|Suite|Ste|Fwy|Cir|Trl)\.?\s+|[A-Z]{2,}\s+(?=[A-Z][a-z]))+/, '');
        list.push(check('found', 'local', 'Says where you work', 'pass', `We found “${truncateText(place, 50)}” on the page.`, { weight: 2 }));
    } else if (stateName || schemaPlace || areaPhrase) {
        const seen = stateName ? stateName[0] : schemaPlace ? `${schemaPlace} (in the hidden business details)` : truncateText(areaPhrase[0].trim(), 50);
        list.push(check('found', 'local', 'Says where you work', 'warn', `We found “${seen}” but no clear city and state in the page text.`, {
            weight: 2, impact: 5,
            fix: 'Name your city and the towns you serve in plain words on the homepage (“Serving San Angelo, Abilene and Big Spring”). Google uses that to show you to people nearby.',
        }));
    } else {
        list.push(check('found', 'local', 'Says where you work', 'fail', 'We didn’t find a city, state or service area in the page text.', {
            weight: 2, impact: 7,
            fix: 'Say where you work, in plain words, near the top: your city and the towns you serve. Without it, Google doesn’t know to show you to people nearby.',
        }));
    }

    const ogTitle = metaContent(page, 'property', 'og:title') || metaContent(page, 'name', 'og:title');
    const ogImage = metaContent(page, 'property', 'og:image') || metaContent(page, 'name', 'og:image');
    if (ogTitle && ogImage) {
        list.push(check('found', 'og', 'Link preview (Open Graph)', 'pass', 'Links to your site will show a title and image when shared by text or on Facebook.', { weight: 1 }));
    } else if (ogTitle || ogImage) {
        list.push(check('found', 'og', 'Link preview (Open Graph)', 'warn', `Partly set up: ${ogTitle ? 'a title but no preview image' : 'an image but no preview title'}.`, {
            weight: 1, impact: 1,
            fix: 'Finish the link preview settings (title and image) so your site looks right when a customer texts it to someone.',
        }));
    } else {
        list.push(check('found', 'og', 'Link preview (Open Graph)', 'fail', 'No Open Graph tags, so a link to your site shared by text or on Facebook shows no proper title or picture.', {
            weight: 1, impact: 2,
            fix: 'Add link preview settings (a title and an image), so when a customer texts your site to a neighbor it shows your name and a photo instead of a bare link.',
        }));
    }
    return list;
}

function trustedChecks(page, ctx) {
    const list = [];
    const phone = page.text.match(PHONE_TEXT);
    const telLinks = page.links.filter((link) => /^tel:/i.test(link.href));
    const street = page.text.match(STREET_ADDRESS) || page.text.match(STATE_ZIP);
    if (phone || street || telLinks.length) {
        const parts = [];
        if (phone) parts.push(`a phone number (${phone[0].trim()})`);
        else if (telLinks.length) parts.push('a phone link');
        if (street) parts.push(`an address (“${truncateText(street[0], 40)}”)`);
        list.push(check('trusted', 'contact-info', 'Phone or address on the page', 'pass', `We found ${parts.join(' and ')}.`, { weight: 2 }));
    } else {
        list.push(check('trusted', 'contact-info', 'Phone or address on the page', 'fail', 'We looked for a phone number or street address in the page text and didn’t find either.', {
            weight: 2, impact: 8,
            fix: 'Show your phone number (and your address or service area) at the top of every page. A business with no visible number looks like it might not be real.',
        }));
    }

    const servicePaths = new Map();
    page.links.forEach((link) => {
        if (!isInternal(page, link.url)) return;
        const path = link.url.pathname.replace(/\/+$/, '') || '/';
        if (path === '/' || NON_SERVICE_PATHS.test(path.slice(1))) return;
        if (/\.(?:pdf|jpe?g|png|webp|gif|zip|docx?)$/i.test(path)) return;
        const looksLikeService = /\/services?(?:\/|$)/i.test(path) || SERVICE_WORDS.test(path) || SERVICE_WORDS.test(link.label);
        if (looksLikeService && !servicePaths.has(path)) servicePaths.set(path, link.label);
    });
    const serviceCount = servicePaths.size;
    if (serviceCount >= 3) {
        list.push(check('trusted', 'service-pages', 'Pages for each service', 'pass', `We counted ${serviceCount} links to separate service pages.`, { weight: 2 }));
    } else if (serviceCount >= 1) {
        list.push(check('trusted', 'service-pages', 'Pages for each service', 'warn', `We counted ${serviceCount} link${serviceCount === 1 ? '' : 's'} to a separate service page. Each main service usually deserves its own page.`, {
            weight: 2, impact: 5,
            fix: 'Give each main service its own page (“Water heater repair,” “Drain cleaning”). Each one is another way to show up when someone searches for that exact job.',
        }));
    } else {
        list.push(check('trusted', 'service-pages', 'Pages for each service', 'fail', 'We didn’t find links to separate pages for your services.', {
            weight: 2, impact: 6,
            fix: 'Give each main service its own page and link to them from the homepage. People search for the exact job (“water heater repair”), and a page for it is how you show up.',
        }));
    }

    const reviewWords = page.text.match(/\b(reviews|testimonials?|what (?:our )?(?:customers|clients) (?:say|are saying)|5[- ]star|five[- ]star|rated \d(?:\.\d)? (?:stars?|out of)|google rating)\b/i)
        || page.text.match(/\u2605{4,5}/);
    const reviewWidget = [...page.scriptSources, ...page.links.map((link) => link.href)].some((source) => /elfsight|trustindex|birdeye|podium|nicejob|grade\.us|reviewsonmywebsite|yelp\.com\/biz|g\.page|google\.com\/maps|search\.google\.com\/local\/writereview|trustpilot/i.test(source));
    if (reviewWords || reviewWidget || ctx.schema.ratings) {
        list.push(check('trusted', 'reviews', 'Reviews or testimonials', 'pass', `We looked for reviews or testimonials and found ${reviewWords ? `the words “${truncateText(reviewWords[0], 30)}”` : reviewWidget ? 'a review widget or Google review link' : 'review markup'}. We can’t judge the reviews themselves.`, { weight: 1 }));
    } else {
        list.push(check('trusted', 'reviews', 'Reviews or testimonials', 'warn', 'We looked for reviews, testimonials or a Google review link on the homepage and didn’t find any.', {
            weight: 1, impact: 5,
            fix: 'Put a few real customer reviews on the homepage (or link to your Google reviews). Strangers trust other customers more than anything you say about yourself.',
        }));
    }

    const privacy = page.links.find((link) => /privacy/i.test(link.href) || /privacy/i.test(link.label));
    list.push(privacy
        ? check('trusted', 'privacy', 'Privacy policy', 'pass', 'There’s a privacy policy link.', { weight: 1 })
        : check('trusted', 'privacy', 'Privacy policy', 'warn', 'We didn’t find a privacy policy link. If you collect names and numbers through a form (or text people back), you need one.', {
            weight: 1, impact: 2,
            fix: 'Add a short privacy policy page and link it in the footer. It’s expected when you collect phone numbers, and text-message providers require it.',
        }));
    return list;
}

function capturedChecks(page) {
    const list = [];
    const forms = pairedTags(page.body, 'form');
    const contactForm = forms.find((form) => /type\s*=\s*["']?(?:email|tel)|<textarea|name\s*=\s*["']?[^"'>]*(?:phone|email|message|name)/i.test(form.inner));
    const embedded = [...page.scriptSources, ...tagsOf(page.body, 'iframe').map((frame) => frame.attrs.src || '')]
        .find((source) => FORM_EMBEDS.test(source));
    const formClassHint = /class\s*=\s*["'][^"']*(?:wpcf7|gform|wpforms|elementor-form|nf-form|fluentform|hs-form|jotform)/i.test(page.body);
    if (contactForm || formClassHint) {
        list.push(check('captured', 'form', 'A form to reach you', 'pass', 'There’s a contact or quote form on the homepage.', { weight: 3 }));
    } else if (embedded) {
        list.push(check('captured', 'form', 'A form to reach you', 'pass', 'There’s an embedded form on the homepage.', { weight: 3 }));
    } else if (forms.length) {
        list.push(check('captured', 'form', 'A form to reach you', 'warn', 'We found a form, but it doesn’t look like a contact or quote form (it may be a search box or newsletter signup).', {
            weight: 3, impact: 7,
            fix: 'Add a short quote form right on the homepage: name, phone, and what you need. People browsing at 10 pm won’t call, but they will fill out a form.',
        }));
    } else {
        list.push(check('captured', 'form', 'A form to reach you', 'fail', 'We didn’t find a contact or quote form on the homepage.', {
            weight: 3, impact: 8,
            fix: 'Add a short quote form right on the homepage: name, phone, and what you need. People browsing at 10 pm won’t call, but they will fill out a form.',
        }));
    }

    const tel = page.links.find((link) => /^tel:/i.test(link.href));
    list.push(tel
        ? check('captured', 'tel', 'Tap to call', 'pass', `Your number is tap-to-call (${truncateText(tel.label || tel.href.replace(/^tel:/i, ''), 40)}).`, { weight: 3 })
        : check('captured', 'tel', 'Tap to call', 'fail', 'We didn’t find a tap-to-call phone link. On a phone, people have to copy and type your number.', {
            weight: 3, impact: 9,
            fix: 'Make your phone number tap-to-call. Most visitors are on a phone, and when they can’t just tap it, a lot of them don’t bother.',
        }));

    const bookingSources = [...page.links.map((link) => link.href), ...page.scriptSources, ...tagsOf(page.body, 'iframe').map((frame) => frame.attrs.src || '')];
    let booking = null;
    for (const source of bookingSources) {
        const hit = BOOKING_HOSTS.find(([needle]) => source.toLowerCase().includes(needle));
        if (hit) {
            booking = hit[1];
            break;
        }
    }
    const inlineBooking = BOOKING_HOSTS.find(([needle]) => needle === 'scheduleengine' && page.inlineScripts.some((code) => code.toLowerCase().includes(needle)));
    if (!booking && inlineBooking) booking = inlineBooking[1];
    const bookingLabels = [...page.links.map((link) => link.label), ...pairedTags(page.body, 'button').map((button) => button.text)];
    const bookOnlineLabel = bookingLabels.find((label) => /^\s*(?:book|schedule|reserve)\b/i.test(label || '') || /\b(?:book|schedule)\s+(?:online|now|a service|service online|an appointment|your)\b/i.test(label || ''));
    const bookOnlineLink = bookOnlineLabel ? { label: squash(bookOnlineLabel) } : null;
    if (booking) {
        list.push(check('captured', 'booking', 'Book online', 'pass', `We found online booking through ${booking}.`, { weight: 2 }));
    } else if (bookOnlineLink) {
        list.push(check('captured', 'booking', 'Book online', 'pass', `We found a “${truncateText(bookOnlineLink.label, 40)}” link.`, { weight: 2 }));
    } else {
        list.push(check('captured', 'booking', 'Book online', 'warn', 'We looked for online booking (Calendly, Jobber, Housecall Pro, ServiceTitan, Square, and similar) and didn’t find any.', {
            weight: 2, impact: 5,
            fix: 'Let people request a time online (your scheduling tool likely already has a booking link). Some customers would rather pick a slot than make a call.',
        }));
    }

    // Code and markup attributes only (never visible text: a page that SAYS “chatbot” isn't running one).
    const markupHints = [];
    page.body.replace(/\s(?:id|class|src|data-[\w-]+)\s*=\s*["']([^"']{1,300})["']/gi, (whole, value) => {
        markupHints.push(value);
        return '';
    });
    const chatHaystack = `${page.scriptSources.join(' ')} ${page.inlineScripts.join(' ').slice(0, 200_000)} ${markupHints.join(' ')}`.toLowerCase();
    const chat = CHAT_SIGNATURES.find(([needle]) => chatHaystack.includes(needle));
    list.push(chat
        ? check('captured', 'chat', 'Chat or text widget', 'pass', `We found ${chat[1]}.`, { weight: 1 })
        : check('captured', 'chat', 'Chat or text widget', 'warn', 'We didn’t find a chat or text-us widget. Not required, but some people would rather type than call.', {
            weight: 1, impact: 3,
            fix: 'Add a simple “text us” or chat button, answered by you or set to reply automatically. Some people will text who won’t call.',
        }));

    const topLimit = Math.min(Math.max(Math.floor(page.body.length * 0.35), 12_000), 60_000);
    const top = page.body.slice(0, topLimit);
    const candidates = [
        ...pairedTags(top, 'a').map((link) => ({ text: squash(link.text || link.attrs['aria-label'] || ''), href: link.attrs.href || '', cls: link.attrs.class || '', button: /btn|button|cta/i.test(link.attrs.class || '') || link.attrs.role === 'button' })),
        ...pairedTags(top, 'button').map((button) => ({ text: squash(button.text || button.attrs['aria-label'] || ''), href: '', cls: button.attrs.class || '', button: true })),
        ...tagsOf(top, 'input').filter((input) => /submit|button/i.test(input.attrs.type || '')).map((input) => ({ text: input.attrs.value || '', href: '', button: true })),
    ].filter((candidate) => candidate.text && candidate.text.length <= 60);
    const strong = candidates.find((candidate) => CTA_STRONG.test(candidate.text) || /^tel:/i.test(candidate.href));
    const soft = candidates.find((candidate) => CTA_SOFT.test(candidate.text));
    if (strong) {
        list.push(check('captured', 'cta', 'A clear next step at the top', 'pass', `Near the top of the page: ${quoted(strong.text, 40)}`, { weight: 3 }));
    } else if (soft) {
        list.push(check('captured', 'cta', 'A clear next step at the top', 'warn', `The only next step near the top is ${quoted(soft.text, 40)} A button that names the action (“Get a free quote,” “Call now”) works better.`, {
            weight: 3, impact: 6,
            fix: 'Put one obvious button at the top of the homepage that names the action: “Get a free quote” or “Call now.” “Contact” in a menu is easy to miss.',
        }));
    } else {
        list.push(check('captured', 'cta', 'A clear next step at the top', 'fail', 'We didn’t find a call, quote, book or contact button near the top of the page.', {
            weight: 3, impact: 9,
            fix: 'Put one obvious button at the top of the homepage: “Get a free quote” or “Call now.” If people have to hunt for the next step, they hit back and call the next company.',
        }));
    }
    return list;
}

const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

function fastChecks(speed) {
    if (!speed || !speed.measured) {
        return [check('fast', 'psi', 'Google speed test', 'unknown', 'We couldn’t measure speed this time (Google’s speed test didn’t finish). We won’t guess; this section is left out of your score.', { weight: 0 })];
    }
    const list = [];
    const score = speed.score;
    list.push(check('fast', 'psi', 'Google mobile speed score', score >= 90 ? 'pass' : score >= 50 ? 'warn' : 'fail',
        `${score}/100 on Google’s mobile speed test (90+ is good, under 50 is poor).`, {
            weight: 0, impact: score < 50 ? 7 : 4,
            fix: `Your site scores ${score}/100 on Google’s phone speed test. Start with the biggest images: shrink them and use modern formats. It’s usually the cheapest speed win.`,
        }));
    if (speed.lcpMs != null) {
        list.push(check('fast', 'lcp', 'Main content shows up', speed.lcpMs <= 2500 ? 'pass' : speed.lcpMs <= 4000 ? 'warn' : 'fail',
            `On a phone, the main content takes ${seconds(speed.lcpMs)} to appear (good is under 2.5 s).`, {
                weight: 0, impact: speed.lcpMs > 4000 ? 8 : 4,
                fix: `On a phone your page takes ${seconds(speed.lcpMs)} to show its main content. Past about 3 seconds, people start leaving. Shrink the big top image first.`,
            }));
    }
    if (speed.cls != null) {
        list.push(check('fast', 'cls', 'Page stays still while loading', speed.cls <= 0.1 ? 'pass' : speed.cls <= 0.25 ? 'warn' : 'fail',
            `Layout shift score ${speed.cls.toFixed(2)} (under 0.10 is good). ${speed.cls > 0.1 ? 'Things jump around as it loads, so people tap the wrong thing.' : 'Things don’t jump around as it loads.'}`, {
                weight: 0, impact: speed.cls > 0.25 ? 4 : 2,
                fix: 'Stop the page from jumping while it loads (set sizes on images and banners), so people don’t tap the wrong button.',
            }));
    }
    if (speed.tbtMs != null) {
        list.push(check('fast', 'tbt', 'Responds when tapped', speed.tbtMs <= 200 ? 'pass' : speed.tbtMs <= 600 ? 'warn' : 'fail',
            `The page is busy for ${Math.round(speed.tbtMs)} ms while loading, when taps may not respond (under 200 ms is good).`, {
                weight: 0, impact: speed.tbtMs > 600 ? 5 : 2,
                fix: 'Cut the extra scripts and plugins that make the page freeze while loading; each one makes buttons slower to respond.',
            }));
    }
    return list;
}

// ---------------------------------------------------------------------- scoring --

function sectionScore(checks) {
    const scored = checks.filter((item) => item.weight > 0 && item.status in POINTS);
    const total = scored.reduce((sum, item) => sum + item.weight, 0);
    if (!total) return null;
    return Math.round((scored.reduce((sum, item) => sum + item.weight * POINTS[item.status], 0) / total) * 100);
}

function pickTopFixes(checks, count = 3) {
    const ranked = checks
        .filter((item) => (item.status === 'fail' || item.status === 'warn') && item.fix)
        .map((item) => ({ item, rank: item.impact * (item.status === 'fail' ? 1 : 0.55) }))
        .sort((a, b) => b.rank - a.rank);
    const picked = [];
    let speedPicked = false;
    for (const { item } of ranked) {
        // The speed numbers describe one problem; never spend two of three fixes on it.
        if (item.section === 'fast') {
            if (speedPicked) continue;
            speedPicked = true;
        }
        picked.push({ id: item.id, section: item.section, status: item.status, title: item.label, fix: item.fix });
        if (picked.length === count) break;
    }
    return picked;
}

export const SECTION_META = {
    found: { name: 'Found', question: 'Can people find you on Google?' },
    trusted: { name: 'Trusted', question: 'Do you look like a real local business?' },
    captured: { name: 'Captured', question: 'Can a ready customer reach you in one tap?' },
    fast: { name: 'Fast', question: 'Does it load fast on a phone?' },
};

export function verdictFor(score) {
    if (score >= 85) return 'Solid. A few small leaks to plug.';
    if (score >= 70) return 'Decent, with some clear leaks.';
    if (score >= 50) return 'Leaking jobs in a few obvious places.';
    return 'Leaking a lot of jobs. Good news: the fixes are clear.';
}

/**
 * Pure: turns fetched data into the report object.
 * ctx = { inputUrl, finalUrl, headers, upgradedToHttps, robots, sitemap, speed }
 */
export function buildReport(html, ctx) {
    const page = preparePage(html, ctx.finalUrl);
    const schema = collectSchemaTypes(page);
    const fullCtx = { ...ctx, headers: ctx.headers || {}, schema };

    let checks = [
        ...foundChecks(page, fullCtx),
        ...trustedChecks(page, fullCtx),
        ...capturedChecks(page, fullCtx),
        ...fastChecks(ctx.speed),
    ];

    // A page that arrives nearly empty and builds itself with JavaScript: we can't honestly say a
    // phone link or a form is missing, so content checks that didn't pass become "not checked",
    // and the empty page itself is reported (Google and link previews see less, too).
    const jsRendered = page.text.length < 400 && page.scriptSources.length + page.inlineScripts.length > 0;
    if (jsRendered) {
        checks = checks.map((item) => (BODY_DEPENDENT.has(item.id) && item.status !== 'pass'
            ? { ...item, status: 'unknown', weight: 0, detail: 'We couldn\u2019t check this: your homepage builds its content with JavaScript, so the page your server sends is nearly empty.' }
            : item));
        const at = checks.findIndex((item) => item.section === 'trusted');
        checks.splice(at, 0, check('found', 'rendered', 'Readable without JavaScript', 'warn',
            `Your server sends ${page.text.length < 60 ? 'almost no readable text' : `only ${page.text.length} characters of text`}; the rest is drawn by JavaScript in the browser. Google can usually still read it, but slower and less reliably, and link previews and many AI search tools see a near-empty page.`, {
                weight: 2, impact: 6,
                fix: 'Have your homepage pre-rendered, so the real text (services, phone, city) is in the page itself instead of drawn in by JavaScript. Google indexes it faster and more reliably, and it shows up in link previews and AI search.',
            }));
    }

    const sections = Object.entries(SECTION_META).map(([key, meta]) => {
        const sectionChecks = checks.filter((item) => item.section === key);
        const score = key === 'fast' ? (ctx.speed?.measured ? ctx.speed.score : null) : sectionScore(sectionChecks);
        return {
            key,
            ...meta,
            score,
            measured: score != null,
            checks: sectionChecks.map(({ id, label, status, detail }) => ({ id, label, status, detail })),
        };
    });

    const measured = sections.filter((section) => section.measured);
    const weightTotal = measured.reduce((sum, section) => sum + SECTION_WEIGHTS[section.key], 0);
    const overall = Math.round(measured.reduce((sum, section) => sum + section.score * SECTION_WEIGHTS[section.key], 0) / weightTotal);

    const notes = [];
    if (jsRendered) {
        notes.push('Your homepage builds most of its content with JavaScript after it loads, so we saw much less of it than a visitor does. Items we couldn’t see are marked “not checked” and left out of your score, rather than guessed.');
    }
    if (!ctx.speed?.measured) {
        notes.push(`Google’s speed test didn’t finish, so your overall score is based on ${measured.map((section) => section.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} only.`);
    }

    let host = '';
    try {
        host = new URL(ctx.finalUrl).hostname.replace(/^www\./, '');
    } catch {
        host = ctx.finalUrl;
    }

    return {
        site: { input: ctx.inputUrl, url: ctx.finalUrl, host },
        auditedAt: new Date().toISOString(),
        overall: { score: overall, verdict: verdictFor(overall) },
        sections,
        speed: ctx.speed?.measured
            ? { measured: true, score: ctx.speed.score, lcpMs: ctx.speed.lcpMs, cls: ctx.speed.cls, tbtMs: ctx.speed.tbtMs }
            : { measured: false, reason: ctx.speed?.reason || 'unavailable' },
        topFixes: pickTopFixes(checks),
        counts: {
            pass: checks.filter((item) => item.status === 'pass').length,
            warn: checks.filter((item) => item.status === 'warn').length,
            fail: checks.filter((item) => item.status === 'fail').length,
        },
        notes,
        limitation: LIMITATION_LINE,
        scoring: SCORING_NOTE,
    };
}

// ------------------------------------------------------------ robots / sitemap --

/** Does robots.txt block the whole site for all crawlers or for Googlebot? Also lists Sitemap: lines. */
export function parseRobots(text) {
    const lines = String(text || '').split(/\r?\n/).map((line) => line.replace(/#.*$/, '').trim()).filter(Boolean);
    const sitemaps = [];
    const groups = [];
    let current = null;
    let lastWasAgent = false;
    for (const line of lines) {
        const match = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
        if (!match) continue;
        const key = match[1].toLowerCase();
        const value = match[2].trim();
        if (key === 'sitemap') {
            if (value) sitemaps.push(value);
            continue;
        }
        if (key === 'user-agent') {
            if (!current || !lastWasAgent) {
                current = { agents: [], disallow: [], allow: [] };
                groups.push(current);
            }
            current.agents.push(value.toLowerCase());
            lastWasAgent = true;
            continue;
        }
        lastWasAgent = false;
        if (!current) continue;
        if (key === 'disallow') current.disallow.push(value);
        if (key === 'allow') current.allow.push(value);
    }
    const google = groups.find((group) => group.agents.some((agent) => agent === 'googlebot'));
    const star = groups.find((group) => group.agents.includes('*'));
    const applicable = google || star;
    const blocksAll = Boolean(applicable
        && applicable.disallow.some((rule) => rule === '/' || rule === '/*')
        && !applicable.allow.some((rule) => rule === '/' || rule === '/$' || rule === '/*'));
    return { blocksAll, sitemaps };
}

export const looksLikeSitemap = (body) => /<(?:urlset|sitemapindex)\b/i.test(String(body || '').slice(0, 20_000));

// ------------------------------------------------------------------------ PSI --

/** Picks the numbers we use out of a PageSpeed Insights v5 response. */
export function extractPsi(json) {
    const lighthouse = json?.lighthouseResult;
    const rawScore = lighthouse?.categories?.performance?.score;
    if (typeof rawScore !== 'number') return { measured: false, reason: 'no_score' };
    const numeric = (id) => {
        const value = lighthouse.audits?.[id]?.numericValue;
        return typeof value === 'number' && Number.isFinite(value) ? value : null;
    };
    return {
        measured: true,
        score: Math.round(rawScore * 100),
        lcpMs: numeric('largest-contentful-paint'),
        cls: numeric('cumulative-layout-shift'),
        tbtMs: numeric('total-blocking-time'),
    };
}
