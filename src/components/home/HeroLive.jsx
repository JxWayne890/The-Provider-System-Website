import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import SiteMockup, { Wire } from './SiteMockup';
import { buildBrief, exampleStream } from '../../lib/buildBrief';
import { getLeadAttribution, trackEvent } from '../../lib/analytics';
import { projects } from '../../data/projects';
import { cn } from '../../lib/cn';

const BUILD_MS = 2600;

// Self-typing placeholder. Writes straight to the DOM so the hero doesn't re-render per letter,
// and reports each finished example so the mockup can build it.
function TypewriterText({ active, onWord }) {
    const textRef = useRef(null);
    const caretRef = useRef(null);
    const onWordRef = useRef(onWord);
    useEffect(() => { onWordRef.current = onWord; }, [onWord]);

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
            const rotate = () => { show(word, false); onWordRef.current?.(word); word = next(); timer = setTimeout(rotate, 5000); };
            rotate();
            return () => clearTimeout(timer);
        }
        const type = () => {
            pos += 1;
            show(word.slice(0, pos), true);
            if (pos < word.length) timer = setTimeout(type, 42 + Math.random() * 50);
            else { show(word, false); onWordRef.current?.(word); timer = setTimeout(erase, 4200); }
        };
        const erase = () => {
            pos -= 1;
            show(word.slice(0, pos), pos > 0);
            if (pos > 0) timer = setTimeout(erase, 20);
            else { word = next(); timer = setTimeout(type, 700); }
        };
        show('', false);
        timer = setTimeout(type, 1200);
        return () => clearTimeout(timer);
    }, [active]);

    return (
        <>
            <span ref={textRef} />
            <span ref={caretRef} className="ml-[3px] inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-caret bg-sun shadow-[0_0_10px_rgba(255,159,28,.9)]" />
        </>
    );
}

const domainOf = (name) => `${(name || 'yourbusiness').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '').slice(0, 26) || 'yourbusiness'}.com`;

// "https://www.smith-roofing.com/about" -> "Smith Roofing"
function nameFromUrl(raw) {
    const host = String(raw || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
    const root = host.split('.')[0] || '';
    return root.replace(/[-_]+/g, ' ').trim();
}

export default function HeroLive() {
    const [mode, setMode] = useState('name'); // 'name' | 'url'
    const [input, setInput] = useState('');
    const [focused, setFocused] = useState(false);
    const [demo, setDemo] = useState('');
    const [submitted, setSubmitted] = useState('');
    const [buildKey, setBuildKey] = useState(0);
    const [building, setBuilding] = useState(false);
    const [progress, setProgress] = useState(0);
    const sectionRef = useRef(null);
    const inputRef = useRef(null);
    const timers = useRef([]);

    const typed = submitted || input;
    const userText = mode === 'url' ? nameFromUrl(typed) : typed;
    const usingDemo = !userText.trim();
    const liveText = useDeferredValue(usingDemo ? demo : userText);
    const brief = useMemo(() => buildBrief(liveText), [liveText]);
    const empty = !liveText.trim();
    const tradeFound = !empty && brief.trade.key !== 'service';

    const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
    useEffect(() => () => clearTimers(), []);

    const runBuild = useCallback(() => {
        clearTimers();
        setBuilding(true);
        setBuildKey((k) => k + 1);
        setProgress(0);
        const steps = 12;
        for (let i = 1; i <= steps; i += 1) {
            timers.current.push(setTimeout(() => setProgress(Math.round((i / steps) * 100)), (BUILD_MS / steps) * i));
        }
        timers.current.push(setTimeout(() => setBuilding(false), BUILD_MS + 150));
    }, []);

    const onDemoWord = useCallback((word) => { setDemo(word); runBuild(); }, [runBuild]);

    // pause looping animations while the hero is off screen
    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return undefined;
        const io = new IntersectionObserver(([entry]) => el.toggleAttribute('data-offscreen', !entry.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, []);

    const submit = (e) => {
        e?.preventDefault();
        const v = input.trim();
        if (v.length < 2) { inputRef.current?.focus(); return; }
        setSubmitted(v);
        runBuild();
        trackEvent(mode === 'url' ? 'live_rebuild' : 'live_build', { trade: buildBrief(mode === 'url' ? nameFromUrl(v) : v).trade.key });
    };

    const switchMode = (next) => {
        setMode(next);
        setInput('');
        setSubmitted('');
        setTimeout(() => inputRef.current?.focus(), 0);
    };

    const showPlaceholder = !input && !focused && !submitted && mode === 'name';
    const label = mode === 'url' ? 'Your current website' : 'Your business name & city';
    const placeholder = mode === 'url' ? 'yourbusiness.com' : 'Business name, city';
    const done = Boolean(submitted) && !building;

    return (
        <section
            ref={sectionRef}
            id="top"
            className="relative isolate overflow-hidden bg-ink pb-16 pt-32 sm:pt-36 lg:min-h-[100svh] lg:pb-24 lg:pt-44"
            aria-labelledby="hero-title"
        >
            {/* atmosphere: blueprint grid, one big grainy orange light, film grain */}
            <div className="blueprint-field absolute inset-0 -z-20 [mask-image:radial-gradient(80%_90%_at_70%_40%,black_20%,transparent_75%)]" aria-hidden="true" />
            <div className="absolute -z-10 h-[34rem] w-[52rem] rounded-full opacity-50 blur-[70px] [background:radial-gradient(closest-side,rgba(255,138,40,.95),rgba(255,106,26,.55)_45%,transparent)] left-[10%] top-[40rem] sm:top-[34rem] lg:left-[55%] lg:top-[12rem]" aria-hidden="true" />
            <div className="hero-grain pointer-events-none absolute inset-0 z-[3]" aria-hidden="true" />

            <div className="wide-shell relative">
                {/* left: promise + the one input */}
                <div className="relative z-[2] max-w-[38rem] lg:max-w-[37.5rem]">
                    <p className="hidden animate-rise items-center gap-2.5 font-data text-xs uppercase tracking-[0.14em] text-flare sm:inline-flex">
                        <span className="h-[7px] w-[7px] rounded-full bg-sun shadow-[0_0_12px_2px_rgba(255,159,28,.8)]" aria-hidden="true" />
                        Websites for service businesses
                    </p>
                    <h1
                        id="hero-title"
                        className="font-heading text-[2.3rem] font-semibold leading-[0.98] tracking-[-0.045em] text-white min-[400px]:text-[2.55rem] sm:mt-6 sm:text-6xl lg:text-[4.4rem]"
                    >
                        <span className="block animate-rise whitespace-nowrap [animation-delay:.06s]">Type your business.</span>
                        <span className="block animate-rise whitespace-nowrap [animation-delay:.18s]">Watch it go live.</span>
                    </h1>
                    <p className="mt-4 max-w-[33rem] animate-rise text-[0.97rem] leading-relaxed text-bone/70 [animation-delay:.28s] sm:mt-6 sm:text-lg">
                        Your new website builds itself on this page <b className="font-medium text-white">in about 10 seconds</b>.
                        Any trade, any city. If you like it, we’ll build the real one free.
                    </p>

                    {/* the glowing input card */}
                    <form onSubmit={submit} className="relative mt-6 animate-rise [animation-delay:.38s] sm:mt-10">
                        <div className="pointer-events-none absolute -inset-x-3 -inset-y-6 -z-10 rounded-[2.5rem] blur-[14px] [background:radial-gradient(60%_70%_at_50%_55%,rgba(255,106,26,.35),transparent_70%)] sm:-inset-x-9" aria-hidden="true" />
                        <div className={cn(
                            'rounded-[1.25rem] p-[1.5px] transition-shadow duration-500 [background:linear-gradient(120deg,rgba(255,196,107,.95),rgba(255,106,26,.55)_35%,rgba(255,255,255,.10)_60%,rgba(255,159,28,.8))]',
                            focused ? 'shadow-[0_0_60px_-4px_rgba(255,106,26,.95),0_30px_80px_-20px_rgba(0,0,0,.9)]' : 'shadow-[0_0_40px_-6px_rgba(255,106,26,.75),0_30px_80px_-20px_rgba(0,0,0,.9)]'
                        )}>
                            <div className="rounded-[calc(1.25rem-1.5px)] bg-gradient-to-b from-[#100d0e] to-[#09090c] px-4 pb-3.5 pt-4 sm:px-6 sm:pb-[1.1rem] sm:pt-5">
                                <label htmlFor="biz" className="block font-data text-[0.66rem] uppercase tracking-[0.12em] text-fog sm:text-[0.72rem]">{label}</label>
                                <div className="mt-2 flex flex-col gap-3 sm:mt-2.5 sm:flex-row sm:items-center sm:gap-4">
                                    <div className="relative min-w-0 flex-1">
                                        <input
                                            ref={inputRef}
                                            id="biz"
                                            value={input}
                                            onChange={(e) => { setInput(e.target.value); if (submitted) setSubmitted(''); }}
                                            onFocus={() => setFocused(true)}
                                            onBlur={() => setFocused(false)}
                                            autoComplete={mode === 'url' ? 'url' : 'organization'}
                                            inputMode={mode === 'url' ? 'url' : 'text'}
                                            maxLength={mode === 'url' ? 120 : 80}
                                            placeholder={showPlaceholder ? '' : placeholder}
                                            className="w-full bg-transparent py-1 text-[1.15rem] font-medium tracking-[-0.02em] text-white outline-none placeholder:text-fog/50 sm:text-[1.45rem]"
                                        />
                                        {showPlaceholder && (
                                            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center overflow-hidden whitespace-nowrap text-[1.15rem] font-medium tracking-[-0.02em] text-white/90 sm:text-[1.45rem]" aria-hidden="true">
                                                <TypewriterText active={showPlaceholder} onWord={onDemoWord} />
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="submit"
                                        className="inline-flex flex-none items-center justify-center gap-2 rounded-full bg-[#fff] px-5 py-3.5 text-[0.95rem] font-semibold text-[#08080B] transition hover:-translate-y-px hover:shadow-[0_10px_30px_-8px_rgba(255,255,255,.45)] sm:py-3"
                                    >
                                        {mode === 'url' ? 'Rebuild it' : 'Build my site'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>

                                <div className="mt-3.5 flex min-h-[2.1rem] flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-3 sm:mt-4 sm:gap-2 sm:pt-4" aria-live="polite">
                                    {empty ? (
                                        <span className="text-[0.8rem] text-fog">We’ll spot your trade and city as you type.</span>
                                    ) : (
                                        <>
                                            {tradeFound && <Chip><Check className="h-3 w-3 text-sun" aria-hidden="true" />Trade: {brief.trade.label}</Chip>}
                                            {brief.city && <Chip><Check className="h-3 w-3 text-sun" aria-hidden="true" />City: {brief.city}</Chip>}
                                            {building ? (
                                                <Chip live><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sun shadow-[0_0_8px_#FF9F1C]" aria-hidden="true" />Building your homepage</Chip>
                                            ) : (
                                                <Chip live><span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" aria-hidden="true" />{usingDemo ? 'Example preview' : 'Live preview'}</Chip>
                                            )}
                                        </>
                                    )}
                                </div>

                                {done && <ClaimRow brief={brief} raw={submitted} mode={mode} />}
                            </div>
                        </div>
                    </form>

                    <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8rem] text-bone/55 sm:mt-6 sm:text-[0.82rem]">
                        {['No card', 'No signup', 'You own the site and the code'].map((t) => (
                            <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-sun" aria-hidden="true" />{t}</span>
                        ))}
                    </div>
                    <p className="mt-3 text-[0.84rem] text-bone/60">
                        {mode === 'name' ? (
                            <>Already have a site? <button type="button" onClick={() => switchMode('url')} className="text-white underline decoration-sun/70 underline-offset-4 hover:decoration-sun">Paste the link</button> and see it rebuilt.</>
                        ) : (
                            <>No site yet? <button type="button" onClick={() => switchMode('name')} className="text-white underline decoration-sun/70 underline-offset-4 hover:decoration-sun">Type your business name</button> instead.</>
                        )}
                    </p>
                </div>

                {/* right: the live mockup, bleeding off the edge */}
                <div className="relative z-[1] mt-12 w-[150%] sm:mt-14 sm:w-[125%] lg:absolute lg:left-[calc(50%+1rem)] lg:top-[-1.5rem] lg:mt-0 lg:w-[64rem] xl:left-[calc(50%+2.5rem)]">
                    <BrowserFrame domain={domainOf(empty ? '' : brief.name)} building={building} progress={progress} empty={empty}>
                        <div className="relative">
                            <SiteMockup brief={brief} style="clean" variant="desktop" buildKey={buildKey} building={building} empty={empty} />
                            {building && (
                                <div key={buildKey} className="pointer-events-none absolute inset-0" aria-hidden="true">
                                    <div className="build-overlay absolute inset-0 overflow-hidden bg-[#0C1A2E]">
                                        <div className="absolute inset-0 [background-image:linear-gradient(rgba(120,170,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(120,170,255,.12)_1px,transparent_1px)] [background-size:16px_16px]" />
                                        <Wire />
                                    </div>
                                    <div className="build-scanline absolute inset-x-0 h-[2px] bg-[linear-gradient(90deg,transparent,#FF9F1C_15%,#fff_50%,#FF9F1C_85%,transparent)] shadow-[0_0_18px_4px_rgba(255,140,30,.7),0_0_60px_10px_rgba(255,106,26,.35)]" />
                                </div>
                            )}
                        </div>
                    </BrowserFrame>
                </div>
            </div>

            <div className="wide-shell relative z-[2] mt-10 hidden justify-between font-data text-[0.7rem] uppercase tracking-[0.12em] text-bone/40 lg:absolute lg:inset-x-0 lg:bottom-7 lg:mt-0 lg:flex">
                <span>{projects.length} live client sites · plumbing, electrical, cleaning, outdoors</span>
                <a href="#work" className="transition hover:text-bone">Scroll ↓</a>
            </div>
        </section>
    );
}

function Chip({ children, live = false }) {
    return (
        <span className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.74rem] sm:text-[0.8rem]',
            live ? 'border-sun/35 bg-ember/10 text-flare' : 'border-white/[0.09] bg-white/[0.05] text-bone/80'
        )}>
            {children}
        </span>
    );
}

function BrowserFrame({ domain, building, progress, empty, children }) {
    return (
        <div className="overflow-hidden rounded-[14px] border border-white/12 bg-[#0d0f16] shadow-[0_0_0_1px_rgba(0,0,0,.6),0_50px_120px_-30px_rgba(0,0,0,.95),0_0_90px_-20px_rgba(255,106,26,.45)]">
            <div className="flex h-9 items-center gap-3 border-b border-white/[0.07] bg-[#12141c] px-3.5 sm:h-[42px] sm:gap-3.5 sm:px-4">
                <div className="flex gap-1.5" aria-hidden="true">
                    {[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-[#2a2d38]" />)}
                </div>
                <div className="flex w-[7.5rem] flex-none items-center gap-1.5 font-data text-[0.62rem] uppercase tracking-[0.08em] text-flare sm:w-[8.5rem] sm:text-[0.66rem]">
                    {empty ? (
                        <span className="text-fog">Waiting</span>
                    ) : building ? (
                        <><Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />Building · {progress}%</>
                    ) : (
                        <><span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" aria-hidden="true" />Live</>
                    )}
                </div>
                <div className="flex h-6 min-w-0 max-w-[24rem] flex-1 items-center justify-center gap-2 truncate rounded-lg border border-white/[0.06] bg-[#0a0b10] px-3 font-data text-[0.7rem] text-bone/60 sm:h-[26px] sm:text-[0.78rem]">
                    <span className="truncate"><b className="font-medium text-white">{domain.replace(/\.com$/, '')}</b>.com</span>
                </div>
            </div>
            {children}
        </div>
    );
}

function ClaimRow({ brief, raw, mode }) {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState('');
    const who = brief.name === 'Your Business' ? 'your business' : brief.name;

    const send = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setStatus('sending');
        setError('');
        const message = [
            mode === 'url' ? 'Redesign request from the homepage live builder.' : 'Free website preview request from the homepage live builder.',
            mode === 'url' ? `Current site: ${raw}` : `Typed: ${raw}`,
            `Business: ${brief.name}`,
            `City: ${brief.city || 'not given'}`,
            `Trade: ${brief.trade.label}`,
        ].join('\n');
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: brief.name,
                    email,
                    inquiryType: mode === 'url' ? 'Website redesign preview' : 'Free website preview',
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
            trackEvent('generate_lead', { form_name: mode === 'url' ? 'live_rebuild' : 'live_builder' });
        } catch (err) {
            setStatus('idle');
            setError(`${err.message || 'That did not send.'} Email theprovidersystem@gmail.com instead.`);
        }
    };

    if (status === 'sent') {
        return (
            <p className="mt-4 flex animate-rise items-center gap-3 rounded-2xl border border-sun/30 bg-sun/10 px-4 py-3 text-sm font-medium text-bone" role="status">
                <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-sun text-ink"><Check className="h-4 w-4" aria-hidden="true" /></span>
                Got it. Your private preview link is on its way, usually within two business days.
            </p>
        );
    }

    // A nested <form> isn't allowed, so this row submits through its own handler.
    return (
        <div className="mt-4 animate-rise rounded-2xl border border-sun/25 bg-gradient-to-br from-sun/[0.10] to-transparent p-4">
            <p className="font-heading text-[1.05rem] font-semibold tracking-[-0.02em] text-white">
                Like it? We’ll build the real one for {who}, free.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <label htmlFor="claim-email" className="sr-only">Email</label>
                <input
                    id="claim-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') send(e); }}
                    placeholder="you@yourbusiness.com"
                    autoComplete="email"
                    className="field !rounded-full !py-2.5"
                />
                <button
                    type="button"
                    onClick={send}
                    disabled={status === 'sending' || !/.+@.+\..+/.test(email)}
                    className="button-primary !min-h-11 whitespace-nowrap disabled:opacity-60"
                >
                    {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : 'Send me the preview'}
                </button>
            </div>
            {error && <p className="mt-2 text-sm text-[#FF8A8A]" role="alert">{error}</p>}
        </div>
    );
}
