/*
 * Lead-leak audit emails. Table-based, inline styles only, no images, no web fonts:
 * renders the same in Gmail (web + app) and iPhone Mail. Brand: dark ink + #FF9F1C.
 */

const INK = '#0b0d10';
const INK_TEXT = '#f1ede6';
const INK_SOFT = '#a9b0bc';
const BONE = '#efe9df';
const PAPER = '#fbf8f3';
const BODY_INK = '#1b1c1f';
const BODY_SOFT = '#57534c';
const RULE = '#ddd5c8';
const ACCENT = '#FF9F1C';
const ACCENT_DEEP = '#8a3f06';
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'SF Mono', Menlo, Consolas, 'Courier New', monospace";

const STATUS = {
    pass: { label: 'GOOD', color: '#2f6b3a', bg: '#e3eee1' },
    warn: { label: 'IMPROVE', color: '#8a4b00', bg: '#f8e7cc' },
    fail: { label: 'FIX', color: '#a3261b', bg: '#f6dcd8' },
    unknown: { label: 'NOT CHECKED', color: '#57534c', bg: '#e8e2d8' },
};

export const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function bar(score) {
    if (score == null) {
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="6" style="height:6px;line-height:6px;font-size:0;background:${RULE};border-radius:3px;">&nbsp;</td></tr></table>`;
    }
    const filled = Math.max(0, Math.min(100, Math.round(score)));
    if (filled === 0 || filled === 100) {
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="6" style="height:6px;line-height:6px;font-size:0;background:${filled ? ACCENT : RULE};border-radius:3px;">&nbsp;</td></tr></table>`;
    }
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
        + `<td width="${filled}%" height="6" style="height:6px;line-height:6px;font-size:0;background:${ACCENT};border-radius:3px 0 0 3px;">&nbsp;</td>`
        + `<td width="${100 - filled}%" height="6" style="height:6px;line-height:6px;font-size:0;background:${RULE};border-radius:0 3px 3px 0;">&nbsp;</td>`
        + `</tr></table>`;
}

const pill = (status) => {
    const meta = STATUS[status] || STATUS.unknown;
    return `<span style="display:inline-block;padding:2px 7px;border-radius:4px;background:${meta.bg};color:${meta.color};font-family:${MONO};font-size:10px;font-weight:700;letter-spacing:0.08em;white-space:nowrap;">${meta.label}</span>`;
};

/** The report email the visitor receives. */
export function renderReportEmail(report) {
    const host = escapeHtml(report.site.host);
    const sectionRows = report.sections.map((section) => `
        <tr>
          <td style="padding:14px 0 4px 0;font-family:${SANS};font-size:15px;font-weight:700;color:${BODY_INK};">${escapeHtml(section.name)}
            <span style="font-weight:400;color:${BODY_SOFT};font-size:13px;">&nbsp;&middot;&nbsp;${escapeHtml(section.question)}</span></td>
          <td align="right" valign="bottom" style="padding:14px 0 4px 12px;font-family:${SERIF};font-size:22px;color:${BODY_INK};white-space:nowrap;">${section.measured ? `${section.score}<span style="font-family:${SANS};font-size:12px;color:${BODY_SOFT};">/100</span>` : `<span style="font-family:${SANS};font-size:12px;color:${BODY_SOFT};">not measured</span>`}</td>
        </tr>
        <tr><td colspan="2" style="padding:0 0 4px 0;">${bar(section.measured ? section.score : null)}</td></tr>`).join('');

    const fixes = report.topFixes.length
        ? report.topFixes.map((fix, index) => `
        <tr>
          <td valign="top" width="34" style="padding:0 0 18px 0;font-family:${SERIF};font-size:26px;line-height:26px;color:${ACCENT_DEEP};">${index + 1}</td>
          <td valign="top" style="padding:2px 0 18px 0;">
            <div style="font-family:${SANS};font-size:15px;font-weight:700;color:${BODY_INK};line-height:1.4;">${escapeHtml(fix.title)}</div>
            <div style="font-family:${SANS};font-size:15px;color:${BODY_SOFT};line-height:1.55;padding-top:3px;">${escapeHtml(fix.fix)}</div>
          </td>
        </tr>`).join('')
        : `<tr><td style="font-family:${SANS};font-size:15px;color:${BODY_SOFT};line-height:1.55;padding-bottom:18px;">Nothing major turned up. Your basics are covered.</td></tr>`;

    const checkBlocks = report.sections.map((section) => `
        <tr><td colspan="2" style="padding:22px 0 8px 0;font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BODY_INK};border-bottom:1px solid ${RULE};">${escapeHtml(section.name)}</td></tr>
        ${section.checks.map((item) => `
        <tr>
          <td valign="top" width="96" style="padding:10px 10px 10px 0;border-bottom:1px solid ${RULE};">${pill(item.status)}</td>
          <td valign="top" style="padding:9px 0 10px 0;border-bottom:1px solid ${RULE};font-family:${SANS};font-size:14px;line-height:1.5;color:${BODY_SOFT};">
            <span style="color:${BODY_INK};font-weight:700;">${escapeHtml(item.label)}.</span> ${escapeHtml(item.detail)}
          </td>
        </tr>`).join('')}`).join('');

    const notes = report.notes.length
        ? `<tr><td style="padding:0 32px 8px 32px;">${report.notes.map((note) => `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:13px;line-height:1.55;color:${BODY_SOFT};">${escapeHtml(note)}</p>`).join('')}</td></tr>`
        : '';

    const preheader = `${report.site.host} scored ${report.overall.score}/100. Your top 3 fixes are inside.`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Your lead-leak audit: ${host}</title>
</head>
<body style="margin:0;padding:0;background:${BONE};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${BONE};">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BONE};">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${PAPER};border-radius:14px;overflow:hidden;">
        <tr>
          <td style="background:${INK};padding:30px 32px 32px 32px;">
            <div style="font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${ACCENT};">Lead-leak audit</div>
            <div style="font-family:${SERIF};font-size:26px;line-height:1.2;color:${INK_TEXT};padding-top:10px;word-break:break-word;">${host}</div>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;">
              <tr>
                <td valign="bottom" style="font-family:${SERIF};font-size:64px;line-height:56px;color:${INK_TEXT};">${report.overall.score}</td>
                <td valign="bottom" style="padding:0 0 4px 6px;font-family:${SANS};font-size:15px;color:${INK_SOFT};">/100 overall</td>
              </tr>
            </table>
            <div style="font-family:${SANS};font-size:16px;line-height:1.5;color:${INK_TEXT};padding-top:12px;">${escapeHtml(report.overall.verdict)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 32px 10px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${sectionRows}</table>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 32px 4px 32px;">
            <div style="font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${ACCENT_DEEP};padding-bottom:14px;">Fix these first</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${fixes}</table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 32px 20px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td style="border-left:3px solid ${ACCENT};padding:4px 0 4px 16px;font-family:${SERIF};font-size:18px;line-height:1.45;color:${BODY_INK};">${escapeHtml(report.limitation)}</td></tr>
            </table>
            <p style="margin:16px 0 0 0;font-family:${SANS};font-size:15px;line-height:1.6;color:${BODY_SOFT};">If you want a second pair of eyes on any of this, just reply to this email. It goes straight to John, and he’s happy to talk it through. No pitch unless you ask for one.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:6px 32px 12px 32px;">
            <div style="font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${ACCENT_DEEP};padding-top:8px;">Every check we ran</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${checkBlocks}</table>
          </td>
        </tr>
        ${notes}
        <tr>
          <td style="padding:8px 32px 28px 32px;font-family:${SANS};font-size:12px;line-height:1.55;color:${BODY_SOFT};">${escapeHtml(report.scoring)}</td>
        </tr>
        <tr>
          <td style="background:${INK};padding:20px 32px;font-family:${SANS};font-size:12px;line-height:1.6;color:${INK_SOFT};">
            <span style="color:${INK_TEXT};font-weight:700;">The Provider System</span> &middot; San Angelo, Texas &middot; <a href="https://theprovidersystem.com" style="color:${ACCENT};text-decoration:none;">theprovidersystem.com</a><br>
            You’re getting this because someone asked for a free audit of ${host} at theprovidersystem.com. It’s a one-time email.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

    const text = [
        `LEAD-LEAK AUDIT: ${report.site.host}`,
        `${report.overall.score}/100 overall. ${report.overall.verdict}`,
        '',
        ...report.sections.map((section) => `${section.name} (${section.question}): ${section.measured ? `${section.score}/100` : 'not measured'}`),
        '',
        'FIX THESE FIRST',
        ...(report.topFixes.length
            ? report.topFixes.map((fix, index) => `${index + 1}. ${fix.title}: ${fix.fix}`)
            : ['Nothing major turned up. Your basics are covered.']),
        '',
        report.limitation,
        'If you want a second pair of eyes on any of this, just reply to this email. It goes straight to John.',
        '',
        'EVERY CHECK WE RAN',
        ...report.sections.flatMap((section) => [
            '',
            section.name.toUpperCase(),
            ...section.checks.map((item) => `[${(STATUS[item.status] || STATUS.unknown).label}] ${item.label}. ${item.detail}`),
        ]),
        ...(report.notes.length ? ['', ...report.notes] : []),
        '',
        report.scoring,
        '',
        'The Provider System, San Angelo, Texas. https://theprovidersystem.com',
    ].join('\n');

    return {
        subject: `Your lead-leak audit: ${report.site.host} scored ${report.overall.score}/100`,
        html,
        text,
    };
}

/** The notification John receives. Plain text, like the contact form's. */
export function renderNotification(report, { email, attribution }) {
    const lines = [
        'New lead-leak audit',
        '',
        `Email: ${email}`,
        `Site: ${report.site.url}`,
        `Overall: ${report.overall.score}/100 (${report.overall.verdict})`,
        ...report.sections.map((section) => `  ${section.name}: ${section.measured ? `${section.score}/100` : 'not measured'}`),
        `Checks: ${report.counts.pass} good, ${report.counts.warn} to improve, ${report.counts.fail} to fix`,
        '',
        'Top 3 fixes:',
        ...(report.topFixes.length ? report.topFixes.map((fix, index) => `${index + 1}. ${fix.title}: ${fix.fix}`) : ['(none)']),
        ...(report.speed.measured
            ? ['', `Speed: ${report.speed.score}/100, LCP ${report.speed.lcpMs != null ? `${(report.speed.lcpMs / 1000).toFixed(1)} s` : 'n/a'}, CLS ${report.speed.cls != null ? report.speed.cls.toFixed(2) : 'n/a'}, TBT ${report.speed.tbtMs != null ? `${Math.round(report.speed.tbtMs)} ms` : 'n/a'}`]
            : ['', 'Speed: not measured (PageSpeed Insights did not finish)']),
        '',
        'Attribution:',
        ...attribution,
        '',
        'Reply to this email to answer them directly.',
    ];
    return {
        subject: `[AUDIT] ${report.site.host} — ${report.overall.score}/100 — ${email}`,
        text: lines.join('\n'),
    };
}

/** When the audit can't run (site down, blocked), John still hears about the lead. */
export function renderFailureNotification({ email, siteUrl, reason, attribution }) {
    return {
        subject: `[AUDIT — could not run] ${siteUrl} — ${email}`,
        text: [
            'Someone asked for a lead-leak audit, but the automatic check could not run.',
            '',
            `Email: ${email}`,
            `Site: ${siteUrl}`,
            `Reason: ${reason}`,
            '',
            'They were shown an error on the page and did NOT get a report email.',
            '',
            'Attribution:',
            ...attribution,
        ].join('\n'),
    };
}
