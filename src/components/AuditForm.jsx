import { useRef, useState } from 'react';
import { getLeadAttribution, trackEvent } from '../lib/analytics';
import { AUDIT_CTA_LABEL } from '../data/cta';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createSubmissionId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/**
 * The homepage close: email (required) + website (optional).
 * Posts to the site's existing pipeline (api/contact.js -> Resend -> theprovidersystem@gmail.com),
 * tagged source "homepage-audit". The visitor's site travels as `siteUrl`; `website` is the honeypot.
 * Without JavaScript the form still POSTs (never GETs) to the same endpoint with the hidden fields.
 */
export default function AuditForm() {
    const [email, setEmail] = useState('');
    const [siteUrl, setSiteUrl] = useState('');
    const [honeypot, setHoneypot] = useState('');
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState('');
    const [sentTo, setSentTo] = useState({ email: '', site: '' });
    const submissionId = useRef(createSubmissionId());
    const started = useRef(false);
    const statusRef = useRef(null);
    const emailRef = useRef(null);

    const markStarted = () => {
        if (started.current) return;
        started.current = true;
        trackEvent('lead_form_start', { form_name: 'homepage_audit', page_path: window.location.pathname });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const cleanEmail = email.trim();
        const cleanSite = siteUrl.trim();
        if (!EMAIL_PATTERN.test(cleanEmail)) {
            setStatus('error');
            setError('Enter an email address the walkthrough can be sent to.');
            emailRef.current?.focus();
            return;
        }

        setStatus('sending');
        setError('');
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15000);

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                credentials: 'same-origin',
                signal: controller.signal,
                body: JSON.stringify({
                    ...getLeadAttribution(),
                    source: 'homepage-audit',
                    name: cleanEmail,
                    email: cleanEmail,
                    siteUrl: cleanSite,
                    website: honeypot,
                    inquiryType: 'Free lead-leak audit',
                    message: [
                        'Free lead-leak audit request from the homepage.',
                        `Website to review: ${cleanSite || 'not provided'}`,
                    ].join('\n'),
                    submissionId: submissionId.current,
                    submittedAt: new Date().toISOString(),
                }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                const failure = new Error(result.error || 'The request could not be sent.');
                failure.status = response.status;
                throw failure;
            }
            setSentTo({ email: cleanEmail, site: cleanSite });
            setStatus('success');
            trackEvent('form_success', { form_name: 'homepage_audit', page_path: window.location.pathname });
            trackEvent('generate_lead', { form_name: 'homepage_audit' });
            requestAnimationFrame(() => statusRef.current?.focus());
        } catch (failure) {
            const rateLimited = failure.status === 429;
            const timedOut = failure.name === 'AbortError';
            setStatus('error');
            setError(
                rateLimited
                    ? 'Too many requests just now. Wait a few minutes, or email theprovidersystem@gmail.com.'
                    : timedOut
                        ? 'That took too long to send. Try again, or email theprovidersystem@gmail.com.'
                        : 'That did not send. Try again, or email theprovidersystem@gmail.com.'
            );
            trackEvent('form_error', {
                form_name: 'homepage_audit',
                error_type: rateLimited ? 'rate_limited' : timedOut ? 'timeout' : 'submission_failed',
                page_path: window.location.pathname,
            });
        } finally {
            window.clearTimeout(timeout);
        }
    };

    if (status === 'success') {
        return (
            <div ref={statusRef} tabIndex="-1" role="status" className="audit-done">
                <p className="audit-done__title">Request received.</p>
                <p className="audit-done__text">
                    John will look at {sentTo.site ? <strong>{sentTo.site}</strong> : 'your site'} and send the
                    walkthrough to <strong>{sentTo.email}</strong>. If you think of anything he should know,
                    reply to that email.
                </p>
            </div>
        );
    }

    const sending = status === 'sending';

    return (
        <form
            className="audit-form"
            action="/api/contact"
            method="post"
            onSubmit={handleSubmit}
            onFocus={markStarted}
            noValidate
            aria-describedby={error ? 'audit-error' : undefined}
        >
            <input type="hidden" name="name" value="Homepage audit request" />
            <input type="hidden" name="source" value="homepage-audit" />
            <input type="hidden" name="inquiryType" value="Free lead-leak audit" />
            <input
                type="hidden"
                name="message"
                value="Free lead-leak audit request from the homepage (sent without JavaScript)."
            />
            <div className="audit-form__honeypot" aria-hidden="true">
                <label htmlFor="audit-website-hp">Leave this empty</label>
                <input
                    id="audit-website-hp"
                    name="website"
                    type="text"
                    tabIndex="-1"
                    autoComplete="off"
                    value={honeypot}
                    onChange={(event) => setHoneypot(event.target.value)}
                />
            </div>

            <div className="audit-form__field">
                <label htmlFor="audit-email">Email</label>
                <input
                    ref={emailRef}
                    id="audit-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    placeholder="you@yourbusiness.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={sending}
                    aria-invalid={status === 'error' && !EMAIL_PATTERN.test(email.trim()) ? 'true' : undefined}
                />
            </div>
            <div className="audit-form__field">
                <label htmlFor="audit-site">
                    Website <span>(optional)</span>
                </label>
                <input
                    id="audit-site"
                    name="siteUrl"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    placeholder="yourbusiness.com"
                    value={siteUrl}
                    onChange={(event) => setSiteUrl(event.target.value)}
                    disabled={sending}
                />
            </div>
            <button type="submit" className="audit-form__submit" disabled={sending}>
                {sending ? 'Sending…' : AUDIT_CTA_LABEL}
            </button>
            {error && (
                <p id="audit-error" className="audit-form__error" role="alert">
                    {error}
                </p>
            )}
        </form>
    );
}
