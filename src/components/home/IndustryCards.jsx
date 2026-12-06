import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import SiteMockup from './SiteMockup';
import { buildBrief } from '../../lib/buildBrief';
import { regions } from '../../data/siteContent';

// One card per trade page that exists. Each preview is a sample site drawn by the same
// engine as the hero, so the cards show what that trade would actually get.
const CARDS = [
    { to: '/industries/plumbing', title: 'Plumbers', line: 'Emergency calls, water heaters and drains, each with its own page.', sample: 'Harbor Plumbing', style: 'clean' },
    { to: '/industries/electrical', title: 'Electricians', line: 'Residential, commercial and industrial work, sorted so the right jobs call.', sample: 'Summit Electric', style: 'bold' },
    { to: '/industries/hvac', title: 'Heating & air', line: 'No-cool calls, tune-ups and replacements, ready for every season.', sample: 'Northwind HVAC', style: 'clean' },
    { to: '/industries/roofing', title: 'Roofers', line: 'Storm repair, replacements and free inspections that turn into jobs.', sample: 'Ironwood Roofing', style: 'bold' },
    { to: '/industries/oilfield-industrial', title: 'Oilfield & industrial', line: 'Capabilities, safety and crews laid out the way buyers check them.', sample: 'Red Rock Oilfield Services', style: 'classic' },
    { to: '/industries/service-businesses', title: 'Every other service business', line: 'Cleaners, landscapers, detailers and more. Same system, your trade.', sample: 'Bluebird Cleaning Co.', style: 'clean' },
];

const MORE_TRADES = [
    'Landscaping', 'Cleaning', 'Pest control', 'Pressure washing', 'Fencing', 'Concrete', 'Tree service',
    'Auto detailing', 'Pools', 'Movers', 'Painters', 'Handyman', 'Garage doors', 'Solar',
];

const focusBuilder = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => document.getElementById('biz')?.focus({ preventScroll: true }), 650);
};

function TradeCard({ card }) {
    const brief = useMemo(() => buildBrief(card.sample), [card.sample]);
    return (
        <Link
            to={card.to}
            className="group relative flex flex-col overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-[#0b0d14] transition duration-300 hover:-translate-y-1 hover:border-sun/40 hover:shadow-[0_30px_80px_-30px_rgba(255,106,26,.45)]"
        >
            <div className="relative overflow-hidden border-b border-white/[0.06] p-3 pb-0">
                <div className="pointer-events-none overflow-hidden rounded-t-[0.8rem] border border-b-0 border-white/10" aria-hidden="true">
                    <div className="flex h-5 items-center gap-1 bg-[#12141c] px-2.5">
                        {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-white/15" />)}
                    </div>
                    <div className="h-[11.5rem] overflow-hidden">
                        <SiteMockup brief={brief} style={card.style} variant="desktop" still />
                    </div>
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0b0d14] to-transparent" aria-hidden="true" />
            </div>
            <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="font-heading text-xl font-semibold tracking-[-0.03em] text-white">{card.title}</h3>
                <p className="mt-2 flex-1 text-[0.93rem] leading-6 text-bone/60">{card.line}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-sun">
                    Websites for {card.title.toLowerCase().replace('every other ', '')} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
                </span>
            </div>
        </Link>
    );
}

export default function IndustryCards() {
    return (
        <section id="industries" className="relative overflow-hidden bg-coal py-24 sm:py-32" aria-labelledby="industries-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="blueprint-field absolute inset-0 opacity-50 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" aria-hidden="true" />

            <div className="wide-shell relative">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <p className="eyebrow">Industries</p>
                        <h2 id="industries-title" className="mt-5 font-heading text-[2.4rem] font-semibold leading-[1] tracking-[-0.045em] text-white sm:text-[3.4rem]">
                            Built for your business.
                        </h2>
                        <p className="mt-5 text-bone/65 sm:text-lg">
                            Every trade gets found, judged and called in its own way. Each site is built around how your customers actually pick someone.
                        </p>
                    </div>
                    <Link to="/industries" className="inline-flex flex-none items-center gap-1.5 text-sm text-bone/75 transition hover:text-sun">
                        All industries <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>

                <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {CARDS.map((card) => <TradeCard key={card.to} card={card} />)}
                </div>

                <div className="mt-12 grid gap-8 border-t border-white/[0.08] pt-10 lg:grid-cols-[1.4fr_1fr]">
                    <div>
                        <p className="font-data text-[0.68rem] uppercase tracking-[0.18em] text-fog">Also built for</p>
                        <ul className="mt-4 flex flex-wrap gap-2">
                            {MORE_TRADES.map((t) => (
                                <li key={t}>
                                    <Link to="/industries/service-businesses" className="inline-block rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-sm text-bone/70 transition hover:border-sun/40 hover:text-white">
                                        {t}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-5 text-sm text-bone/55">
                            Don’t see yours? <a href="#top" onClick={focusBuilder} className="text-white underline decoration-sun/70 underline-offset-4">Type it in the box up top</a>. It works for any business.
                        </p>
                    </div>
                    <div>
                        <p className="font-data text-[0.68rem] uppercase tracking-[0.18em] text-fog">Local pages</p>
                        <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                            {regions.map((r) => (
                                <li key={r.slug}><Link to={`/texas/${r.slug}`} className="text-bone/70 transition hover:text-sun">{r.name}</Link></li>
                            ))}
                            <li><Link to="/texas" className="text-bone/70 transition hover:text-sun">All of Texas</Link></li>
                            <li><Link to="/playbooks" className="text-bone/70 transition hover:text-sun">Guides for owners</Link></li>
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}
