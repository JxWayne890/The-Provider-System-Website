import { Link } from 'react-router-dom';
import { ArrowRight, PhoneCall } from 'lucide-react';
import SEO from '../components/SEO';
import { PageHero, SectionHeading } from '../components/PageElements';
import { CarePlanCard, PricingCards } from '../components/PricingCards';
import { packages, pricingFaq } from '../data/pricing';

const schemas = [
    ...packages.map((pkg) => ({
        '@context': 'https://schema.org',
        '@type': 'Offer',
        name: pkg.name,
        description: pkg.bestFor,
        price: pkg.price.replace('$', ''),
        priceCurrency: 'USD',
        seller: { '@type': 'Organization', name: 'The Provider System' },
    })),
    {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: pricingFaq.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
    },
];

export default function PricingPage() {
    return (
        <main>
            <SEO
                title="Website Pricing for Service Businesses"
                description="Starter Site $497, Growth Site $997, or Site on a Plan for $99 to start. Optional Care Plan $49/month. Every package starts with a free website preview."
                url="/pricing"
                schemas={schemas}
            />
            <PageHero
                eyebrow="Pricing"
                title="Simple prices. You own what you buy."
                description="Pay once, or start for $99 and spread it over a year. Every package starts with a free preview of your new site, so you know exactly what you're getting."
                breadcrumbs={[{ label: 'Pricing' }]}
                actions={
                    <>
                        <Link to="/start" className="button-primary">
                            Get my free website preview
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <a href="tel:+13252495191" className="button-ghost-dark">
                            <PhoneCall className="h-4 w-4" aria-hidden="true" />
                            (325) 249-5191
                        </a>
                    </>
                }
            />

            <section className="section-pad bg-background">
                <div className="page-shell">
                    <PricingCards />
                    <CarePlanCard />
                    <p className="mt-8 text-center text-sm text-muted">
                        Need something bigger, like booking, a customer portal, or a custom system?{' '}
                        <Link to="/start" className="font-bold text-accent underline underline-offset-4">
                            Tell us about it
                        </Link>{' '}
                        and we'll quote it up front.
                    </p>
                </div>
            </section>

            <section className="section-pad bg-sand">
                <div className="mx-auto max-w-3xl px-5 sm:px-8">
                    <SectionHeading eyebrow="Questions" title="Before you decide." align="center" />
                    <div className="mt-12 space-y-3">
                        {pricingFaq.map((item) => (
                            <details key={item.q} className="group rounded-2xl bg-white p-6 shadow-card">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold text-primary">
                                    {item.q}
                                    <span className="text-2xl leading-none text-accent transition group-open:rotate-45">+</span>
                                </summary>
                                <p className="mt-4 leading-7 text-muted">{item.a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
