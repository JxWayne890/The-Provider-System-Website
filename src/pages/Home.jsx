import SEO from '../components/SEO';
import { buildFAQSchema, buildOrganizationSchema } from '../components/SchemaMarkup';
import HeroLive from '../components/home/HeroLive';
import ProofFrame from '../components/home/ProofFrame';
import IndustryCards from '../components/home/IndustryCards';
import { ContactCTA, PricingSection } from '../components/home/PricingContact';
import { FAQ, HOME_FAQ } from '../components/home/HomeSections';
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
        <main>
            <SEO
                title="Website Design for Service Businesses in Texas | The Provider System"
                description="Custom websites for roofers, plumbers, HVAC, electricians and other service businesses in Texas. Built to rank on Google and make your phone ring. From $497, or $99 to start. See your free preview."
                url="/"
                schemas={schemas}
            />
            <HeroLive />
            <ProofFrame />
            <IndustryCards />
            <PricingSection />
            <FAQ />
            <ContactCTA />
        </main>
    );
}
