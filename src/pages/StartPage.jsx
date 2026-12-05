import { ArrowRight, Eye, MousePointerClick, PhoneCall, Rocket } from 'lucide-react';
import SEO from '../components/SEO';
import ContactFormSection from '../components/ContactFormSection';
import { PageHero, SectionHeading } from '../components/PageElements';

const nextSteps = [
    {
        icon: Eye,
        title: 'We build your preview',
        copy: 'Using your business name and city, we build a real preview of your new homepage, usually within two business days.',
    },
    {
        icon: MousePointerClick,
        title: 'You get a private link',
        copy: 'Look it over on your phone. Tell us what you like and what you would change. No cost and no obligation.',
    },
    {
        icon: Rocket,
        title: 'Love it? We launch it',
        copy: 'Pick Starter ($497), Growth ($997), or Site on a Plan ($99 to start) and we take it live.',
    },
];

export default function StartPage() {
    return (
        <main>
            <SEO
                title="Get a Free Website Preview"
                description="Send your business name and city and we'll build a free preview of your new website. No cost, no obligation. Sites from $497 or $99 to start."
                url="/start"
            />
            <PageHero
                eyebrow="Free website preview"
                title="See your new website before you pay a dime."
                description="Tell us your business name and city. We'll build a preview of your new homepage and send you a private link. It takes about a minute to ask."
                breadcrumbs={[{ label: 'Free website preview' }]}
                actions={
                    <>
                        <a href="#contact" className="button-primary">
                            Get my free preview
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                        <a href="tel:+13252495191" className="button-ghost-dark">
                            <PhoneCall className="h-4 w-4" aria-hidden="true" />
                            Call or text (325) 249-5191
                        </a>
                    </>
                }
            />

            <section className="section-pad bg-white">
                <div className="page-shell">
                    <SectionHeading eyebrow="What happens next" title="Three easy steps." />
                    <ol className="mt-12 grid gap-5 md:grid-cols-3">
                        {nextSteps.map((step, i) => (
                            <li key={step.title} className="rounded-3xl border border-primary/10 bg-background p-7">
                                <div className="flex items-center gap-4">
                                    <span className="grid h-10 w-10 place-items-center rounded-full bg-primary font-heading font-bold text-sun">
                                        {i + 1}
                                    </span>
                                    <step.icon className="h-6 w-6 text-accent" aria-hidden="true" />
                                </div>
                                <h2 className="mt-6 text-xl font-bold tracking-[-0.025em] text-primary">{step.title}</h2>
                                <p className="mt-3 text-sm leading-6 text-muted">{step.copy}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <ContactFormSection
                theme="dark"
                heading="Request your free website preview."
                subheading="Your business name, city, and current website or Facebook page (if you have one) is all we need. Prefer to talk? Call or text John."
            />
        </main>
    );
}
