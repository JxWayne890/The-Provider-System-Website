import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Mail } from 'lucide-react';
import { carePlan, packages } from '../../data/pricing';
import { cn } from '../../lib/cn';

const EMAIL = 'theprovidersystem@gmail.com';

const focusBuilder = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => document.getElementById('biz')?.focus({ preventScroll: true }), 650);
};

export function PricingSection() {
    return (
        <section id="pricing" className="relative overflow-hidden bg-ink py-24 sm:py-32" aria-labelledby="pricing-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="absolute left-1/2 top-40 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full opacity-30 blur-[80px] [background:radial-gradient(closest-side,rgba(255,106,26,.7),transparent)]" aria-hidden="true" />

            <div className="wide-shell relative">
                <div className="max-w-2xl">
                    <p className="eyebrow">Pricing</p>
                    <h2 id="pricing-title" className="mt-5 font-heading text-[2.4rem] font-semibold leading-[1] tracking-[-0.045em] text-white sm:text-[3.4rem]">
                        Simple prices.<br />Right on the page.
                    </h2>
                    <p className="mt-5 text-bone/65 sm:text-lg">One-time builds you own outright, or the full site on a small monthly plan.</p>
                </div>

                <div className="mt-12 grid gap-4 lg:grid-cols-3">
                    {packages.map((pkg) => (
                        <div
                            key={pkg.key}
                            className={cn(
                                'relative flex flex-col rounded-[1.4rem] p-7 sm:p-8',
                                pkg.featured
                                    ? 'border border-sun/45 bg-gradient-to-b from-sun/[0.10] to-white/[0.02] shadow-[0_0_60px_-20px_rgba(255,106,26,.7)]'
                                    : 'border border-white/[0.08] bg-white/[0.025]'
                            )}
                        >
                            <p className="font-heading text-lg font-semibold text-white">{pkg.name}</p>
                            <p className="mt-4 flex items-baseline gap-2">
                                <span className="font-heading text-5xl font-semibold tracking-[-0.05em] text-white">{pkg.price}</span>
                                <span className="text-sm text-fog">{pkg.priceNote}</span>
                            </p>
                            <p className="mt-4 text-[0.93rem] leading-6 text-bone/65">{pkg.bestFor}</p>
                            <ul className="mt-6 grid gap-2.5 border-t border-white/[0.08] pt-6 text-[0.92rem]">
                                {pkg.includes.map((item) => (
                                    <li key={item} className="flex gap-2.5 text-bone/80">
                                        <Check className="mt-0.5 h-4 w-4 flex-none text-sun" aria-hidden="true" />{item}
                                    </li>
                                ))}
                            </ul>
                            <a
                                href={`mailto:${EMAIL}?subject=${encodeURIComponent(`${pkg.name} for my business`)}`}
                                className={cn(
                                    'mt-8 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition hover:-translate-y-px',
                                    pkg.featured ? 'bg-[#fff] text-ink' : 'border border-white/15 bg-white/[0.04] text-white hover:border-white/30'
                                )}
                            >
                                Ask about the {pkg.name} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                        </div>
                    ))}
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 rounded-[1.4rem] border border-white/[0.08] bg-white/[0.02] p-6 sm:flex-row sm:items-center">
                    <p className="text-bone">
                        <b className="font-semibold">{carePlan.name}</b> <span className="text-sun">{carePlan.price}</span>{' '}
                        <span className="text-fog">{carePlan.priceNote}. {carePlan.includes.slice(0, 3).join(' · ')}.</span>
                    </p>
                    <Link to="/pricing" className="inline-flex flex-none items-center gap-1.5 text-sm text-sun hover:underline">
                        Full pricing details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}

export function ContactCTA() {
    return (
        <section id="contact" className="relative isolate overflow-hidden bg-ink py-28 sm:py-40" aria-labelledby="contact-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="blueprint-field absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,black,transparent)]" aria-hidden="true" />
            <div className="absolute left-1/2 top-1/2 -z-10 h-[34rem] w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-[80px] [background:radial-gradient(closest-side,rgba(255,138,40,.9),rgba(255,106,26,.4)_50%,transparent)]" aria-hidden="true" />
            <div className="hero-grain pointer-events-none absolute inset-0" aria-hidden="true" />

            <div className="wide-shell relative text-center">
                <p className="eyebrow justify-center">Contact</p>
                <h2 id="contact-title" className="mx-auto mt-6 font-heading text-[2.8rem] font-semibold leading-[0.98] tracking-[-0.05em] text-white sm:text-7xl">
                    Let’s build yours.
                </h2>
                <p className="mx-auto mt-6 max-w-xl text-bone/65 sm:text-lg">
                    Tell us your business name and city, or send the link to your current site. You’ll get a straight answer by email.
                </p>
                <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                    <a href={`mailto:${EMAIL}?subject=${encodeURIComponent('Website for my business')}`} className="inline-flex items-center gap-2.5 rounded-full bg-[#fff] px-7 py-4 text-base font-semibold text-ink transition hover:-translate-y-px hover:shadow-[0_14px_40px_-10px_rgba(255,255,255,.4)]">
                        <Mail className="h-5 w-5" aria-hidden="true" /> {EMAIL}
                    </a>
                    <a href="#top" onClick={focusBuilder} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-white transition hover:border-white/30">
                        Or build your preview <ArrowRight className="h-4 w-4 -rotate-90" aria-hidden="true" />
                    </a>
                </div>
            </div>
        </section>
    );
}
