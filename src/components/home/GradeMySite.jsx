import { useState } from 'react';
import { ArrowRight, Check, Globe, Loader2, X } from 'lucide-react';
import { Reveal } from '../fx';
import { trackEvent } from '../../lib/analytics';
import { cn } from '../../lib/cn';

const GRADE_COLOR = { A: '#3DDC84', B: '#A6E22E', C: '#FFC46B', D: '#FF9F1C', F: '#FF5A5A' };

export default function GradeMySite() {
    const [url, setUrl] = useState('');
    const [state, setState] = useState({ status: 'idle' });

    const run = async (e) => {
        e.preventDefault();
        if (!url.trim()) return;
        setState({ status: 'loading' });
        try {
            const res = await fetch(`/api/grade?url=${encodeURIComponent(url.trim())}`);
            const data = await res.json();
            if (!res.ok || data.unreachable) {
                setState({ status: 'error', error: data.error || 'We could not reach that site.' });
                return;
            }
            setState({ status: 'done', data });
            trackEvent('grade_site', { grade: data.grade });
        } catch {
            setState({ status: 'error', error: 'Something went wrong. Try again in a moment.' });
        }
    };

    const data = state.data;
    const color = data ? GRADE_COLOR[data.grade] : '#FF9F1C';
    const failing = data ? data.checks.filter((c) => c.pass === false).length : 0;

    return (
        <section className="section-pad relative overflow-hidden bg-coal" aria-labelledby="grade-title">
            <div className="absolute inset-x-0 top-0 hairline" aria-hidden="true" />
            <div className="wide-shell grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <Reveal>
                    <p className="eyebrow">Free · 10 seconds · No email needed</p>
                    <h2 id="grade-title" className="section-title mt-5 text-bone">
                        Already have a site? <span className="serif ember-text">Let’s grade it.</span>
                    </h2>
                    <p className="body-large mt-6 max-w-lg">
                        We check the ten things that decide whether a visitor calls you or your competitor: speed, phones, tap-to-call, Google basics and more.
                    </p>
                    <form onSubmit={run} className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] p-2 pl-5 focus-within:border-sun/60">
                        <Globe className="h-5 w-5 flex-none text-fog" aria-hidden="true" />
                        <label htmlFor="grade-url" className="sr-only">Your website address</label>
                        <input
                            id="grade-url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="yourwebsite.com"
                            inputMode="url"
                            autoComplete="url"
                            className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-bone outline-none placeholder:text-fog/60"
                        />
                        <button type="submit" className="button-primary flex-none" disabled={state.status === 'loading'}>
                            {state.status === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Grade it <ArrowRight className="h-4 w-4" /></>}
                        </button>
                    </form>
                    {state.status === 'error' && <p className="mt-4 text-sm text-[#FF8A8A]" role="alert">{state.error}</p>}
                </Reveal>

                <Reveal delay={120}>
                    <div className="relative rounded-[2rem] border border-white/10 bg-ink/60 p-6 shadow-lift sm:p-8" aria-live="polite">
                        <div className="flex items-center gap-6">
                            <div className="relative grid h-28 w-28 flex-none place-items-center">
                                <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
                                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="9" />
                                    <circle
                                        cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
                                        strokeDasharray={326.7}
                                        strokeDashoffset={data ? 326.7 * (1 - data.score / 100) : state.status === 'loading' ? 245 : 326.7}
                                        className={cn('transition-[stroke-dashoffset] duration-[1.4s] ease-out', state.status === 'loading' && 'origin-center animate-spin-slow')}
                                    />
                                </svg>
                                <span className="font-heading text-5xl font-semibold" style={{ color: data ? color : 'rgba(255,255,255,.25)' }}>
                                    {data ? data.grade : '?'}
                                </span>
                            </div>
                            <div>
                                <p className="font-data text-xs uppercase tracking-[0.2em] text-fog">{data ? data.host : 'Your report card'}</p>
                                <p className="mt-2 font-heading text-2xl font-semibold tracking-tight text-bone">
                                    {data ? `${data.score}/100` : state.status === 'loading' ? 'Checking…' : 'Waiting for a website'}
                                </p>
                                {data && <p className="mt-1 text-sm text-fog">{failing ? `${failing} thing${failing > 1 ? 's' : ''} costing you calls` : 'Nice work. This site covers the basics.'}</p>}
                            </div>
                        </div>
                        <ul className="mt-7 grid gap-2 sm:grid-cols-2">
                            {(data?.checks || PLACEHOLDER).map((c, i) => (
                                <li
                                    key={c.key}
                                    className={cn('group relative flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition duration-500', data ? 'opacity-100' : 'opacity-40')}
                                    style={{ transitionDelay: `${i * 60}ms` }}
                                >
                                    <span className={cn('mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full', !data || c.pass === null ? 'bg-white/10 text-fog' : c.pass ? 'bg-[#3DDC84]/20 text-[#3DDC84]' : 'bg-[#FF5A5A]/20 text-[#FF7A7A]')}>
                                        {data && (c.pass === null ? <span className="text-[0.6rem] leading-none">–</span> : c.pass ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />)}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-sm font-medium text-bone">{c.label}{c.value && <span className="ml-1.5 font-data text-xs text-fog">{c.value}</span>}</span>
                                        {data && c.pass !== true && <span className="mt-0.5 block text-xs leading-5 text-fog">{c.tip}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {data && failing > 0 && (
                            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('biz')?.focus(), 700); }} className="button-primary mt-7 w-full">
                                Fix all {failing}: see your new site free <ArrowRight className="h-4 w-4" />
                            </a>
                        )}
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

const PLACEHOLDER = ['Secure (https)', 'Loads fast', 'Built for phones', 'Tap-to-call button', 'Quote / contact form', 'Google title tag', 'Google description', 'Business info for Google', 'Clear main headline', 'Looks up to date', 'Content Google can read'].map((label, i) => ({ key: String(i), label }));
