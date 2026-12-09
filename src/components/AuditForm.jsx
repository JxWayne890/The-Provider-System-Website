import { useEffect, useRef, useState } from 'react';
import { getLeadAttribution, trackEvent } from '../lib/analytics';
import { AUDIT_CTA_LABEL } from '../data/cta';
import AuditReport from './AuditReport';
import './audit.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLIENT_TIMEOUT_MS = 75_000;

// The real steps the audit runs, shown loosely in time order (they overlap on the server).
// No percentages: we don't know how long Google's speed test will take.
const STEPS = [
    { at: 0, label: 'Opening your site' },
    { at: 2500, label: 'Reading it the way Google does' },
    { at: 6000, label: 'Running Google’s speed test on a phone', note: 'This is the slow part, usually 20 to 40 seconds.' },
    { at: 26000, label: 'Checking how visitors can reach you' },
    { at: 38000, label: 'Writing up your report' },
];

const createSubmissionId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const displayHost = (value) => String(value || '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');

function AuditProgress({ site, startedAt }) {
    const [elapsed, setElapsed] = useState(0);
    useEffect(() => {
        const timer = window.setInterval(() => setElapsed(Date.now() - startedAt), 500);
        return () => window.clearInterval(timer);
    }, [startedAt]);
    const current = STEPS.reduce((index, step, i) => (elapsed >= step.at ? i : index), 0);

    return (
        <div className="audit-progress" role="status" aria-live="polite">
            <p className="audit-progress__eyebrow">Checking {displayHost(site)}</p>
            <ol className="audit-progress__steps">
                {STEPS.map((step, index) => {
                    const state = index < current ? 'done' : index === current ? 'now' : 'next';
                    return (
                        <li key={step.label} className={`audit-progress__step is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
                            <span className="audit-progress__mark" aria-hidden="true" />
                            <span>
                                {step.label}
                                {state === 'now' ? '…' : ''}
                                {state === 'now' && step.note && <span className="audit-progress__note">{step.note}</span>}
                            </span>
                        </li>
                    );
                })}
            </ol>
            <p className="audit-progress__foot">Keep this page open. It takes about a minute.</p>
        </div>
    );
}

/**
 * The free lead-leak audit: email + website -> /api/audit -> the report, inline.
 * Used by the homepage close and by /audit (which can prefill from ?site= and ?email=).
 * The visitor's site travels as `siteUrl`; `website` is the honeypot (same as api/contact.js).
 * Without JavaScript the form still POSTs to /api/contact, so the request reaches John.
 */
export default function AuditForm({ initialEmail = '', initialSite = '', formName = 'homepage_audit', source = 'homepage-audit' }) {
    const [email, setEmail] = useState(initialEmail);
    const [siteUrl, setSiteUrl] = useState(initialSite);
    const [honeypot, setHoneypot] = useState('');
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState({ text: '', field: '' });
    const [result, setResult] = useState(null);
    const [startedAt, setStartedAt] = useState(0);
    const submissionId = useRef(createSubmissionId());
    const started = useRef(false);
    const reportRef = useRef(null);
    const emailRef = useRef(null);
    const siteRef = useRef(null);
    const rootRef = useRef(null);

    const markStarted = () => {
        if (started.current) return;
        started.current = true;
        trackEvent('lead_form_start', { form_name: formName, page_path: window.location.pathname });
    };

    const fail = (text, field = '') => {
        setStatus('error');
        setError({ text, field });
        requestAnimationFrame(() => {
            if (field === 'email') emailRef.current?.focus();
            else if (field === 'siteUrl') siteRef.current?.focus();
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const cleanEmail = email.trim();
        const cleanSite = siteUrl.trim();
        if (!EMAIL_PATTERN.test(cleanEmail)) {
            fail('Enter an email address we can send the report to.', 'email');
            return;
        }
        if (!cleanSite || !/\.[a-z]{2,}/i.test(cleanSite)) {
            fail('Enter your website address, like yourbusiness.com.', 'siteUrl');
            return;
        }

        setStatus('running');
        setError({ text: '', field: '' });
        const began = Date.now();
        setStartedAt(began);
        rootRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

        try {
            const response = await fetch('/api/audit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                credentials: 'same-origin',
                signal: controller.signal,
                body: JSON.stringify({
                    ...getLeadAttribution(),
                    source,
                    email: cleanEmail,
                    siteUrl: cleanSite,
                    website: honeypot,
                    submissionId: submissionId.current,
                    submittedAt: new Date().toISOString(),
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.report) {
                const failure = new Error(data.error || '');
                failure.status = response.status;
                failure.field = data.field || '';
                throw failure;
            }
            // Never flash: a fast audit still shows its steps for a moment.
            const wait = Math.max(0, 1800 - (Date.now() - began));
            if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
            setResult(data);
            setStatus('done');
            submissionId.current = createSubmissionId();
            trackEvent('form_success', { form_name: formName, page_path: window.location.pathname });
            trackEvent('generate_lead', { form_name: formName });
            trackEvent('audit_complete', { form_name: formName, audit_score: data.report.overall.score });
            requestAnimationFrame(() => {
                reportRef.current?.focus({ preventScroll: true });
                reportRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
            });
        } catch (failure) {
            const timedOut = failure.name === 'AbortError';
            const rateLimited = failure.status === 429;
            const text = timedOut
                ? 'That took longer than it should. Try again, or email theprovidersystem@gmail.com and John will run it by hand.'
                : failure.message
                    ? failure.message
                    : 'Something went wrong on our side. Try again, or email theprovidersystem@gmail.com.';
            fail(text, failure.field || '');
            trackEvent('form_error', {
                form_name: formName,
                error_type: rateLimited ? 'rate_limited' : timedOut ? 'timeout' : failure.status === 422 ? 'site_unreachable' : 'submission_failed',
                page_path: window.location.pathname,
            });
        } finally {
            window.clearTimeout(timeout);
        }
    };

    const reset = () => {
        setResult(null);
        setStatus('idle');
        requestAnimationFrame(() => siteRef.current?.focus());
    };

    if (status === 'done' && result) {
        return (
            <div className="audit-ui" ref={rootRef}>
                <AuditReport ref={reportRef} report={result.report} email={result.email} onReset={reset} />
            </div>
        );
    }

    if (status === 'running') {
        return (
            <div className="audit-ui" ref={rootRef}>
                <AuditProgress site={siteUrl} startedAt={startedAt} />
            </div>
        );
    }

    const invalid = (field) => (status === 'error' && error.field === field ? 'true' : undefined);

    return (
        <div className="audit-ui" ref={rootRef}>
            <form
                className="audit-form"
                action="/api/contact"
                method="post"
                onSubmit={handleSubmit}
                onFocus={markStarted}
                noValidate
                aria-describedby={error.text ? 'audit-error' : undefined}
            >
                <input type="hidden" name="name" value="Audit request (no JavaScript)" />
                <input type="hidden" name="source" value={source} />
                <input type="hidden" name="inquiryType" value="Free lead-leak audit" />
                <input
                    type="hidden"
                    name="message"
                    value="Free lead-leak audit request (sent without JavaScript, so the automatic audit did not run)."
                />
                <div className="audit-form__honeypot" aria-hidden="true">
                    <label htmlFor={`${formName}-website-hp`}>Leave this empty</label>
                    <input
                        id={`${formName}-website-hp`}
                        name="website"
                        type="text"
                        tabIndex="-1"
                        autoComplete="off"
                        value={honeypot}
                        onChange={(event) => setHoneypot(event.target.value)}
                    />
                </div>

                <div className="audit-form__field">
                    <label htmlFor={`${formName}-site`}>Your website</label>
                    <input
                        ref={siteRef}
                        id={`${formName}-site`}
                        name="siteUrl"
                        type="text"
                        inputMode="url"
                        autoComplete="url"
                        autoCapitalize="none"
                        spellCheck="false"
                        required
                        placeholder="yourbusiness.com"
                        value={siteUrl}
                        onChange={(event) => setSiteUrl(event.target.value)}
                        aria-invalid={invalid('siteUrl')}
                    />
                </div>
                <div className="audit-form__field">
                    <label htmlFor={`${formName}-email`}>Email for the full report</label>
                    <input
                        ref={emailRef}
                        id={`${formName}-email`}
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        placeholder="you@yourbusiness.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        aria-invalid={invalid('email')}
                    />
                </div>
                <button type="submit" className="audit-form__submit">
                    {AUDIT_CTA_LABEL}
                </button>
                {error.text && (
                    <p id="audit-error" className="audit-form__error" role="alert">
                        {error.text}
                    </p>
                )}
            </form>
        </div>
    );
}
