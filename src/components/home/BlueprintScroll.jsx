import { seg, useScrollProgress } from '../fx';
import { cn } from '../../lib/cn';

const STEPS = [
    { n: '01', title: 'Blueprint', body: 'We map how your customers actually search: every service, every town, every question they ask before they call.' },
    { n: '02', title: 'Structure', body: 'Pages, headlines and buttons get laid out so the next step is obvious on a phone in under five seconds.' },
    { n: '03', title: 'Design', body: 'Then it gets dressed to look like the best company in town. Your photos, your colors, your voice.' },
    { n: '04', title: 'Launch', body: 'Fast, findable, and wired to your phone. Built to rank on Google and turn visits into calls.' },
];

// Wireframe blocks in a 1280×800 space: [x, y, w, h, label]
const BLOCKS = [
    [64, 28, 220, 36, 'LOGO'],
    [920, 26, 296, 42, 'CALL BUTTON'],
    [64, 150, 600, 70, 'H1 · 72PX'],
    [64, 232, 520, 70, ''],
    [64, 330, 540, 18, 'PROMISE'],
    [64, 358, 430, 18, ''],
    [64, 410, 250, 58, 'PRIMARY CTA'],
    [330, 410, 220, 58, ''],
    [720, 120, 496, 400, 'HERO PHOTO'],
    [64, 580, 270, 170, 'SERVICE'],
    [354, 580, 270, 170, 'SERVICE'],
    [644, 580, 270, 170, 'SERVICE'],
    [934, 580, 282, 170, 'REVIEWS'],
];

// Things this real site actually ships with (see src/data/projects.js)
const SCORES = [
    { k: 'A page per service & city', x: '-7%', y: '12%' },
    { k: 'Google structured data', r: '-5%', y: '5%' },
    { k: 'Tap-to-call everywhere', r: '-7%', y: '64%' },
    { k: 'Reviews front and center', x: '-9%', y: '72%' },
];

export default function BlueprintScroll() {
    const [ref, p] = useScrollProgress();
    const draw = seg(p, 0.02, 0.3);
    const fill = seg(p, 0.3, 0.5);
    const wipe = seg(p, 0.5, 0.78);
    const live = seg(p, 0.8, 0.92);
    const active = p < 0.3 ? 0 : p < 0.5 ? 1 : p < 0.8 ? 2 : 3;

    return (
        <section ref={ref} className="relative h-[340vh] bg-ink" aria-labelledby="blueprint-title">
            <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
                <div className="blueprint-field absolute inset-0 opacity-50" style={{ opacity: 0.6 - wipe * 0.4 }} aria-hidden="true" />
                <div className="wide-shell relative grid w-full items-center gap-10 lg:grid-cols-[0.62fr_1.38fr] lg:gap-16">
                    <div>
                        <p className="eyebrow">How a site gets built</p>
                        <h2 id="blueprint-title" className="section-title mt-5 text-bone">
                            From blank page to <span className="serif ember-text">ringing phone.</span>
                        </h2>
                        <ol className="mt-8 hidden gap-1 lg:grid">
                            {STEPS.map((s, i) => (
                                <li
                                    key={s.n}
                                    className={cn(
                                        'rounded-2xl border p-4 transition-all duration-500',
                                        i === active ? 'border-white/12 bg-white/[0.04]' : 'border-transparent opacity-35'
                                    )}
                                >
                                    <p className="flex items-baseline gap-3">
                                        <span className="font-data text-xs text-sun">{s.n}</span>
                                        <span className="font-heading text-xl font-semibold tracking-tight text-bone">{s.title}</span>
                                    </p>
                                    <p className={cn('overflow-hidden pl-8 text-sm leading-6 text-fog transition-all duration-500', i === active ? 'mt-2 max-h-28' : 'max-h-0')}>{s.body}</p>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-6 text-sm leading-6 text-fog lg:hidden">
                            <span className="font-data text-sun">{STEPS[active].n}</span>{' '}
                            <b className="text-bone">{STEPS[active].title}.</b> {STEPS[active].body}
                        </p>
                    </div>

                    <div className="relative">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#070A12] shadow-lift">
                            {/* wireframe */}
                            <svg viewBox="0 0 1280 800" className="absolute inset-0 h-full w-full" aria-hidden="true">
                                {BLOCKS.map(([x, y, w, h, label], i) => {
                                    const len = 2 * (w + h);
                                    const local = seg(draw, i / BLOCKS.length * 0.7, i / BLOCKS.length * 0.7 + 0.3);
                                    const cta = label.includes('CTA') || label.includes('CALL');
                                    return (
                                        <g key={i}>
                                            <rect
                                                x={x} y={y} width={w} height={h} rx={h > 60 ? 18 : 10}
                                                fill={cta ? `rgba(255,159,28,${0.85 * fill})` : `rgba(160,190,255,${0.1 * fill})`}
                                                stroke={cta ? '#FF9F1C' : 'rgba(150,185,255,.6)'}
                                                strokeWidth="2"
                                                strokeDasharray={len}
                                                strokeDashoffset={len * (1 - local)}
                                            />
                                            {label && (
                                                <text x={x + 12} y={y + (h > 40 ? 26 : h - 12)} fill={cta ? '#FFC46B' : 'rgba(150,185,255,.75)'} fontFamily="Geist Mono, monospace" fontSize="14" letterSpacing="2" opacity={local * (1 - fill * 0.6)}>
                                                    {label}
                                                </text>
                                            )}
                                        </g>
                                    );
                                })}
                                {/* dimension annotation */}
                                <g opacity={draw * (1 - fill)} stroke="rgba(150,185,255,.5)" fill="rgba(150,185,255,.75)" fontFamily="Geist Mono, monospace" fontSize="13">
                                    <line x1="64" y1="128" x2="664" y2="128" />
                                    <line x1="64" y1="122" x2="64" y2="134" />
                                    <line x1="664" y1="122" x2="664" y2="134" />
                                    <text x="330" y="118" stroke="none">600</text>
                                    <line x1="1240" y1="120" x2="1240" y2="520" />
                                    <text x="1186" y="330" stroke="none">400</text>
                                </g>
                            </svg>

                            {/* the real thing, wiped in */}
                            <img
                                src="/images/projects/posters/total-quality-plumbing.webp"
                                alt="Finished Total Quality Plumbing homepage built by The Provider System"
                                loading="lazy"
                                className="absolute inset-0 h-full w-full object-cover object-top"
                                style={{ clipPath: `inset(0 ${100 - wipe * 100}% 0 0)` }}
                            />
                            {wipe > 0 && wipe < 1 && (
                                <div className="absolute inset-y-0 w-[3px] bg-sun shadow-[0_0_30px_8px_rgba(255,159,28,.7)]" style={{ left: `${wipe * 100}%` }} aria-hidden="true" />
                            )}

                            {/* live badge */}
                            <div
                                className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 font-data text-[0.68rem] text-bone backdrop-blur"
                                style={{ opacity: live, transform: `translateY(${(1 - live) * -10}px)` }}
                            >
                                <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-[#3DDC84]" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3DDC84]" />
                                </span>
                                LIVE · totalqualityplumbingtx.com
                            </div>
                        </div>

                        {/* score bubbles */}
                        {SCORES.map((s, i) => {
                            const local = seg(live, i * 0.15, i * 0.15 + 0.5);
                            return (
                                <div
                                    key={s.k}
                                    className="absolute hidden items-center gap-3 whitespace-nowrap rounded-2xl border border-white/10 bg-[#0B0E16]/90 py-2.5 pl-2.5 pr-4 shadow-lift backdrop-blur md:flex"
                                    style={{ left: s.x, right: s.r, top: s.y, opacity: local, transform: `scale(${0.8 + local * 0.2}) translateY(${(1 - local) * 16}px)` }}
                                    aria-hidden="true"
                                >
                                    <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[#3DDC84]/15 text-[#3DDC84]">
                                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" strokeDasharray="24" strokeDashoffset={24 * (1 - local)} /></svg>
                                    </span>
                                    <span className="text-sm font-medium text-bone">{s.k}</span>
                                </div>
                            );
                        })}

                        {/* progress rail */}
                        <div className="mt-6 h-[2px] w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                            <div className="h-full bg-gradient-to-r from-[#7FA8FF] via-sun to-[#3DDC84]" style={{ width: `${p * 100}%` }} />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
