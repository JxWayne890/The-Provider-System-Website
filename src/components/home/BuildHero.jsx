import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Loader2, MapPin, Monitor, Smartphone, Sparkles, Star, X } from 'lucide-react';
import SiteMockup from './SiteMockup';
import { buildBrief, exampleStream, parseBusiness, randomExample } from '../../lib/buildBrief';
import { getLeadAttribution, trackEvent } from '../../lib/analytics';
import { cn } from '../../lib/cn';

const STYLES = [
    { key: 'bold', label: 'Bold' },
    { key: 'clean', label: 'Clean' },
    { key: 'classic', label: 'Classic' },
];

// Endless, randomized "typing" demo: blink ~2x, type, hold, delete, repeat.
// Writes straight to the DOM so the rest of the hero never re-renders while it types.
function TypewriterText({ active }) {
    const textRef = useRef(null);
    const caretRef = useRef(null);
    useEffect(() => {
        if (!active) return undefined;
        const textEl = textRef.current;
        const caretEl = caretRef.current;
        const show = (text, typing) => {
            if (textEl) textEl.textContent = text;
            if (caretEl) caretEl.classList.toggle('animate-caret', !typing);
        };
        const next = exampleStream();
        let word = next();
        let pos = 0;
        let timer;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const rotate = () => { show(next(), false); timer = setTimeout(rotate, 3500); };
            rotate();
            return () => clearTimeout(timer);
        }
        const type = () => {
            pos += 1;
            show(word.slice(0, pos), true);
            if (pos < word.length) timer = setTimeout(type, 45 + Math.random() * 55);
            else { show(word, false); timer = setTimeout(erase, 2300); }
        };
        const erase = () => {
            pos -= 1;
            show(word.slice(0, pos), pos > 0);
            if (pos > 0) timer = setTimeout(erase, 22);
            else { word = next(); timer = setTimeout(type, 1100); }
        };
        show('', false);
        timer = setTimeout(type, 1700); // caret blinks a couple of times first
        return () => clearTimeout(timer);
    }, [active]);
    return (
        <>
            <span ref={textRef} />
            <span ref={caretRef} className="ml-0.5 inline-block h-6 w-[2px] animate-caret bg-sun" />
        </>
    );
}

const domainOf = (name) => `${(name || 'yourbusiness').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '').slice(0, 26) || 'yourbusiness'}.com`;

export default function BuildHero() {
    const [input, setInput] = useState('');
    const [focused, setFocused] = useState(false);
    const [submitted, setSubmitted] = useState('');
    const [buildKey, setBuildKey] = useState(0);
    const [building, setBuilding] = useState(false);
    const [step, setStep] = useState(-1);
    const [style, setStyle] = useState('bold');
    const [device, setDevice] = useState('desktop');
    const [lookup, setLookup] = useState({ status: 'idle', results: [] });
    const [place, setPlace] = useState(null);
    const [toast, setToast] = useState('');
    const sectionRef = useRef(null);
    const inputRef = useRef(null);
    const timers = useRef([]);

    const [chips] = useState(() => { const set = new Set(); while (set.size < 3) set.add(randomExample()); return [...set]; });

    const liveText = useDeferredValue(submitted || input);
    const brief = useMemo(() => buildBrief(liveText, place), [liveText, place]);
    const parsed = parseBusiness(liveText);
    const hasBuilt = buildKey > 0;
    const empty = !liveText.trim();

    const steps = useMemo(() => [
        `Reading “${parsed.name || brief.name}”`,
        `Trade detected: ${brief.trade.label}${brief.city ? ` · ${brief.city}` : ''}`,
        'Choosing colors and type',
        'Writing your headline',
        'Adding a tap-to-call button',
        'Structuring it for Google',
        'Live',
    ], [parsed.name, brief.name, brief.trade.label, brief.city]);

    const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

    const runBuild = useCallback(() => {
        clearTimers();
        setBuilding(true);
        setBuildKey((k) => k + 1);
        setStep(0);
        for (let i = 1; i <= 6; i += 1) timers.current.push(setTimeout(() => setStep(i), i * 420));
        timers.current.push(setTimeout(() => setBuilding(false), 3200));
    }, []);

    useEffect(() => () => clearTimers(), []);

    // cursor spotlight
    useEffect(() => {
        const el = sectionRef.current;
        if (!el || window.matchMedia('(pointer: coarse)').matches) return undefined;
        const glow = el.querySelector('[data-glow]');
        let raf = 0;
        let x = 0;
        let y = 0;
        const move = (e) => {
            const r = el.getBoundingClientRect();
            x = e.clientX - r.left;
            y = e.clientY - r.top;
            if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (glow) glow.style.transform = `translate3d(${x - 450}px, ${y - 450}px, 0)`; });
        };
        el.addEventListener('pointermove', move, { passive: true });
        // pause the looping mockup animations while the hero is off screen
        const io = new IntersectionObserver(([entry]) => el.toggleAttribute('data-offscreen', !entry.isIntersecting));
        io.observe(el);
        return () => { el.removeEventListener('pointermove', move); io.disconnect(); cancelAnimationFrame(raf); };
    }, []);

    const findOnGoogle = async (q) => {
        setLookup({ status: 'loading', results: [] });
        try {
            const res = await fetch(`/api/lookup?q=${encodeURIComponent(q)}`);
            const data = await res.json().catch(() => ({}));
            if (data.disabled) return setLookup({ status: 'disabled', results: [] });
            if (!res.ok) return setLookup({ status: 'error', results: [] });
            setLookup({ status: 'done', results: data.results || [] });
        } catch {
            setLookup({ status: 'error', results: [] });
        }
    };

    const submit = (value = input) => {
        const v = value.trim();
        if (v.length < 2) { inputRef.current?.focus(); return; }
        setInput(v);
        setSubmitted(v);
        setPlace(null);
        setToast('');
        runBuild();
        findOnGoogle(v);
        trackEvent('live_build', { trade: buildBrief(v).trade.key });
    };

    const choosePlace = (p) => {
        setPlace(p);
        setLookup((l) => ({ ...l, status: 'chosen' }));
        runBuild();
        const bits = [];
        if (p.reviewCount) bits.push(`${p.reviewCount} Google reviews`);
        if (p.hours?.length) bits.push('your hours');
        if (p.photo) bits.push('a real photo');
        setToast(bits.length ? `Pulled in ${bits.join(', ')}.` : 'Pulled in your Google listing.');
        trackEvent('live_build_google_match', {});
    };

    const showDesktop = device === 'desktop';

    return (
        <section
            ref={sectionRef}
            className="relative isolate overflow-hidden bg-ink pb-20 pt-28 md:pt-32 lg:min-h-[100svh] lg:pb-24"
            aria-labelledby="hero-title"
        >
            {/* atmosphere */}
            <div className="blueprint-field absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_60%_35%,black_10%,transparent_70%)]" aria-hidden="true" />
            <div data-glow className="pointer-events-none absolute left-0 top-0 -z-10 h-[900px] w-[900px] rounded-full will-change-transform [background:radial-gradient(circle,rgba(255,159,28,0.10),transparent_60%)]" style={{ transform: 'translate3d(30vw, -200px, 0)' }} aria-hidden="true" />
            <div className="absolute -left-60 -top-10 -z-10 h-[60rem] w-[60rem] [background:radial-gradient(circle,rgba(255,106,26,0.20),transparent_62%)]" aria-hidden="true" />
            <div className="absolute -bottom-40 -right-60 -z-10 h-[56rem] w-[56rem] [background:radial-gradient(circle,rgba(47,107,255,0.14),transparent_62%)]" aria-hidden="true" />

            <div className="wide-shell grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-16">
                {/* left: the prompt */}
                <div className="relative">
                    <p className="eyebrow animate-rise">Website design for service businesses</p>
                    <h1 id="hero-title" className="mt-6 font-heading text-[2.9rem] font-semibold leading-[0.92] tracking-[-0.06em] text-bone sm:text-6xl lg:text-[4.1rem] xl:text-[5rem] 2xl:text-[5.6rem]">
                        <span className="block animate-rise [animation-delay:.08s]">Type your business.</span>
                        <span className="serif ember-text block animate-rise pr-2 [animation-delay:.26s]">Watch it become a website.</span>
                    </h1>
                    <p className="mt-7 max-w-xl animate-rise text-lg leading-8 text-fog [animation-delay:.36s]">
                        No templates to scroll through. Your name, your trade, your town, built live in about three seconds.
                        Any business, anywhere. If you like it, we’ll build the real one free.
                    </p>

                    <form
                        className="mt-9 animate-rise [animation-delay:.46s]"
                        onSubmit={(e) => { e.preventDefault(); submit(); }}
                    >
                        <label htmlFor="biz" className="sr-only">Your business name and city</label>
                        <div className={cn(
                            'group/field relative flex items-center gap-2 rounded-full border bg-[#0d0f16] p-2 pl-6 transition duration-300',
                            focused ? 'border-sun/60 shadow-glow' : 'border-white/12'
                        )}>
                            <Sparkles className="h-5 w-5 flex-none text-sun" aria-hidden="true" />
                            <div className="relative min-w-0 flex-1">
                                <input
                                    ref={inputRef}
                                    id="biz"
                                    value={input}
                                    onChange={(e) => { setInput(e.target.value); if (submitted) setSubmitted(''); }}
                                    onFocus={() => setFocused(true)}
                                    onBlur={() => setFocused(false)}
                                    autoComplete="organization"
                                    maxLength={80}
                                    className="w-full bg-transparent py-3 text-lg font-medium text-bone outline-none placeholder:text-transparent sm:text-xl"
                                    placeholder="Business name, city"
                                />
                                {!input && (
                                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-lg text-fog/70 sm:text-xl" aria-hidden="true">
                                        {focused ? (
                                            <>Business name, city<span className="ml-0.5 inline-block h-6 w-[2px] animate-caret bg-sun" /></>
                                        ) : (
                                            <TypewriterText active={!submitted} />
                                        )}
                                    </span>
                                )}
                            </div>
                            <button type="submit" className="button-primary flex-none !px-5 sm:!px-7">
                                <span className="hidden sm:inline">Build it</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                <span className="sr-only sm:hidden">Build my website</span>
                            </button>
                        </div>
                    </form>

                    {!submitted && (
                        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-fog">
                            <span className="font-data uppercase tracking-[0.18em]">Try</span>
                            {chips.map((ex) => (
                                <button
                                    key={ex}
                                    type="button"
                                    onClick={() => submit(ex)}
                                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 transition hover:border-sun/50 hover:text-bone"
                                >
                                    {ex}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* build log */}
                    {hasBuilt && (
                        <ol className="mt-6 grid gap-1.5 font-data text-[0.78rem]" aria-live="polite">
                            {steps.map((s, i) => (
                                <li
                                    key={s}
                                    className={cn(
                                        'flex items-center gap-2.5 transition-all duration-500',
                                        i <= step ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
                                        i === 6 ? 'text-sun' : 'text-fog'
                                    )}
                                >
                                    {i < step || (i === 6 && step === 6) ? (
                                        <Check className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
                                    ) : (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    )}
                                    {s}
                                </li>
                            ))}
                        </ol>
                    )}

                    {/* Google: is this you? */}
                    <GoogleMatch lookup={lookup} onChoose={choosePlace} onDismiss={() => setLookup((l) => ({ ...l, status: 'dismissed' }))} />

                    {toast && (
                        <p className="mt-4 inline-flex animate-rise items-center gap-2 rounded-full border border-sun/30 bg-sun/10 px-4 py-2 text-sm text-flare">
                            <Check className="h-4 w-4" aria-hidden="true" /> {toast}
                        </p>
                    )}
                </div>

                {/* right: the stage */}
                <div className="relative">
                    {hasBuilt && (
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Website style">
                                {STYLES.map((s) => (
                                    <button
                                        key={s.key}
                                        type="button"
                                        aria-pressed={style === s.key}
                                        onClick={() => setStyle(s.key)}
                                        className={cn('rounded-full px-4 py-1.5 text-sm font-medium transition', style === s.key ? 'bg-bone text-ink' : 'text-fog hover:text-bone')}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                            <div className="hidden rounded-full border border-white/10 bg-white/[0.03] p-1 lg:flex" role="group" aria-label="Device">
                                {[['desktop', Monitor], ['phone', Smartphone]].map((pair) => {
                                    const [k, DeviceIcon] = pair;
                                    return (
                                    <button
                                        key={k}
                                        type="button"
                                        aria-pressed={device === k}
                                        aria-label={k === 'desktop' ? 'Desktop view' : 'Phone view'}
                                        onClick={() => setDevice(k)}
                                        className={cn('rounded-full px-3 py-1.5 transition', device === k ? 'bg-bone text-ink' : 'text-fog hover:text-bone')}
                                    >
                                        <DeviceIcon className="h-4 w-4" />
                                    </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="relative [perspective:2000px]">
                        {/* desktop frame (lg+) */}
                        <div
                            className={cn(
                                'group relative hidden rounded-[1.4rem] border border-white/10 bg-[#0B0D14] p-2 shadow-[0_60px_160px_-40px_rgba(0,0,0,.9),0_0_0_1px_rgba(255,255,255,.03)] transition-all duration-700 lg:block',
                                !showDesktop && 'pointer-events-none scale-95 opacity-0',
                                showDesktop && 'lg:[transform:rotateY(-4deg)_rotateX(1deg)] hover:[transform:none]'
                            )}
                            aria-hidden={!showDesktop}
                        >
                            <div className="flex items-center gap-2 px-3 pb-2 pt-1">
                                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                                <span className="mx-auto flex items-center gap-1.5 rounded-md bg-white/[0.05] px-3 py-1 font-data text-[0.7rem] text-fog">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" /> {domainOf(empty ? '' : brief.name)}
                                </span>
                            </div>
                            <div className="overflow-hidden rounded-[0.9rem]">
                                <SiteMockup brief={brief} style={style} variant="desktop" buildKey={buildKey} building={building} empty={empty} />
                            </div>
                            {building && <div className="pointer-events-none absolute inset-x-2 top-10 h-24 animate-[scan_1.6s_linear_infinite] bg-gradient-to-b from-transparent via-sun/15 to-transparent" />}
                        </div>

                        {/* phone frame: overlaps the laptop on desktop, centered on mobile */}
                        <div
                            className={cn(
                                'group relative mx-auto w-[min(78vw,290px)] rounded-[2.6rem] border border-white/15 bg-[#0B0D14] p-[9px] shadow-[0_50px_120px_-30px_rgba(0,0,0,.95)] transition-all duration-700',
                                showDesktop ? 'lg:absolute lg:-bottom-16 lg:-right-6 lg:w-[25%] lg:[transform:rotateY(-14deg)_rotateZ(2deg)]' : 'lg:w-[330px]'
                            )}
                        >
                            <span className="absolute left-1/2 top-[15px] z-10 h-[16px] w-[28%] -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
                            <div className="overflow-hidden rounded-[2rem]">
                                <SiteMockup brief={brief} style={style} variant="phone" buildKey={buildKey} building={building} empty={empty} />
                            </div>
                        </div>
                    </div>

                    {empty && (
                        <p className="mt-8 text-center font-data text-[0.7rem] uppercase tracking-[0.22em] text-fog/70 lg:mt-14">
                            ↑ Your website appears here
                        </p>
                    )}
                </div>
            </div>

            {hasBuilt && !building && <ClaimBar brief={brief} style={style} raw={submitted} place={place} />}
        </section>
    );
}

function GoogleMatch({ lookup, onChoose, onDismiss }) {
    if (lookup.status === 'loading') {
        return (
            <p className="mt-5 inline-flex items-center gap-2 text-sm text-fog">
                <Loader2 className="h-4 w-4 animate-spin text-sun" aria-hidden="true" /> Looking you up on Google…
            </p>
        );
    }
    if (lookup.status !== 'done' || !lookup.results.length) return null;
    return (
        <div className="mt-6 animate-rise rounded-3xl border border-white/10 bg-[#0d0f16] p-4" aria-live="polite">
            <div className="flex items-center justify-between px-1">
                <p className="font-heading text-lg font-semibold text-bone">Is this you?</p>
                <button type="button" onClick={onDismiss} className="rounded-full p-1.5 text-fog transition hover:bg-white/10 hover:text-bone" aria-label="None of these are me">
                    <X className="h-4 w-4" />
                </button>
            </div>
            <ul className="mt-3 grid gap-2">
                {lookup.results.map((p) => (
                    <li key={p.id}>
                        <button
                            type="button"
                            onClick={() => onChoose(p)}
                            className="group flex w-full items-center gap-3 rounded-2xl border border-transparent p-2.5 text-left transition hover:border-sun/40 hover:bg-white/[0.04]"
                        >
                            <span className="h-14 w-14 flex-none overflow-hidden rounded-xl bg-white/5">
                                {p.photo ? <img src={p.photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" loading="lazy" /> : <MapPin className="m-4 h-6 w-6 text-fog" />}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold text-bone">{p.name}</span>
                                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-fog">
                                    {p.rating && (
                                        <>
                                            <Star className="h-3.5 w-3.5 fill-sun text-sun" aria-hidden="true" />
                                            <span className="text-bone">{p.rating.toFixed(1)}</span>
                                            <span>({p.reviewCount})</span>
                                            <span aria-hidden="true">·</span>
                                        </>
                                    )}
                                    <span className="truncate">{p.address}</span>
                                </span>
                            </span>
                            <span className="hidden rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink opacity-0 transition group-hover:opacity-100 sm:inline">That’s me</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ClaimBar({ brief, style, raw, place }) {
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState('');

    const send = async (e) => {
        e.preventDefault();
        setStatus('sending');
        setError('');
        const message = [
            'Free website preview request from the homepage live builder.',
            `Business: ${brief.name}`,
            `City: ${brief.city || 'not given'}`,
            `Trade: ${brief.trade.label}`,
            `Style picked: ${style}`,
            `Typed: ${raw}`,
            place ? `Google match: ${place.name} · ${place.address} · ${place.rating ?? '-'}★ (${place.reviewCount ?? 0}) · ${place.website || 'no website listed'}` : 'Google match: none chosen',
            phone ? `Phone: ${phone}` : '',
        ].filter(Boolean).join('\n');
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: brief.name,
                    email,
                    phone,
                    inquiryType: 'Free website preview',
                    message,
                    source: 'Homepage live builder',
                    page: '/',
                    ...getLeadAttribution(),
                    submittedAt: new Date().toISOString(),
                    submissionId: `live-${Date.now()}`,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'That did not send.');
            setStatus('sent');
            trackEvent('generate_lead', { form_name: 'live_builder' });
        } catch (err) {
            setStatus('idle');
            setError(err.message || 'That did not send. Email theprovidersystem@gmail.com instead.');
        }
    };

    return (
        <div className="wide-shell mt-16 lg:mt-20">
            <div className="relative animate-rise overflow-hidden rounded-[2rem] border border-sun/25 bg-gradient-to-br from-sun/[0.12] via-white/[0.03] to-transparent p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:p-10">
                <div className="absolute -right-40 -top-40 h-[28rem] w-[28rem] [background:radial-gradient(circle,rgba(255,159,28,0.18),transparent_65%)]" aria-hidden="true" />
                <div className="relative max-w-xl">
                    <p className="font-heading text-3xl font-semibold tracking-[-0.04em] text-bone sm:text-4xl">
                        Like it? <span className="serif ember-text">The real one is free.</span>
                    </p>
                    <p className="mt-3 text-fog">
                        We’ll design a full custom homepage for {brief.name === 'Your Business' ? 'your business' : brief.name}, built by hand, and send you a private link within two business days. No cost. No obligation.
                    </p>
                </div>
                {status === 'sent' ? (
                    <p className="relative mt-6 flex items-center gap-3 text-lg font-semibold text-bone lg:mt-0" role="status">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-sun text-ink"><Check className="h-5 w-5" /></span>
                        Got it. Watch your inbox.
                    </p>
                ) : (
                    <form onSubmit={send} className="relative mt-6 grid w-full gap-3 sm:grid-cols-[1fr_1fr_auto] lg:mt-0 lg:max-w-2xl">
                        <label className="sr-only" htmlFor="claim-email">Email</label>
                        <input id="claim-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="field" autoComplete="email" />
                        <label className="sr-only" htmlFor="claim-phone">Phone (optional)</label>
                        <input id="claim-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="field" autoComplete="tel" />
                        <button type="submit" disabled={status === 'sending'} className="button-primary whitespace-nowrap">
                            {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Build my real site'}
                        </button>
                        {error && <p className="text-sm text-[#FF8A8A] sm:col-span-3" role="alert">{error}</p>}
                    </form>
                )}
            </div>
        </div>
    );
}
