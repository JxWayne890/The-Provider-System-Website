import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Plus, X } from 'lucide-react';
import { getLeadAttribution, trackEvent } from '../../lib/analytics';
import { cn } from '../../lib/cn';

// Where the build agent lives. Without it, requests fall back to the contact email
// so nothing is lost while the agent isn't deployed.
const INTAKE_URL = import.meta.env.VITE_INTAKE_URL || '';
const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';

// A random id this browser keeps (local storage + cookie) so one person can't
// collect free previews by refreshing. It identifies the browser, not the person.
function deviceId() {
    try {
        const fromCookie = document.cookie.match(/(?:^|; )tps_did=([a-zA-Z0-9-]{16,64})/)?.[1];
        let id = localStorage.getItem('tps_did') || fromCookie;
        if (!id) id = crypto.randomUUID();
        localStorage.setItem('tps_did', id);
        document.cookie = `tps_did=${id}; Max-Age=31536000; Path=/; SameSite=Lax; Secure`;
        return id;
    } catch {
        return '';
    }
}

// Cloudflare Turnstile: an invisible "are you human" check. Only loads when a site key is set.
function useTurnstile(active) {
    const ref = useRef(null);
    const [token, setToken] = useState('');
    useEffect(() => {
        if (!TURNSTILE_KEY || !active || !ref.current) return undefined;
        let widget = null;
        const render = () => {
            if (!window.turnstile || !ref.current || widget !== null) return;
            widget = window.turnstile.render(ref.current, {
                sitekey: TURNSTILE_KEY,
                appearance: 'interaction-only',
                theme: 'dark',
                callback: setToken,
                'expired-callback': () => setToken(''),
            });
        };
        if (window.turnstile) render();
        else if (!document.getElementById('cf-turnstile')) {
            const s = document.createElement('script');
            s.id = 'cf-turnstile';
            s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            s.async = true;
            s.onload = render;
            document.head.appendChild(s);
        } else document.getElementById('cf-turnstile').addEventListener('load', render);
        return () => { if (widget !== null && window.turnstile) window.turnstile.remove(widget); };
    }, [active]);
    return { ref, token };
}

const STEPS = ['Your business', 'Your services', 'Your contact info', 'Your look'];
const STYLES = [
    { key: 'bold', label: 'Bold', note: 'Dark and striking', swatch: ['#0B0D12', '#FF6A1A'] },
    { key: 'clean', label: 'Clean', note: 'Bright and simple', swatch: ['#FFFFFF', '#2563EB'] },
    { key: 'classic', label: 'Classic', note: 'Warm and trusted', swatch: ['#FAF7F0', '#1F4D3A'] },
];

const splitList = (s) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

// Shrink images in the browser so uploads stay small and fast.
async function shrink(file, maxPx, keepType) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return null;
    try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bmp.width * scale);
        canvas.height = Math.round(bmp.height * scale);
        canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
        const type = keepType && file.type === 'image/png' ? 'image/png' : keepType && file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        const blob = await new Promise((res) => canvas.toBlob(res, type, 0.84));
        if (!blob) return null;
        return new File([blob], `${keepType ? 'logo' : 'photo'}.${type.split('/')[1].replace('jpeg', 'jpg')}`, { type });
    } catch {
        return file.size < 1_400_000 ? file : null;
    }
}

export default function IntakeForm({ brief, style: initialStyle, place, raw }) {
    const [step, setStep] = useState(0);
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState('');
    const realName = brief.name === 'Your Business' ? '' : brief.name;
    const [f, setF] = useState(() => ({
        business_name: realName,
        trade: brief.trade.key === 'service' ? '' : brief.trade.label,
        city: brief.city,
        areas: '',
        services: brief.trade.key === 'service' ? [] : [...brief.trade.services],
        about: '',
        site_phone: brief.phone || '',
        site_email: '',
        site_address: '',
        hours: '',
        style: initialStyle || 'bold',
        useColors: false,
        primary_color: '#FF6A1A',
        accent_color: '#FFC247',
        contact_name: '',
        contact_email: '',
        company_fax: '',
    }));
    const [newService, setNewService] = useState('');
    const [logo, setLogo] = useState(null);
    const [photos, setPhotos] = useState([]);
    const logoRef = useRef(null);
    const photoRef = useRef(null);
    const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

    const turnstile = useTurnstile(step === STEPS.length - 1);
    const logoPreview = useMemo(() => (logo ? URL.createObjectURL(logo) : null), [logo]);

    const valid = [
        f.business_name.trim().length >= 2 && f.city.trim().length >= 2,
        f.services.length >= 1,
        true,
        f.contact_name.trim().length >= 1 && /^\S+@\S+\.\S+$/.test(f.contact_email.trim()) && (!TURNSTILE_KEY || !!turnstile.token),
    ];

    const addService = () => {
        const v = newService.trim();
        if (!v || f.services.length >= 10 || f.services.some((s) => s.toLowerCase() === v.toLowerCase())) return;
        setF((s) => ({ ...s, services: [...s.services, v] }));
        setNewService('');
    };

    const next = (e) => {
        e.preventDefault();
        if (!valid[step]) return;
        if (step < STEPS.length - 1) {
            setStep(step + 1);
            trackEvent('intake_step', { step: step + 2 });
            return;
        }
        submit();
    };

    async function submit() {
        setStatus('sending');
        setError('');
        const data = {
            business_name: f.business_name.trim(),
            trade: f.trade.trim(),
            city: f.city.trim(),
            service_areas: splitList(f.areas).slice(0, 12),
            services: f.services.slice(0, 10),
            about: f.about.trim(),
            site_phone: f.site_phone.trim(),
            site_email: f.site_email.trim(),
            site_address: f.site_address.trim(),
            hours: f.hours.trim(),
            style: f.style,
            primary_color: f.useColors ? f.primary_color : '',
            accent_color: f.useColors ? f.accent_color : '',
            contact_name: f.contact_name.trim(),
            contact_email: f.contact_email.trim(),
            place_id: place?.id || '',
            company_fax: f.company_fax,
            device_id: deviceId(),
            turnstile_token: turnstile.token,
        };
        try {
            if (INTAKE_URL) {
                const body = new FormData();
                body.append('data', JSON.stringify(data));
                const l = await shrink(logo, 800, true);
                if (l) body.append('logo', l);
                for (const p of photos.slice(0, 3)) {
                    const small = await shrink(p, 1600, false);
                    if (small) body.append('photos', small);
                }
                const res = await fetch(INTAKE_URL, { method: 'POST', body });
                const out = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(out.error || 'That did not send.');
            } else {
                const res = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({
                        name: data.contact_name,
                        email: data.contact_email,
                        phone: data.site_phone,
                        inquiryType: 'Free website preview',
                        message: [
                            'Website build request from the homepage.',
                            `Business: ${data.business_name} (${data.trade || 'trade not given'})`,
                            `City: ${data.city}   Areas: ${data.service_areas.join(', ') || '-'}`,
                            `Services: ${data.services.join(', ')}`,
                            data.about ? `About: ${data.about}` : '',
                            `On the site: phone ${data.site_phone || '-'}, email ${data.site_email || '-'}, address ${data.site_address || '-'}, hours ${data.hours || '-'}`,
                            `Style: ${data.style}${data.primary_color ? ` ${data.primary_color}/${data.accent_color}` : ''}   Logo: ${logo ? 'has one (ask for it)' : 'none'}`,
                            place ? `Google match: ${place.name} · ${place.address}` : 'Google match: none',
                            `Typed: ${raw}`,
                        ].filter(Boolean).join('\n'),
                        source: 'Homepage intake',
                        page: '/',
                        ...getLeadAttribution(),
                        submittedAt: new Date().toISOString(),
                        submissionId: `intake-${Date.now()}`,
                    }),
                });
                const out = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(out.error || 'That did not send.');
            }
            setStatus('sent');
            trackEvent('generate_lead', { form_name: 'intake' });
        } catch (err) {
            setStatus('idle');
            setError(err.message || 'That did not send. Email theprovidersystem@gmail.com instead.');
        }
    }

    if (status === 'sent') {
        return (
            <div className="wide-shell mt-16 lg:mt-20">
                <div className="animate-rise rounded-[2rem] border border-sun/25 bg-gradient-to-br from-sun/[0.12] via-white/[0.03] to-transparent p-8 text-center sm:p-12" role="status">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sun text-ink"><Check className="h-7 w-7" /></span>
                    <h3 className="mt-6 font-heading text-3xl font-semibold tracking-[-0.04em] text-bone sm:text-4xl">
                        {INTAKE_URL ? <>Check your email.</> : <>Got it.</>}
                    </h3>
                    <p className="mx-auto mt-4 max-w-xl text-fog">
                        {INTAKE_URL
                            ? <>We sent a message to <span className="text-bone">{f.contact_email}</span>. Tap the button in it and we start building your website. Your private link follows, usually within a few minutes. Not there? Check spam.</>
                            : <>We’ll email your private preview link to <span className="text-bone">{f.contact_email}</span>.</>}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="wide-shell mt-16 lg:mt-20" id="intake">
            <div className="relative animate-rise overflow-hidden rounded-[2rem] border border-sun/25 bg-gradient-to-br from-sun/[0.10] via-white/[0.03] to-transparent p-6 sm:p-8 lg:p-10">
                <div className="absolute -right-40 -top-40 h-[28rem] w-[28rem] [background:radial-gradient(circle,rgba(255,159,28,0.16),transparent_65%)]" aria-hidden="true" />
                <div className="relative grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
                    <div>
                        <p className="font-heading text-3xl font-semibold tracking-[-0.04em] text-bone sm:text-4xl">
                            Like it? <span className="serif ember-text">Let’s build the real one.</span>
                        </p>
                        <p className="mt-4 text-fog">
                            Answer a few quick questions and we build your full website: a page for every service and every town you serve. Your private link arrives by email, usually in a few minutes.
                        </p>
                        <p className="mt-3 text-sm text-fog/80">Free to look. The preview stays up for 3 days. You only pay if you want it.</p>
                        <ol className="mt-8 grid gap-2.5">
                            {STEPS.map((s, i) => (
                                <li key={s} className={cn('flex items-center gap-3 text-sm transition', i === step ? 'text-bone' : i < step ? 'text-fog' : 'text-fog/50')}>
                                    <span className={cn('grid h-7 w-7 flex-none place-items-center rounded-full border font-data text-[0.7rem]', i < step ? 'border-sun bg-sun text-ink' : i === step ? 'border-sun text-sun' : 'border-white/15')}>
                                        {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
                                    </span>
                                    {s}
                                </li>
                            ))}
                        </ol>
                    </div>

                    <form onSubmit={next} className="relative grid content-start gap-4" noValidate>
                        <p className="font-data text-[0.7rem] uppercase tracking-[0.2em] text-sun">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>

                        {step === 0 && (
                            <>
                                <Field label="Business name"><input className="field" value={f.business_name} onChange={set('business_name')} required autoComplete="organization" placeholder="Martinez Plumbing" /></Field>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="What kind of business?"><input className="field" value={f.trade} onChange={set('trade')} placeholder="Plumbing" /></Field>
                                    <Field label="Main city"><input className="field" value={f.city} onChange={set('city')} required placeholder="Austin" /></Field>
                                </div>
                                <Field label="Other towns you serve" hint="Separate with commas. Each one gets its own page.">
                                    <input className="field" value={f.areas} onChange={set('areas')} placeholder="Round Rock, Pflugerville, Cedar Park" />
                                </Field>
                            </>
                        )}

                        {step === 1 && (
                            <>
                                <Field group label="Your services" hint="Each one gets its own page. Up to 10.">
                                    <div className="flex flex-wrap gap-2">
                                        {f.services.map((s) => (
                                            <span key={s} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] py-1.5 pl-3.5 pr-1.5 text-sm text-bone">
                                                {s}
                                                <button type="button" aria-label={`Remove ${s}`} onClick={() => setF((x) => ({ ...x, services: x.services.filter((y) => y !== s) }))} className="rounded-full p-1 text-fog hover:bg-white/10 hover:text-bone"><X className="h-3.5 w-3.5" /></button>
                                            </span>
                                        ))}
                                    </div>
                                    <div className="mt-3 flex gap-2">
                                        <input className="field" value={newService} onChange={(e) => setNewService(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addService(); } }} placeholder="Add a service" />
                                        <button type="button" onClick={addService} className="button-secondary flex-none" aria-label="Add service"><Plus className="h-4 w-4" /></button>
                                    </div>
                                </Field>
                                <Field label="Anything we should say about you?" hint="Optional. How you started, what makes you different. Your words help.">
                                    <textarea className="field min-h-[96px]" value={f.about} onChange={set('about')} maxLength={800} placeholder="Family-owned, we answer our own phone, we clean up after every job…" />
                                </Field>
                            </>
                        )}

                        {step === 2 && (
                            <>
                                <p className="text-sm text-fog">What customers will see on your website. Leave out anything you don’t want shown.</p>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Business phone"><input className="field" type="tel" value={f.site_phone} onChange={set('site_phone')} placeholder="(512) 555-0142" autoComplete="tel" /></Field>
                                    <Field label="Business email"><input className="field" type="email" value={f.site_email} onChange={set('site_email')} placeholder="hello@yourbusiness.com" /></Field>
                                </div>
                                <Field label="Address" hint="Optional. Skip it if you work out of your truck."><input className="field" value={f.site_address} onChange={set('site_address')} placeholder="123 Main St, Austin" /></Field>
                                <Field label="Hours" hint="Optional."><input className="field" value={f.hours} onChange={set('hours')} placeholder="Mon–Fri 7am–6pm; Sat 8am–2pm" /></Field>
                            </>
                        )}

                        {step === 3 && (
                            <>
                                <Field group label="Style">
                                    <div className="grid grid-cols-3 gap-2">
                                        {STYLES.map((s) => (
                                            <button key={s.key} type="button" onClick={() => setF((x) => ({ ...x, style: s.key }))} className={cn('rounded-2xl border p-3 text-left transition', f.style === s.key ? 'border-sun bg-sun/10' : 'border-white/10 hover:border-white/25')}>
                                                <span className="flex gap-1"><span className="h-4 w-4 rounded-full border border-white/20" style={{ background: s.swatch[0] }} /><span className="h-4 w-4 rounded-full" style={{ background: s.swatch[1] }} /></span>
                                                <span className="mt-2 block text-sm font-semibold text-bone">{s.label}</span>
                                                <span className="block text-xs text-fog">{s.note}</span>
                                            </button>
                                        ))}
                                    </div>
                                </Field>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Logo" hint="Optional. PNG or JPG.">
                                        <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setLogo(e.target.files?.[0] || null)} />
                                        <button type="button" onClick={() => logoRef.current?.click()} className="field flex items-center gap-3 text-left">
                                            {logoPreview ? <img src={logoPreview} alt="" className="h-8 w-auto max-w-[80px] object-contain" /> : <ImagePlus className="h-5 w-5 text-fog" />}
                                            <span className="truncate text-fog">{logo ? logo.name : 'Upload logo'}</span>
                                        </button>
                                    </Field>
                                    <Field label="Photos of your work" hint="Optional. Up to 3.">
                                        <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => setPhotos([...(e.target.files || [])].slice(0, 3))} />
                                        <button type="button" onClick={() => photoRef.current?.click()} className="field flex items-center gap-3 text-left">
                                            <ImagePlus className="h-5 w-5 text-fog" />
                                            <span className="truncate text-fog">{photos.length ? `${photos.length} photo${photos.length > 1 ? 's' : ''} picked` : 'Upload photos'}</span>
                                        </button>
                                    </Field>
                                </div>
                                <label className="flex items-center gap-3 text-sm text-bone">
                                    <input type="checkbox" checked={f.useColors} onChange={(e) => setF((x) => ({ ...x, useColors: e.target.checked }))} className="h-4 w-4 accent-[#FF6A1A]" />
                                    Use my business colors
                                </label>
                                {f.useColors && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <Field label="Main color"><input type="color" value={f.primary_color} onChange={set('primary_color')} className="h-11 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent" /></Field>
                                        <Field label="Second color"><input type="color" value={f.accent_color} onChange={set('accent_color')} className="h-11 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent" /></Field>
                                    </div>
                                )}
                                <div className="mt-2 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
                                    <Field label="Your name"><input className="field" value={f.contact_name} onChange={set('contact_name')} required autoComplete="name" placeholder="Maria" /></Field>
                                    <Field label="Where should we send it?"><input className="field" type="email" value={f.contact_email} onChange={set('contact_email')} required autoComplete="email" placeholder="you@email.com" /></Field>
                                </div>
                                {TURNSTILE_KEY && <div ref={turnstile.ref} className="min-h-0" />}
                                <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" value={f.company_fax} onChange={set('company_fax')} name="company_fax" />
                            </>
                        )}

                        {error && <p className="text-sm text-[#FF8A8A]" role="alert">{error}</p>}

                        <div className="mt-2 flex items-center justify-between gap-3">
                            {step > 0 ? (
                                <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-2 text-sm text-fog transition hover:text-bone"><ArrowLeft className="h-4 w-4" /> Back</button>
                            ) : <span />}
                            <button type="submit" disabled={!valid[step] || status === 'sending'} className="button-primary disabled:cursor-not-allowed disabled:opacity-50">
                                {status === 'sending' ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : step < STEPS.length - 1 ? <>Next <ArrowRight className="h-4 w-4" /></> : <>Build my website <ArrowRight className="h-4 w-4" /></>}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function Field({ label, hint, children, group }) {
    const Tag = group ? 'div' : 'label';
    return (
        <Tag className="grid gap-2" {...(group ? { role: 'group', 'aria-label': label } : {})}>
            <span className="text-sm font-medium text-bone">{label}</span>
            {children}
            {hint && <span className="text-xs text-fog">{hint}</span>}
        </Tag>
    );
}
