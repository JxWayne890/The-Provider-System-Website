import SEO from '../components/SEO';
import { buildFAQSchema, buildOrganizationSchema } from '../components/SchemaMarkup';
import BuildHero from '../components/home/BuildHero';
import BlueprintScroll from '../components/home/BlueprintScroll';
import WorkReel from '../components/home/WorkReel';
import GradeMySite from '../components/home/GradeMySite';
import { Bento, FAQ, FinalCTA, HOME_FAQ, Pricing, Process, TradeMarquee } from '../components/home/HomeSections';
import { packages } from '../data/pricing';

const BASE = 'https://theprovidersystem.com';

const schemas = [
    buildOrganizationSchema(),
    {
        '@type': 'WebSite',
        '@id': `${BASE}/#website`,
        name: 'The Provider System',
        url: BASE,
        publisher: { '@id': `${BASE}/#organization` },
    },
    {
        '@type': 'Service',
        '@id': `${BASE}/#website-design`,
        name: 'Website design for service businesses',
        serviceType: 'Website design and local SEO',
        provider: { '@id': `${BASE}/#organization` },
        areaServed: { '@type': 'State', name: 'Texas' },
        audience: {
            '@type': 'BusinessAudience',
            audienceType: 'Local service businesses: roofers, plumbers, HVAC, electricians, landscapers, cleaning companies and contractors',
        },
        hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Website packages',
            itemListElement: packages.map((p) => ({
                '@type': 'Offer',
                name: p.name,
                description: p.bestFor,
                price: p.price.replace(/[^0-9.]/g, ''),
                priceCurrency: 'USD',
                url: `${BASE}/pricing`,
            })),
        },
    },
    buildFAQSchema(HOME_FAQ),
];

export default function Home() {
    return (
        <main id="top">
            <SEO
                title="Website Design for Service Businesses in Texas | The Provider System"
                description="Custom websites for roofers, plumbers, HVAC, electricians and other service businesses in Texas. Built to rank on Google and make your phone ring. From $497, or $99 to start. See your free preview."
                url="/"
                schemas={schemas}
            />
            <BuildHero />
            <TradeMarquee />
            <BlueprintScroll />
            <WorkReel />
            <Bento />
            <GradeMySite />
            <Pricing />
            <Process />
            <FAQ />
            <FinalCTA />
        </main>
    );
}
