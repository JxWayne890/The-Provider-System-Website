import { Link } from 'react-router-dom';
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    Eye,
    MapPin,
    MousePointerClick,
    Phone,
    PhoneCall,
    Rocket,
    Search,
    Smartphone,
} from 'lucide-react';
import SEO from '../components/SEO';
import { SectionHeading } from '../components/PageElements';
import { CarePlanCard, PricingCards } from '../components/PricingCards';
import { projects } from '../data/projects';
import { pricingFaq } from '../data/pricing';

const featuredSlugs = [
    'total-quality-plumbing',
    'weathersbee-electric',
    'master-commercial-clean',
    'adrians-custom-services',
    'mansfield-mining',
    'heart-of-texas-outfitters',
];
const featuredProjects = featuredSlugs.map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);
const heroShots = featuredProjects.slice(0, 3);

const problems = [
    {
        icon: Search,
        title: 'Customers can’t find you',
        copy: 'When someone in town searches for what you do, your competitor shows up and you don’t.',
    },
    {
        icon: Smartphone,
        title: 'Your site is hard to use on a phone',
        copy: 'Most of your customers are on their phone. If they can’t tap to call in two seconds, they leave.',
    },
    {
        icon: Eye,
        title: 'You only have a Facebook page',
        copy: 'Facebook is great, but a lot of people won’t hire a business they can’t find on Google with a real website.',
    },
];

const steps = [
    {
        icon: Eye,
        title: 'Get your free preview',
        copy: 'Tell us your business name and city. We build a real preview of your new homepage and send you a private link, usually within two business days.',
    },
    {
        icon: MousePointerClick,
        title: 'Pick a package',
        copy: 'Like it? Choose the package that fits. Pay once, or start for $99 with Site on a Plan. We make changes until you love it.',
    },
    {
        icon: Rocket,
        title: 'Go live and get calls',
        copy: 'We launch it, connect it to your Google Business Profile, and make sure every button and form reaches you.',
    },
];

const included = [
    'Built for phones first',
    'Tap-to-call on every page',
    'Quote and contact forms that reach you',
    'Set up so Google can find you',
    'Your services and the towns you serve',
    'You own the site and the accounts',
];

const markets = [
    ['San Angelo', '/texas/san-angelo-concho-valley'],
    ['Abilene', '/texas/abilene-big-country'],
    ['Midland–Odessa', '/texas/midland-odessa'],
    ['Lubbock', '/texas/lubbock'],
];

const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pricingFaq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
};

export default function Home() {
    return (
        <main>
            <SEO
                title="Websites for Service Businesses from $497 | The Provider System"
                description="Professional, mobile-friendly websites for plumbers, electricians, roofers, cleaners, and other service businesses. From $497, or $99 to start. Get a free preview of your new site."
                url="/"
                schema={faqSchema}
            />

            {/* Hero */}
            <section className="relative overflow-hidden bg-primary pb-20 pt-36 text-white md:pb-28 md:pt-44">
                <div className="grid-field absolute inset-0 opacity-70" aria-hidden="true" />
                <div className="page-shell relative grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
                    <div>
                        <p className="eyebrow mb-5 text-sun">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            Built in San Angelo, Texas
                        </p>
                        <h1 className="display-title">
                            A website that makes your phone <span className="text-sun">ring.</span>
                        </h1>
                        <p className="mt-7 max-w-2xl text-lg leading-8 text-white/75 md:text-xl md:leading-9">
                            Professional websites for plumbers, electricians, roofers, cleaners, and every kind of
                            service business. From <strong className="text-white">$497</strong>, or{' '}
                            <strong className="text-white">$99 to start</strong>. See yours before you pay a dime.
                        </p>
                        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                            <Link to="/start" className="button-primary">
                                Get my free website preview
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link to="/pricing" className="button-ghost-dark">
                                See pricing
                            </Link>
                        </div>
                        <ul className="mt-9 grid max-w-xl gap-3 text-sm font-semibold text-white/80 sm:grid-cols-2">
                            {['Free preview in about 2 days', 'You own everything', 'Unlimited revisions before launch', 'A real local person: John'].map(
                                (item) => (
                                    <li key={item} className="flex items-center gap-2">
                                        <Check className="h-4 w-4 flex-none text-sun" aria-hidden="true" />
                                        {item}
                                    </li>
                                )
                            )}
                        </ul>
                    </div>

                    <div className="relative hidden h-[30rem] lg:block" aria-hidden="true">
                        {heroShots.map((project, i) => (
                            <div
                                key={project.slug}
                                className="absolute w-[78%] overflow-hidden rounded-2xl border border-white/15 bg-white shadow-lift"
                                style={{
                                    top: `${i * 5.5}rem`,
                                    left: `${i * 11}%`,
                                    transform: `rotate(${(i - 1) * 2.5}deg)`,
                                    zIndex: i,
                                }}
                            >
                                <div className="flex gap-1.5 bg-sand px-3 py-2">
                                    <span className="h-2 w-2 rounded-full bg-primary/25" />
                                    <span className="h-2 w-2 rounded-full bg-primary/25" />
                                    <span className="h-2 w-2 rounded-full bg-primary/25" />
                                </div>
                                <img
                                    src={project.preview.desktop.src}
                                    alt=""
                                    className="aspect-[16/10] w-full object-cover object-top"
                                    loading={i === 0 ? 'eager' : 'lazy'}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Problems */}
            <section className="section-pad bg-white">
                <div className="page-shell">
                    <SectionHeading
                        eyebrow="Sound familiar?"
                        title="You’re great at the work. Your website should be too."
                        description="If any of these are true, you’re losing calls to the company down the road."
                    />
                    <div className="mt-12 grid gap-5 md:grid-cols-3">
                        {problems.map((item) => (
                            <article key={item.title} className="rounded-3xl border border-primary/10 bg-background p-7">
                                <item.icon className="h-7 w-7 text-accent" aria-hidden="true" />
                                <h3 className="mt-6 text-xl font-bold tracking-[-0.025em] text-primary">{item.title}</h3>
                                <p className="mt-3 text-sm leading-6 text-muted">{item.copy}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="section-pad bg-sand">
                <div className="page-shell">
                    <SectionHeading eyebrow="How it works" title="See it first. Pay only if you love it." align="center" />
                    <ol className="mt-14 grid gap-6 md:grid-cols-3">
                        {steps.map((step, i) => (
                            <li key={step.title} className="rounded-3xl bg-white p-8 shadow-card">
                                <div className="flex items-center gap-4">
                                    <span className="grid h-11 w-11 place-items-center rounded-full bg-primary font-heading text-lg font-bold text-sun">
                                        {i + 1}
                                    </span>
                                    <step.icon className="h-6 w-6 text-accent" aria-hidden="true" />
                                </div>
                                <h3 className="mt-6 text-xl font-bold tracking-[-0.025em] text-primary">{step.title}</h3>
                                <p className="mt-3 text-sm leading-6 text-muted">{step.copy}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-12 text-center">
                        <Link to="/start" className="button-primary">
                            Get my free website preview
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Work */}
            <section className="section-pad bg-white">
                <div className="page-shell">
                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <SectionHeading
                            eyebrow="Real sites for real businesses"
                            title="Websites we’ve built."
                            description="Real businesses, live sites. Click any one to see the details."
                        />
                        <Link to="/work" className="button-secondary self-start md:self-auto">
                            See all our work
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {featuredProjects.map((project) => (
                            <Link
                                key={project.slug}
                                to={`/work/${project.slug}`}
                                className="group overflow-hidden rounded-3xl border border-primary/10 bg-background transition hover:-translate-y-1 hover:shadow-lift"
                            >
                                <div className="overflow-hidden bg-sand">
                                    <img
                                        src={project.preview.desktop.src}
                                        alt={project.preview.desktop.alt}
                                        className="aspect-[16/10] w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                                        loading="lazy"
                                    />
                                </div>
                                <div className="p-6">
                                    <p className="font-data text-[0.62rem] font-bold uppercase tracking-[0.16em] text-accent">
                                        {project.location || project.region}
                                    </p>
                                    <h3 className="mt-2 text-lg font-bold text-primary">{project.client}</h3>
                                    <p className="mt-1 text-sm text-muted">{project.category}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Included */}
            <section className="section-pad bg-primary text-white">
                <div className="page-shell grid gap-12 lg:grid-cols-2 lg:items-center">
                    <SectionHeading
                        dark
                        eyebrow="Every site includes"
                        title="Everything you need to look professional and get found."
                        description="No tech talk, no surprise invoices. You get a site that works on every phone and makes it easy to call you."
                    />
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {included.map((item) => (
                            <li key={item} className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-5">
                                <Check className="mt-0.5 h-5 w-5 flex-none text-sun" aria-hidden="true" />
                                <span className="text-sm font-semibold leading-6">{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Pricing */}
            <section id="pricing" className="section-pad bg-background">
                <div className="page-shell">
                    <SectionHeading
                        eyebrow="Simple pricing"
                        title="Honest prices. No surprises."
                        description="Pay once and own it, or start for $99 and spread it out. Every package starts with a free preview."
                        align="center"
                    />
                    <div className="mt-16">
                        <PricingCards />
                        <CarePlanCard />
                    </div>
                </div>
            </section>

            {/* Founder */}
            <section className="section-pad bg-white">
                <div className="page-shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
                    <div className="grid aspect-square max-w-sm place-items-center rounded-[2rem] bg-primary text-white shadow-lift">
                        <div className="text-center">
                            <p className="font-heading text-7xl font-semibold text-sun">JW</p>
                            <p className="mt-3 font-data text-xs font-bold uppercase tracking-[0.2em] text-white/70">
                                San Angelo, Texas
                            </p>
                        </div>
                    </div>
                    <div>
                        <p className="eyebrow mb-4">Who you’ll work with</p>
                        <h2 className="section-title text-primary">Hi, I’m John.</h2>
                        <div className="mt-6 space-y-4 text-lg leading-8 text-muted">
                            <p>
                                I build websites for service businesses from right here in San Angelo. When you call,
                                you get me, not a call center or a ticket system.
                            </p>
                            <p>
                                I keep it simple: you see your site before you pay, the price is on this page, and you
                                own what you buy.
                            </p>
                        </div>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <a href="tel:+13252495191" className="button-primary">
                                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                                Call or text (325) 249-5191
                            </a>
                            <Link to="/about" className="button-secondary">
                                More about us
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* FAQ */}
            <section className="section-pad bg-sand">
                <div className="mx-auto max-w-3xl px-5 sm:px-8">
                    <SectionHeading eyebrow="Questions" title="Good questions to ask." align="center" />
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

            {/* Final CTA */}
            <section className="bg-primary px-5 py-20 text-white sm:px-8 md:py-28 lg:px-12">
                <div className="mx-auto max-w-4xl text-center">
                    <h2 className="section-title text-white">Want to see your new website?</h2>
                    <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/70">
                        Send your business name and city. We’ll build a free preview and send you the link. No cost, no
                        pressure.
                    </p>
                    <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                        <Link to="/start" className="button-primary">
                            Get my free website preview
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <a href="tel:+13252495191" className="button-ghost-dark">
                            <Phone className="h-4 w-4" aria-hidden="true" />
                            (325) 249-5191
                        </a>
                    </div>
                    <p className="mt-10 text-sm text-white/55">
                        Serving{' '}
                        {markets.map(([label, to], i) => (
                            <span key={to}>
                                <Link to={to} className="underline decoration-white/30 underline-offset-4 hover:text-white">
                                    {label}
                                </Link>
                                {i < markets.length - 1 ? ', ' : ''}
                            </span>
                        ))}
                        , all of{' '}
                        <Link to="/texas" className="underline decoration-white/30 underline-offset-4 hover:text-white">
                            West Texas
                        </Link>
                        , and businesses nationwide.
                    </p>
                </div>
            </section>
        </main>
    );
}
