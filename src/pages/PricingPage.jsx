import { Link } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import SEO from '../components/SEO';
import { buildBreadcrumbSchema, buildFAQSchema } from '../components/SchemaMarkup';
import { FinalCTA, Pricing } from '../components/home/HomeSections';
import { carePlan, packages, pricingFaq } from '../data/pricing';
import { Reveal } from '../components/fx';

const BASE = 'https://theprovidersystem.com';

export default function PricingPage() {
    const schemas = [
        buildBreadcrumbSchema([{ name: 'Home', url: `${BASE}/` }, { name: 'Pricing', url: `${BASE}/pricing` }]),
        {
            '@type': 'OfferCatalog',
            '@id': `${BASE}/pricing#offers`,
            name: 'Website packages for service businesses',
            itemListElement: packages.map((p) => ({
                '@type': 'Offer',
                name: p.name,
                description: p.bestFor,
                price: p.price.replace(/[^0-9.]/g, ''),
                priceCurrency: 'USD',
                seller: { '@id': `${BASE}/#organization` },
            })),
        },
        buildFAQSchema(pricingFaq),
    ];

    return (
        <main>
            <SEO
                title="Website Pricing for Service Businesses"
                description="Clear website pricing for service businesses: Starter Site $497, Growth Site $997, or $99 to start with Site on a Plan. Care Plan $49/month. You own everything."
                url="/pricing"
                schemas={schemas}
            />
            <section className="noise relative isolate overflow-hidden bg-ink pb-8 pt-40 md:pt-48">
                <div className="absolute -left-40 top-10 -z-10 h-[30rem] w-[30rem] [background:radial-gradient(circle,rgba(255,106,26,0.26),transparent_68%)]" aria-hidden="true" />
                <div className="grid-field absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
                <div className="wide-shell">
                    <p className="eyebrow">Pricing</p>
                    <h1 className="display-title mt-6 max-w-5xl">
                        Simple prices. <span className="serif ember-text">No surprises.</span>
                    </h1>
                    <p className="body-large mt-6 max-w-2xl">
                        Every site is custom, built by hand, and yours to keep. Start with a free preview. You only pay if you love it.
                    </p>
                </div>
            </section>

            <Pricing />

            <section className="section-pad bg-ink">
                <div className="wide-shell grid gap-12 lg:grid-cols-2">
                    <Reveal className="card-surface p-8">
                        <h2 className="font-heading text-3xl font-semibold tracking-[-0.04em] text-bone">
                            {carePlan.name} <span className="text-sun">{carePlan.price}</span>
                            <span className="ml-2 text-base font-normal text-fog">{carePlan.priceNote}</span>
                        </h2>
                        <div className="mt-8 grid gap-8 sm:grid-cols-2">
                            <div>
                                <h3 className="font-data text-xs uppercase tracking-[0.2em] text-fog">Included</h3>
                                <ul className="mt-4 grid gap-2.5">
                                    {carePlan.includes.map((i) => <li key={i} className="flex gap-2.5 text-bone/85"><Check className="mt-1 h-4 w-4 flex-none text-sun" />{i}</li>)}
                                </ul>
                            </div>
                            <div>
                                <h3 className="font-data text-xs uppercase tracking-[0.2em] text-fog">Quoted separately</h3>
                                <ul className="mt-4 grid gap-2.5">
                                    {carePlan.notIncluded.map((i) => <li key={i} className="flex gap-2.5 text-fog"><X className="mt-1 h-4 w-4 flex-none" />{i}</li>)}
                                </ul>
                            </div>
                        </div>
                    </Reveal>
                    <Reveal delay={100}>
                        <h2 className="section-title text-bone">Pricing questions</h2>
                        <dl className="mt-8 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                            {pricingFaq.map((f) => (
                                <div key={f.q} className="py-5">
                                    <dt className="font-heading text-lg font-medium text-bone">{f.q}</dt>
                                    <dd className="mt-2 leading-7 text-fog">{f.a}</dd>
                                </div>
                            ))}
                        </dl>
                        <Link to="/start" className="button-primary mt-8">Get my free preview <ArrowRight className="h-4 w-4" /></Link>
                    </Reveal>
                </div>
            </section>
            <FinalCTA />
        </main>
    );
}
