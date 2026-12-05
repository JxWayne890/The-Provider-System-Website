// Keep in sync with ~/site-closer-agent/business.config.ts — the sales agent quotes these exact offers.
export const packages = [
    {
        key: 'starter',
        name: 'Starter Site',
        price: '$497',
        priceNote: 'one time',
        bestFor: 'Small or solo businesses that need a clean, professional site customers can find and call from.',
        includes: [
            'One-page website',
            'Mobile-friendly design',
            'Click-to-call button',
            'Lead capture form',
            'Services, service area, and contact sections',
            'Connected to your Google Business Profile',
            'You own the site, code, and hosting accounts',
            'Up to 3 quick changes before launch',
            'First month of care free',
        ],
    },
    {
        key: 'growth',
        name: 'Growth Site',
        price: '$997',
        priceNote: 'one time',
        featured: true,
        bestFor: 'Established businesses that want to show up on Google and turn visitors into calls and quote requests.',
        includes: [
            'Full multi-page website',
            'A page for each main service',
            'SEO, AEO, and GEO foundations',
            'Mobile-friendly design',
            'Click-to-call buttons and lead capture forms',
            'About and contact pages',
            'Connected to your Google Business Profile',
            'You own the site, code, and hosting accounts',
            'Up to 3 quick changes before launch',
            'First month of care free',
        ],
    },
    {
        key: 'plan',
        name: 'Site on a Plan',
        price: '$99',
        priceNote: 'to start, then $99/month for 12 months',
        bestFor: 'The full Growth Site without a big upfront cost. Care is included the whole time.',
        includes: [
            'Everything in the Growth Site',
            'Hosting setup',
            'Care Plan included for all 12 months',
            'Up to 3 quick changes a month during the plan',
            'You own it all after month 12',
        ],
    },
];

export const carePlan = {
    name: 'Care Plan',
    price: '$49',
    priceNote: 'per month, optional',
    includes: [
        'Uptime and health checks',
        'Forms and buttons checked',
        'Up to 3 quick changes a month (text, photos, colors)',
        'Basic support',
        'General upkeep',
    ],
    notIncluded: ['Redesigns', 'New custom features or systems', 'Paid ads', 'Large content rewrites'],
};

export const pricingFaq = [
    {
        q: 'What is the free website preview?',
        a: 'Type your business on our homepage and answer a few quick questions. We build your full website, with a page for each service and town you serve, and email you a private link, usually within a few minutes. The preview stays up for 3 days. No cost and no obligation.',
    },
    {
        q: 'Do I own my website?',
        a: 'Yes. One-time builds are yours as soon as they are paid for, including the code and the hosting accounts. Site on a Plan is yours after the 12th payment.',
    },
    {
        q: 'How long does it take?',
        a: 'Most Starter Sites launch in about a week and most Growth Sites in about two, depending on how quickly we get your photos, logo, and feedback.',
    },
    {
        q: 'What if I want changes?',
        a: 'You get up to 3 quick changes before launch: things like text, photos, colors or swapping a section. After launch, the Care Plan covers up to 3 quick changes a month. New pages, new features and redesigns are quoted up front.',
    },
    {
        q: 'Are there any other costs?',
        a: 'Your domain name (usually about $12–$20 a year) and any paid hosting you choose. We will tell you exactly what applies to your site before you pay anything.',
    },
    {
        q: 'Do I need the Care Plan?',
        a: 'No. Your first month of care is free with a one-time build, then it is optional. It is already included with Site on a Plan.',
    },
];
