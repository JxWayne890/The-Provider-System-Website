import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { projects } from '../../data/projects';
import { cn } from '../../lib/cn';

// Real, live client sites only. Order = strongest service-business proof first.
const FEATURED = ['total-quality-plumbing', 'weathersbee-electric', 'master-commercial-clean', 'adrians-custom-services', 'heart-of-texas-outfitters', 'abilene-commercial'];
const SHORT = {
    'total-quality-plumbing': 'Plumbing',
    'weathersbee-electric': 'Electrical',
    'master-commercial-clean': 'Commercial cleaning',
    'adrians-custom-services': 'Contractor',
    'heart-of-texas-outfitters': 'Outdoors',
    'abilene-commercial': 'Real estate',
};

const hostOf = (url) => url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');

export default function ProofFrame() {
    const featured = FEATURED.map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);
    const [active, setActive] = useState(featured[0]?.slug);
    const project = featured.find((p) => p.slug === active) || featured[0];
    // how far the screenshot can travel inside the frame (16:10 window), measured once it loads
    const [travel, setTravel] = useState({});

    if (!project) return null;

    const onShotLoad = (slug) => (e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (!w || !h) return;
        const visible = (w * 0.625) / h;
        setTravel((t) => ({ ...t, [slug]: `${-Math.max(0, Math.min(0.85, 1 - visible)) * 100}%` }));
    };

    return (
        <section id="work" className="relative overflow-hidden bg-ink py-24 sm:py-32" aria-labelledby="proof-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="absolute -left-40 top-1/3 -z-0 h-[30rem] w-[40rem] rounded-full opacity-25 blur-[80px] [background:radial-gradient(closest-side,rgba(255,106,26,.8),transparent)]" aria-hidden="true" />

            <div className="wide-shell relative">
                <div className="grid gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
                    {/* left: what you're looking at */}
                    <div className="relative z-[2]">
                        <p className="eyebrow">Proof, not promises</p>
                        <h2 id="proof-title" className="mt-5 font-heading text-[2.4rem] font-semibold leading-[1] tracking-[-0.045em] text-white sm:text-[3.4rem]">
                            Real sites.<br />Live right now.
                        </h2>
                        <p className="mt-5 text-bone/65 sm:text-lg">
                            Every site here belongs to a real business and is live today. Pick one, then go click around the real thing.
                        </p>

                        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Client sites">
                            {featured.map((p) => (
                                <button
                                    key={p.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={p.slug === project.slug}
                                    aria-controls="proof-panel"
                                    onClick={() => setActive(p.slug)}
                                    className={cn(
                                        'rounded-full border px-3.5 py-2 text-sm transition',
                                        p.slug === project.slug ? 'border-white bg-[#fff] font-medium text-ink' : 'border-white/12 bg-white/[0.03] text-bone/70 hover:border-white/30 hover:text-white'
                                    )}
                                >
                                    {SHORT[p.slug] || p.category}
                                </button>
                            ))}
                        </div>

                        <div id="proof-panel" role="tabpanel" className="mt-8 border-t border-white/[0.08] pt-7" aria-live="polite">
                            <p className="font-heading text-2xl font-semibold tracking-[-0.03em] text-white">{project.client}</p>
                            <p className="mt-1 font-data text-[0.72rem] uppercase tracking-[0.14em] text-fog">
                                {[project.category, project.location].filter(Boolean).join(' · ')}
                            </p>
                            <p className="mt-4 leading-7 text-bone/70">{project.summary}</p>
                            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#fff] px-5 py-2.5 text-sm font-semibold text-ink transition hover:-translate-y-px">
                                    Visit {hostOf(project.liveUrl)} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </a>
                                <Link to={`/work/${project.slug}`} className="inline-flex items-center gap-1.5 text-sm text-bone/75 transition hover:text-sun">
                                    How we built it <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                            <Link to="/work" className="mt-8 inline-flex items-center gap-1.5 font-data text-[0.72rem] uppercase tracking-[0.14em] text-sun hover:underline">
                                See all {projects.length} client sites <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>

                    {/* right: desktop browser frame that runs off the screen edge */}
                    <div className="relative hidden md:block">
                        <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open the live ${project.client} website`}
                            className="group block w-[150%] overflow-hidden rounded-[14px] border border-white/12 bg-[#0d0f16] shadow-[0_50px_120px_-30px_rgba(0,0,0,.95),0_0_90px_-30px_rgba(255,106,26,.4)] lg:w-[68rem]"
                        >
                            <div className="flex h-[42px] items-center gap-3.5 border-b border-white/[0.07] bg-[#12141c] px-4">
                                <div className="flex gap-1.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-[#2a2d38]" />)}</div>
                                <div className="flex h-[26px] w-full max-w-[26rem] items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-[#0a0b10] font-data text-[0.78rem] text-bone/70 ml-[10%]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" aria-hidden="true" /> {hostOf(project.liveUrl)}
                                </div>
                            </div>
                            <div className="relative aspect-[16/10] overflow-hidden bg-[#fff]">
                                <img
                                    key={project.slug}
                                    src={project.preview.desktop.src}
                                    alt={project.preview.desktop.alt}
                                    onLoad={onShotLoad(project.slug)}
                                    loading="lazy"
                                    decoding="async"
                                    className="proof-shot block w-full animate-rise"
                                    style={{ '--shot-travel': travel[project.slug] || '-60%' }}
                                />
                                <span className="absolute bottom-4 left-4 rounded-full bg-ink/80 px-3 py-1.5 font-data text-[0.66rem] uppercase tracking-[0.12em] text-bone/80 opacity-100 backdrop-blur transition group-hover:opacity-0">
                                    Hover to scroll · click to open
                                </span>
                            </div>
                        </a>
                    </div>

                    {/* phone: the real mobile site in a phone frame */}
                    <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open the live ${project.client} website`}
                        className="mx-auto block w-[min(80vw,300px)] rounded-[2.4rem] border border-white/15 bg-[#0B0D14] p-[9px] shadow-[0_50px_120px_-30px_rgba(0,0,0,.95),0_0_80px_-30px_rgba(255,106,26,.5)] md:hidden"
                    >
                        <div className="relative aspect-[9/18.5] overflow-hidden rounded-[1.9rem] bg-[#fff]">
                            <img key={project.slug} src={project.preview.mobile.src} alt={project.preview.mobile.alt} loading="lazy" decoding="async" className="block w-full animate-rise" />
                        </div>
                    </a>
                </div>
            </div>
        </section>
    );
}
