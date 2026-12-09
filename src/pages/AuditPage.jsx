import { useSearchParams } from 'react-router-dom';
import SEO from '../components/SEO';
import AuditForm from '../components/AuditForm';

const checks = [
    {
        name: 'Found',
        question: 'Can people find you on Google?',
        text: 'Your title and description in search results, one clear headline, phone-ready layout, HTTPS, a sitemap, nothing blocking Google, business details for Google, your city and service area, and link previews.',
    },
    {
        name: 'Trusted',
        question: 'Do you look like a real local business?',
        text: 'A visible phone number or address, separate pages for your services, reviews or testimonials on the page, and a privacy policy.',
    },
    {
        name: 'Captured',
        question: 'Can a ready customer reach you in one tap?',
        text: 'A quote or contact form, tap-to-call, online booking, a chat or text option, and a clear next step at the top of the page.',
    },
    {
        name: 'Fast',
        question: 'Does it load fast on a phone?',
        text: 'Google’s own PageSpeed test on a phone: how long the main content takes to appear, whether the page jumps around, and whether it responds when tapped.',
    },
];

const clean = (value, max) => String(value || '').trim().slice(0, max);

export default function AuditPage() {
    const [params] = useSearchParams();
    const site = clean(params.get('site'), 300);
    const email = clean(params.get('email'), 320);

    return (
        <main className="audit-page">
            <SEO
                title="Free Website Lead-Leak Audit"
                description="A free, instant check of your website: can people find you on Google, trust you, reach you in one tap, and load it fast on a phone? Report in about a minute."
                url="/audit"
            />
            <div className="audit-page__inner">
                <p className="audit-page__eyebrow">Free lead-leak audit</p>
                <h1 className="audit-page__title">See where your website is losing jobs.</h1>
                <p className="audit-page__intro">
                    Send your website. In about a minute you&apos;ll see where it&apos;s losing jobs, and we&apos;ll
                    email you the full report. Free, and nothing is installed or changed on your site.
                </p>

                <AuditForm initialSite={site} initialEmail={email} formName="audit_page" source="audit-page" />

                <section className="audit-page__what" aria-labelledby="audit-what-title">
                    <h2 id="audit-what-title" className="audit-page__label">What we check</h2>
                    <ul className="audit-page__grid">
                        {checks.map((item) => (
                            <li key={item.name} className="audit-page__item">
                                <p className="audit-page__name">{item.name}</p>
                                <p className="audit-page__q">{item.question}</p>
                                <p className="audit-page__text">{item.text}</p>
                            </li>
                        ))}
                    </ul>
                    <p className="audit-page__how">
                        We read your homepage the way Google first sees it, plus your robots.txt and sitemap, and run
                        Google&apos;s PageSpeed test on a phone. Every check is a plain pass, improve or fix, and the
                        report says exactly what we looked for.
                    </p>
                    <p className="audit-page__limit">
                        What we can&apos;t see from outside: how fast you reply when someone reaches out. That&apos;s
                        where most jobs are lost.
                    </p>
                </section>
            </div>
        </main>
    );
}
