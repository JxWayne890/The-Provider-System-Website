import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight, ArrowUpRight, Bell, Check, KeyRound, Phone, PhoneIncoming, Plus, Search, Workflow, Zap,
} from 'lucide-react';
import { Magnetic, Reveal, SplitWords, useInView } from '../fx';
import { carePlan, packages, pricingFaq } from '../../data/pricing';
import { cn } from '../../lib/cn';

const focusBuilder = (e) => {
    e?.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => document.getElementById('biz')?.focus({ preventScroll: true }), 650);
};

/* ───────── trades marquee ───────── */
const TRADE_WORDS = ['Roofers', 'Plumbers', 'HVAC', 'Electricians', 'Landscapers', 'Cleaning crews', 'Pest control', 'Concrete', 'Fencing', 'Oilfield', 'Detailers', 'Pressure washing', 'Tree service', 'Contractors'];

export function TradeMarquee() {
    const row = [...TRADE_WORDS, ...TRADE_WORDS];
    return (
        <section aria-label="Trades we build websites for" className="relative overflow-hidden border-y border-white/[0.06] bg-ink py-7">
            <div className="flex w-max animate-marquee items-center gap-10 hover:[animation-play-state:paused]">
                {row.map((w, i) => (
                    <span key={i} className="flex items-center gap-10 whitespace-nowrap">
                        <span className={cn('font-heading text-3xl font-semibold tracking-[-0.04em] sm:text-5xl', i % 2 ? 'serif text-fog/50' : 'text-bone/90')}>{w}</span>
                        <span className="h-2 w-2 rounded-full bg-sun/80" aria-hidden="true" />
                    </span>
                ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ink to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink to-transparent" />
        </section>
    );
}

/* ───────── bento ───────── */
function SerpCard() {
    const [ref, inView] = useInView({ threshold: 0.4 });
    const rows = ['Competitor Plumbing Co', 'A1 Rooter Service', 'Big Country Pipes', 'Your Business'];
    // "Your Business" climbs from bottom to top
    const order = inView ? [1, 2, 3, 0] : [0, 1, 2, 3];
    return (
        <div ref={ref} className="relative mt-6 rounded-2xl border border-white/10 bg-ink/70 p-4">
            <div className="flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2.5 text-sm text-bone">
                <Search className="h-4 w-4 text-fog" /> plumber near me abilene
            </div>
            <div className="relative mt-3 h-[13.5rem]">
                {rows.map((r, i) => {
                    const you = r === 'Your Business';
                    return (
                        <div
                            key={r}
                            className={cn('absolute inset-x-0 rounded-xl border p-3 transition-all duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)]', you ? 'z-10 border-sun/50 bg-sun/[0.08] shadow-glow' : 'border-white/[0.06] bg-white/[0.02]')}
                            style={{ top: `${order[i] * 3.4}rem`, transitionDelay: inView ? '400ms' : '0ms' }}
                        >
                            <p className={cn('text-sm font-semibold', you ? 'text-flare' : 'text-[#8AB4F8]')}>{r}</p>
                            <p className="mt-0.5 text-xs text-fog">{you ? '★★★★★ 4.9 · Open now · Abilene, TX' : '★★★★☆ · Abilene, TX'}</p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function CallCard() {
    return (
        <div className="relative mt-6 grid h-44 place-items-center">
            <span className="absolute h-20 w-20 animate-pulse-ring rounded-full bg-[#3DDC84]/30" />
            <span className="absolute h-20 w-20 animate-pulse-ring rounded-full bg-[#3DDC84]/20 [animation-delay:.6s]" />
            <span className="relative grid h-20 w-20 place-items-center rounded-full bg-[#3DDC84] text-ink shadow-[0_0_60px_-5px_#3DDC84]">
                <PhoneIncoming className="h-8 w-8" />
            </span>
            <span className="absolute bottom-0 rounded-full border border-white/10 bg-ink/80 px-3 py-1 font-data text-[0.68rem] text-fog">Incoming · New customer</span>
        </div>
    );
}

function LeadCard() {
    const [ref, inView] = useInView({ threshold: 0.5 });
    const leads = [
        ['Maria G.', 'Roof leak over kitchen', 'now'],
        ['Dustin R.', 'Quote: new AC unit', '4m'],
        ['Kelly P.', 'Weekly mowing, 2 acres', '12m'],
    ];
    return (
        <div ref={ref} className="mt-6 grid gap-2">
            {leads.map(([n, what, t], i) => (
                <div
                    key={n}
                    className={cn('flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur transition-all duration-700', inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0')}
                    style={{ transitionDelay: `${i * 260}ms` }}
                >
                    <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-sun/15 text-sun"><Bell className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-bone">New lead: {n}</span>
                        <span className="block truncate text-xs text-fog">{what}</span>
                    </span>
                    <span className="font-data text-[0.65rem] text-fog">{t}</span>
                </div>
            ))}
        </div>
    );
}

export function Bento() {
    return (
        <section className="section-pad bg-ink" aria-labelledby="bento-title">
            <div className="wide-shell">
                <div className="max-w-3xl">
                    <p className="eyebrow">More than a pretty homepage</p>
                    <h2 id="bento-title" className="section-title mt-5 text-bone">
                        <SplitWords text="Built to make your phone ring," />{' '}
                        <span className="serif ember-text">not just look nice.</span>
                    </h2>
                </div>

                <div className="mt-14 grid gap-4 md:grid-cols-6">
                    <Reveal className="card-surface relative overflow-hidden p-7 md:col-span-3 md:row-span-2">
                        <Tag icon={Search}>Found on Google</Tag>
                        <h3 className="mt-4 font-heading text-3xl font-semibold tracking-[-0.04em] text-bone">Show up when they search “near me.”</h3>
                        <p className="mt-3 max-w-md text-fog">A page for every service and every town you work in, plus the behind-the-scenes labels Google reads. That’s how a local business climbs.</p>
                        <SerpCard />
                    </Reveal>
                    <Reveal delay={80} className="card-surface overflow-hidden p-7 md:col-span-3 lg:col-span-3">
                        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                            <div>
                                <Tag icon={Phone}>One tap</Tag>
                                <h3 className="mt-4 font-heading text-2xl font-semibold tracking-[-0.04em] text-bone">Every page has a call button that actually works on a phone.</h3>
                            </div>
                            <div className="w-44"><CallCard /></div>
                        </div>
                    </Reveal>
                    <Reveal delay={160} className="card-surface p-7 md:col-span-3 lg:col-span-3">
                        <Tag icon={Bell}>Instant leads</Tag>
                        <h3 className="mt-4 font-heading text-2xl font-semibold tracking-[-0.04em] text-bone">Form fills land on your phone in seconds.</h3>
                        <LeadCard />
                    </Reveal>
                    <Reveal className="card-surface p-7 md:col-span-2">
                        <Tag icon={Zap}>Fast</Tag>
                        <h3 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.04em] text-bone">Built lean, so it loads fast on one bar of signal.</h3>
                        <p className="mt-2 text-fog">Slow sites lose half their mobile visitors before the page even shows up.</p>
                    </Reveal>
                    <Reveal delay={80} className="card-surface p-7 md:col-span-2">
                        <Tag icon={KeyRound}>You own it</Tag>
                        <h3 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.04em] text-bone">Your domain. Your code. Your accounts.</h3>
                        <p className="mt-2 text-fog">No hostage situations, ever.</p>
                    </Reveal>
                    <Reveal delay={160} className="card-surface p-7 md:col-span-2">
                        <Tag icon={Workflow}>Grows with you</Tag>
                        <h3 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.04em] text-bone">Add a CRM, follow-ups or an AI receptionist later.</h3>
                        <Link to="/services" className="mt-4 inline-flex items-center gap-1.5 text-sm text-sun hover:underline">See everything we build <ArrowUpRight className="h-4 w-4" /></Link>
                    </Reveal>
                </div>
            </div>
        </section>
    );
}

function Tag(props) {
    const { children } = props;
    const Icon = props.icon;
    return (
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-data text-[0.66rem] uppercase tracking-[0.18em] text-fog">
            <Icon className="h-3.5 w-3.5 text-sun" aria-hidden="true" /> {children}
        </span>
    );
}

/* ───────── pricing ───────── */
export function Pricing() {
    const [monthly, setMonthly] = useState(false);
    const starter = packages.find((p) => p.key === 'starter');
    const growth = packages.find((p) => p.key === 'growth');
    const plan = packages.find((p) => p.key === 'plan');

    return (
        <section id="pricing" className="section-pad relative overflow-hidden bg-coal" aria-labelledby="pricing-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="absolute left-1/2 top-40 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-ember/10 blur-[140px]" aria-hidden="true" />
            <div className="wide-shell relative">
                <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <p className="eyebrow">Honest pricing, right on the page</p>
                        <h2 id="pricing-title" className="section-title mt-5 text-bone">
                            Less than one good job <span className="serif ember-text">pays for it.</span>
                        </h2>
                    </div>
                    <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1" role="group" aria-label="Payment option">
                        {[['Pay once', false], ['Monthly', true]].map(([label, val]) => (
                            <button
                                key={label}
                                type="button"
                                aria-pressed={monthly === val}
                                onClick={() => setMonthly(val)}
                                className={cn('rounded-full px-5 py-2 text-sm font-medium transition', monthly === val ? 'bg-bone text-ink' : 'text-fog hover:text-bone')}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-14 grid gap-5 lg:grid-cols-[1fr_1.15fr]">
                    {/* starter */}
                    <Reveal className={cn('card-surface flex flex-col p-8 transition-opacity duration-500', monthly && 'opacity-40')}>
                        <PlanBody pkg={starter} price={starter.price} note={starter.priceNote} cta="Start with Starter" />
                    </Reveal>
                    {/* growth / plan — flips with the toggle */}
                    <Reveal delay={100} className="relative flex flex-col overflow-hidden rounded-3xl border border-sun/40 bg-gradient-to-b from-sun/[0.10] to-white/[0.02] p-8 shadow-glow">
                        <span className="absolute right-6 top-6 rounded-full bg-sun px-3 py-1 font-data text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink">Most picked</span>
                        <PlanBody
                            pkg={monthly ? plan : growth}
                            price={monthly ? '$99' : growth.price}
                            note={monthly ? 'to start, then $99/mo for 12 months' : growth.priceNote}
                            cta={monthly ? 'Start for $99' : 'Get the Growth Site'}
                            featured
                        />
                    </Reveal>
                </div>

                <Reveal className="mt-5 flex flex-col justify-between gap-4 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 sm:flex-row sm:items-center">
                    <p className="text-bone">
                        <b>{carePlan.name}</b> <span className="text-sun">{carePlan.price}</span> <span className="text-fog">{carePlan.priceNote}. {carePlan.includes.slice(0, 3).join(' · ')}.</span>
                    </p>
                    <Link to="/pricing" className="inline-flex flex-none items-center gap-1.5 text-sm text-sun hover:underline">Full pricing details <ArrowUpRight className="h-4 w-4" /></Link>
                </Reveal>
            </div>
        </section>
    );
}

function PlanBody({ pkg, price, note, cta, featured = false }) {
    return (
        <>
            <h3 className="font-heading text-2xl font-semibold tracking-[-0.03em] text-bone">{pkg.name}</h3>
            <p className="mt-2 max-w-md text-sm text-fog">{pkg.bestFor}</p>
            <p className="mt-7 flex items-baseline gap-3">
                <span key={price} className="animate-rise font-heading text-7xl font-semibold tracking-[-0.06em] text-bone">{price}</span>
                <span className="text-sm text-fog">{note}</span>
            </p>
            <ul className={cn('mt-8 grid flex-1 gap-2.5 text-sm', featured && 'sm:grid-cols-2')}>
                {pkg.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-bone/85">
                        <Check className="mt-0.5 h-4 w-4 flex-none text-sun" aria-hidden="true" /> {item}
                    </li>
                ))}
            </ul>
            <Link to={`/start?package=${pkg.key}`} className={cn('mt-9 w-full', featured ? 'button-primary' : 'button-secondary')}>
                {cta} <ArrowRight className="h-4 w-4" />
            </Link>
        </>
    );
}

/* ───────── process ───────── */
const PROCESS = [
    ['Today', 'You type your name', 'Above, or on a quick call. Takes about a minute.'],
    ['Day 2', 'Your free preview lands', 'A real custom homepage at a private link. Show it to your spouse, your crew, anyone.'],
    ['Week 1–2', 'We launch', 'You tweak until it’s right. We set up Google, forms and your phone. It goes live.'],
    ['After', 'The phone rings', 'We keep it fast, secure and up to date, and you get back to work.'],
];

export function Process() {
    const [ref, inView] = useInView({ threshold: 0.3 });
    return (
        <section className="section-pad bg-ink" aria-labelledby="process-title">
            <div className="wide-shell">
                <p className="eyebrow">What happens next</p>
                <h2 id="process-title" className="section-title mt-5 max-w-3xl text-bone">
                    From hello to live in <span className="serif ember-text">about two weeks.</span>
                </h2>
                <ol ref={ref} className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
                    <span className="absolute left-0 right-0 top-[1.1rem] hidden h-px bg-white/10 md:block" aria-hidden="true" />
                    <span className="absolute left-0 top-[1.1rem] hidden h-px bg-gradient-to-r from-sun to-ember transition-[width] duration-[2s] ease-out md:block" style={{ width: inView ? '100%' : '0%' }} aria-hidden="true" />
                    {PROCESS.map(([when, title, body], i) => (
                        <li key={title} className={cn('relative transition-all duration-700', inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0')} style={{ transitionDelay: `${300 + i * 350}ms` }}>
                            <span className="relative z-10 grid h-9 w-9 place-items-center rounded-full border border-sun/60 bg-ink font-data text-xs text-sun">{i + 1}</span>
                            <p className="mt-6 font-data text-xs uppercase tracking-[0.2em] text-sun">{when}</p>
                            <h3 className="mt-2 font-heading text-2xl font-semibold tracking-[-0.03em] text-bone">{title}</h3>
                            <p className="mt-2 text-fog">{body}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

/* ───────── FAQ ───────── */
export const HOME_FAQ = [
    { q: 'Who builds the websites?', a: 'John and the team at The Provider System in San Angelo, Texas. Every site is designed and built by hand for one business. No templates, no outsourcing.' },
    { q: 'Do you only work in West Texas?', a: 'We’re based in San Angelo and know West Texas best (Abilene, Midland–Odessa, Lubbock and the Concho Valley), but we build for service businesses anywhere in Texas and beyond.' },
    ...pricingFaq,
    { q: 'Will my website show up on Google?', a: 'Every site is built with search in mind: a page for each main service, real local content, fast load times and structured data that tells Google what you do and where. Rankings take time and depend on competition, but we give you the strongest possible foundation.' },
];

export function FAQ() {
    const [open, setOpen] = useState(0);
    return (
        <section className="section-pad bg-coal" aria-labelledby="faq-title">
            <div className="absolute inset-x-0 hairline" aria-hidden="true" />
            <div className="wide-shell grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
                <div>
                    <p className="eyebrow">Questions</p>
                    <h2 id="faq-title" className="section-title mt-5 text-bone">Straight answers.</h2>
                    <p className="mt-5 text-fog">Something not here? Call <a href="tel:+13252495191" className="text-bone underline decoration-sun underline-offset-4">(325) 249-5191</a>.</p>
                </div>
                <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {HOME_FAQ.map((item, i) => {
                        const isOpen = open === i;
                        return (
                            <div key={item.q}>
                                <h3>
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        aria-controls={`faq-${i}`}
                                        onClick={() => setOpen(isOpen ? -1 : i)}
                                        className="flex w-full items-center justify-between gap-6 py-6 text-left font-heading text-lg font-medium text-bone transition hover:text-sun sm:text-xl"
                                    >
                                        {item.q}
                                        <Plus className={cn('h-5 w-5 flex-none text-fog transition duration-300', isOpen && 'rotate-45 text-sun')} aria-hidden="true" />
                                    </button>
                                </h3>
                                <div id={`faq-${i}`} className={cn('grid transition-[grid-template-rows] duration-500', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                                    <p className="overflow-hidden pr-10 text-fog">
                                        <span className="block pb-6 leading-7">{item.a}</span>
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

/* ───────── final CTA ───────── */
export function FinalCTA() {
    return (
        <section className="noise relative isolate overflow-hidden bg-ink py-32 md:py-44" aria-labelledby="final-title">
            <div className="absolute left-1/2 top-1/2 -z-10 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember/25 blur-[160px]" aria-hidden="true" />
            <div className="absolute inset-0 -z-10 grid-field opacity-60" aria-hidden="true" />
            <div className="wide-shell text-center">
                <p className="eyebrow justify-center">Your competitors are hoping you scroll past this</p>
                <h2 id="final-title" className="mx-auto mt-8 max-w-6xl font-heading text-[3.4rem] font-semibold leading-[0.88] tracking-[-0.065em] text-bone sm:text-8xl lg:text-[9.5rem]">
                    <SplitWords text="Let’s build" />
                    <span className="serif ember-text block pb-4">yours.</span>
                </h2>
                <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
                    <Magnetic>
                        <a href="#top" onClick={focusBuilder} className="button-primary !min-h-16 !px-10 !text-base">
                            See my free website <ArrowRight className="h-5 w-5" />
                        </a>
                    </Magnetic>
                    <a href="tel:+13252495191" className="button-secondary !min-h-16 !px-8 !text-base">
                        <Phone className="h-4 w-4" /> (325) 249-5191
                    </a>
                </div>
                <p className="mt-8 text-sm text-fog">Free preview in two business days · No contracts · You own everything</p>
            </div>
        </section>
    );
}
