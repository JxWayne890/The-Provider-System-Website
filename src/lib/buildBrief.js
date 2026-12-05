// Turns whatever a visitor types ("Smith Roofing, Abilene") into a brief the
// live mockup can render: business name, trade preset, city, palette, copy.

export const TRADES = [
    {
        key: 'roofing',
        label: 'Roofing',
        words: ['roof', 'roofing', 'roofer', 'shingle', 'gutter'],
        icon: 'Home',
        hue: ['#FF6A1A', '#FFC46B'],
        noun: 'roofer',
        promise: 'Roofs that hold through every Texas storm.',
        cta: 'Get a free roof inspection',
        services: ['Roof replacement', 'Storm & hail repair', 'Insurance claims', 'Gutters'],
        stat: ['Hail season ready', 'Free inspections'],
    },
    {
        key: 'plumbing',
        label: 'Plumbing',
        words: ['plumb', 'plumbing', 'plumber', 'drain', 'sewer', 'rooter', 'water heater', 'pipe'],
        icon: 'Droplets',
        hue: ['#2F9BFF', '#7FD3FF'],
        noun: 'plumber',
        promise: 'Leaks fixed today. Done right the first time.',
        cta: 'Call a plumber now',
        services: ['Leak repair', 'Water heaters', 'Drain cleaning', 'Repipes'],
        stat: ['Same-day service', 'Licensed & insured'],
    },
    {
        key: 'hvac',
        label: 'Heating & Air',
        words: ['hvac', 'air', 'heating', 'cooling', 'ac', 'a/c', 'furnace', 'mechanical', 'refrigeration'],
        icon: 'Snowflake',
        hue: ['#38D2FF', '#9CF0FF'],
        noun: 'AC tech',
        promise: 'Cool in summer. Warm in winter. On time, every time.',
        cta: 'Schedule an AC tune-up',
        services: ['AC repair', 'New systems', 'Heating', 'Maintenance plans'],
        stat: ['24/7 emergency', 'Financing available'],
    },
    {
        key: 'electrical',
        label: 'Electrical',
        words: ['electric', 'electrical', 'electrician', 'wiring', 'generator', 'lighting'],
        icon: 'Zap',
        hue: ['#FFD23F', '#FFF1A8'],
        noun: 'electrician',
        promise: 'Safe, clean electrical work. Done to code.',
        cta: 'Book an electrician',
        services: ['Panel upgrades', 'Wiring & outlets', 'Generators', 'Lighting'],
        stat: ['Master electrician', 'Upfront pricing'],
    },
    {
        key: 'lawn',
        label: 'Lawn & Landscape',
        words: ['lawn', 'landscap', 'mow', 'yard', 'turf', 'sod', 'irrigation', 'sprinkler', 'garden'],
        icon: 'Trees',
        hue: ['#3DDC84', '#B4F7A1'],
        noun: 'lawn crew',
        promise: 'The best-looking yard on the block.',
        cta: 'Get a free yard quote',
        services: ['Weekly mowing', 'Landscape design', 'Irrigation', 'Clean-ups'],
        stat: ['Weekly routes open', 'Free estimates'],
    },
    {
        key: 'cleaning',
        label: 'Cleaning',
        words: ['clean', 'cleaning', 'maid', 'janitor', 'janitorial', 'custodial', 'carpet'],
        icon: 'Sparkles',
        hue: ['#4CE0D2', '#C2FFF7'],
        noun: 'cleaning crew',
        promise: 'Spotless spaces. Zero hassle.',
        cta: 'Get a cleaning quote',
        services: ['Commercial cleaning', 'Move-out cleans', 'Deep cleaning', 'Recurring service'],
        stat: ['Bonded & insured', 'Satisfaction guaranteed'],
    },
    {
        key: 'pressure',
        label: 'Pressure Washing',
        words: ['pressure', 'power wash', 'powerwash', 'soft wash', 'washing'],
        icon: 'Waves',
        hue: ['#4DA8FF', '#BCE3FF'],
        noun: 'wash crew',
        promise: 'Make it look brand new again.',
        cta: 'Get a washing quote',
        services: ['House washing', 'Driveways', 'Roof soft wash', 'Commercial'],
        stat: ['Before & after proof', 'Free quotes'],
    },
    {
        key: 'pest',
        label: 'Pest Control',
        words: ['pest', 'termite', 'exterminat', 'bug', 'rodent', 'mosquito'],
        icon: 'Bug',
        hue: ['#A6E22E', '#E4FFB0'],
        noun: 'pest pro',
        promise: 'Bugs out. Peace of mind in.',
        cta: 'Book a pest inspection',
        services: ['Termites', 'General pest', 'Rodents', 'Quarterly plans'],
        stat: ['Family & pet safe', 'Guaranteed results'],
    },
    {
        key: 'concrete',
        label: 'Concrete & Masonry',
        words: ['concrete', 'masonry', 'foundation', 'stone', 'brick', 'paving', 'asphalt'],
        icon: 'Blocks',
        hue: ['#C9B79C', '#F1E6D2'],
        noun: 'concrete crew',
        promise: 'Built solid. Built to last.',
        cta: 'Get a concrete estimate',
        services: ['Driveways', 'Patios', 'Foundations', 'Stamped concrete'],
        stat: ['Decades of slabs', 'Free estimates'],
    },
    {
        key: 'fence',
        label: 'Fencing',
        words: ['fence', 'fencing', 'gate', 'welding', 'iron'],
        icon: 'Fence',
        hue: ['#D99A5B', '#FFD9AE'],
        noun: 'fence crew',
        promise: 'Fences that look sharp and stand strong.',
        cta: 'Get a fence quote',
        services: ['Wood fences', 'Pipe & iron', 'Gates', 'Repairs'],
        stat: ['Ranch & residential', 'Free quotes'],
    },
    {
        key: 'auto',
        label: 'Auto',
        words: ['auto', 'detail', 'detailing', 'mechanic', 'tire', 'collision', 'body shop', 'tint', 'transmission'],
        icon: 'Car',
        hue: ['#FF3D6E', '#FFB3C6'],
        noun: 'shop',
        promise: 'Your ride, treated like ours.',
        cta: 'Book an appointment',
        services: ['Detailing', 'Ceramic coating', 'Repairs', 'Fleet service'],
        stat: ['Honest pricing', 'Fast turnaround'],
    },
    {
        key: 'tree',
        label: 'Tree Service',
        words: ['tree', 'stump', 'arbor', 'trimming'],
        icon: 'TreePine',
        hue: ['#5BD16A', '#C8F7C5'],
        noun: 'tree crew',
        promise: 'Safe removals. Clean job sites.',
        cta: 'Get a free tree quote',
        services: ['Tree removal', 'Trimming', 'Stump grinding', 'Storm clean-up'],
        stat: ['Fully insured', 'Same-week service'],
    },
    {
        key: 'construction',
        label: 'Construction',
        words: ['construct', 'contractor', 'builder', 'builders', 'remodel', 'renovat', 'homes', 'kitchen', 'bath', 'handyman', 'repair'],
        icon: 'HardHat',
        hue: ['#FFB020', '#FFE1A1'],
        noun: 'builder',
        promise: 'Projects done on time, on budget, done right.',
        cta: 'Start your project',
        services: ['Remodels', 'Additions', 'New builds', 'Repairs'],
        stat: ['Licensed GC', 'Clear timelines'],
    },
    {
        key: 'oilfield',
        label: 'Oilfield & Industrial',
        words: ['oil', 'oilfield', 'energy', 'industrial', 'pipeline', 'trucking', 'hauling', 'mining', 'machine', 'fabrication'],
        icon: 'Factory',
        hue: ['#FF8A3D', '#FFD2A8'],
        noun: 'crew',
        promise: 'Field-proven crews. Safety first, every shift.',
        cta: 'Request a quote',
        services: ['Field services', 'Fabrication', 'Hauling', 'Maintenance'],
        stat: ['Safety-first record', '24/7 dispatch'],
    },
    {
        key: 'pool',
        label: 'Pools',
        words: ['pool', 'spa', 'hot tub'],
        icon: 'Waves',
        hue: ['#1FC8FF', '#A9EEFF'],
        noun: 'pool pro',
        promise: 'Crystal-clear water all season.',
        cta: 'Get pool service',
        services: ['Weekly service', 'Repairs', 'Openings', 'Remodels'],
        stat: ['Weekly routes', 'Certified techs'],
    },
    {
        key: 'moving',
        label: 'Moving & Junk',
        words: ['moving', 'movers', 'junk', 'haul', 'storage', 'dumpster'],
        icon: 'Truck',
        hue: ['#FF7A59', '#FFC9B8'],
        noun: 'crew',
        promise: 'Heavy lifting, handled.',
        cta: 'Get a free quote',
        services: ['Local moves', 'Junk removal', 'Dumpsters', 'Clean-outs'],
        stat: ['Same-day pickups', 'Upfront pricing'],
    },
];

const FALLBACK = {
    key: 'service',
    label: 'Local Service',
    words: [],
    icon: 'BadgeCheck',
    hue: ['#FF9F1C', '#FFD79B'],
    noun: 'team',
    promise: 'The local team people trust and recommend.',
    cta: 'Get a free quote',
    services: ['Free estimates', 'Fast scheduling', 'Quality work', 'Local & owned'],
    stat: ['Locally owned', '5-star service'],
};

// Common West Texas + major Texas towns we can recognise without a comma.
const CITIES = [
    'San Angelo', 'Abilene', 'Midland', 'Odessa', 'Lubbock', 'Big Spring', 'Sweetwater', 'Brownwood',
    'Snyder', 'Colorado City', 'Ballinger', 'Brady', 'Sonora', 'Eden', 'Wall', 'Christoval', 'Andrews',
    'Monahans', 'Pecos', 'Fort Stockton', 'Alpine', 'Amarillo', 'Wichita Falls', 'Stephenville', 'Granbury',
    'Weatherford', 'Waco', 'Killeen', 'Temple', 'Austin', 'San Antonio', 'Dallas', 'Fort Worth', 'Houston',
    'El Paso', 'Corpus Christi', 'Tyler', 'Longview', 'Lufkin', 'Bryan', 'College Station', 'Round Rock',
    'Georgetown', 'Frisco', 'Plano', 'McKinney', 'Arlington', 'Denton', 'Mansfield', 'Kerrville',
    'Fredericksburg', 'New Braunfels', 'San Marcos', 'Laredo', 'McAllen', 'Brownsville', 'Beaumont',
    'Denver', 'Phoenix', 'Nashville', 'Miami', 'Chicago', 'Seattle', 'San Diego', 'Atlanta', 'Toronto', 'Vancouver',
    'London', 'Manchester', 'Dublin', 'Sydney', 'Melbourne', 'Auckland', 'Cape Town', 'Dubai', 'Singapore', 'Berlin',
];

const titleCase = (value) =>
    value
        .toLowerCase()
        .replace(/\b([a-z])/g, (m) => m.toUpperCase())
        .replace(/\b(Llc|Inc|Co)\b/g, (m) => m.toUpperCase())
        .replace(/\bHvac\b/g, 'HVAC')
        .replace(/'S\b/g, "'s");

export function detectTrade(text) {
    const lower = ` ${String(text || '').toLowerCase()} `;
    let best = null;
    let bestLen = 0;
    for (const trade of TRADES) {
        for (const word of trade.words) {
            const hit = word.length <= 3 ? new RegExp(`[^a-z]${word}[^a-z]`).test(lower) : lower.includes(word);
            if (hit && word.length > bestLen) {
                best = trade;
                bestLen = word.length;
            }
        }
    }
    return best || FALLBACK;
}

export function tradeByKey(key) {
    return TRADES.find((trade) => trade.key === key) || FALLBACK;
}

export function parseBusiness(raw) {
    const input = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!input) return { name: '', city: '' };

    let name = input;
    let city = '';

    const comma = input.split(/,|\s+[-–—|]\s+/);
    if (comma.length > 1) {
        name = comma[0];
        city = comma.slice(1).join(' ').replace(/\b(tx|texas)\b\.?$/gi, '').trim();
    } else {
        const inMatch = input.match(/^(.*?)\s+in\s+([a-z .']+)$/i);
        if (inMatch) {
            name = inMatch[1];
            city = inMatch[2];
        } else {
            const lower = input.toLowerCase();
            const found = CITIES.find((c) => lower.endsWith(` ${c.toLowerCase()}`));
            if (found) {
                name = input.slice(0, input.length - found.length).trim();
                city = found;
            }
        }
    }

    return { name: titleCase(name).slice(0, 48), city: titleCase(city).slice(0, 32) };
}

export function initialsOf(name) {
    const parts = String(name || '').split(/\s+/).filter((p) => /[a-z0-9]/i.test(p));
    return (parts[0]?.[0] || 'Y').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
}

export function buildBrief(raw, place) {
    const parsed = parseBusiness(raw);
    const trade = detectTrade(`${raw} ${place?.category || ''}`);
    const name = place?.name || parsed.name || 'Your Business';
    const city = place?.city || parsed.city || '';
    return {
        name,
        city,
        trade,
        initials: initialsOf(name),
        phone: place?.phone || '',
        rating: place?.rating ?? null,
        reviewCount: place?.reviewCount ?? null,
        reviews: place?.reviews || [],
        hours: place?.hours || [],
        photo: place?.photo || null,
        address: place?.address || '',
        isReal: Boolean(place),
    };
}

// ── Endless random examples for the hero typewriter ──
const NAME_ROOTS = [
    'Summit', 'Ironwood', 'Blue Ridge', 'Harbor', 'Evergreen', 'True North', 'Red Rock', 'Bayside', 'Granite',
    'Riverbend', 'Northern Lights', 'Golden Gate', 'Maple Leaf', 'Southern Cross', 'Copper Creek', 'Lakeshore',
    'Highland', 'Pioneer', 'Atlas', 'Bluebird', 'Cedar & Pine', 'Silver Line', 'Sunrise', 'Coastal', 'Brightway',
    'Smith', 'Garcia', 'Patel', "O'Connor", 'Nguyen', 'Okafor', 'Rossi', 'Tanaka', 'Silva', 'Murphy', 'Dubois',
    'Schmidt', 'Haddad', 'Kowalski', 'Johansson', 'Martinez', 'Campbell', 'Mendes', 'Walsh', 'Fischer', 'Reyes',
];
const TRADE_WORDS = [
    'Roofing', 'Plumbing', 'Air & Heat', 'Electric', 'Lawn Co.', 'Landscaping', 'Cleaning Co.', 'Pest Control',
    'Concrete', 'Fence & Gate', 'Auto Detailing', 'Tree Service', 'Builders', 'Pool Care', 'Movers',
    'Pressure Washing', 'HVAC', 'Drain & Sewer', 'Solar & Electric', 'Remodeling',
];
const WORLD_CITIES = [
    'Austin', 'Denver', 'Phoenix', 'Nashville', 'Miami', 'Chicago', 'Seattle', 'San Diego', 'Boise', 'Charlotte',
    'Toronto', 'Vancouver', 'Calgary', 'London', 'Manchester', 'Glasgow', 'Dublin', 'Sydney', 'Melbourne',
    'Brisbane', 'Auckland', 'Cape Town', 'Johannesburg', 'Nairobi', 'Lagos', 'Dubai', 'Singapore', 'Lisbon',
    'Barcelona', 'Berlin', 'Amsterdam', 'Mexico City', 'Abilene', 'San Angelo', 'Lubbock', 'Tulsa', 'Atlanta',
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function randomExample() {
    return `${pick(NAME_ROOTS)} ${pick(TRADE_WORDS)}, ${pick(WORLD_CITIES)}`;
}

/** A shuffled stream of examples that never repeats the previous one. */
export function exampleStream() {
    let last = '';
    return () => {
        let next = randomExample();
        while (next === last) next = randomExample();
        last = next;
        return next;
    };
}
