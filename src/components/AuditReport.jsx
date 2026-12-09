const STATUS_LABEL = {
    pass: 'Good',
    warn: 'Improve',
    fail: 'Fix',
    unknown: 'Not checked',
};

const SECTION_NOTE = {
    fast: 'Google’s own mobile score',
};

function ScoreBar({ score }) {
    return (
        <span className="audit-bar" aria-hidden="true">
            <span className="audit-bar__fill" style={{ width: `${score == null ? 0 : Math.max(2, score)}%` }} />
        </span>
    );
}

/** The lead-leak audit report, rendered from /api/audit's JSON. */
export default function AuditReport({ report, email, onReset, ref }) {
    const total = report.counts.pass + report.counts.warn + report.counts.fail;
    const unknown = report.sections.reduce((sum, section) => sum + section.checks.filter((item) => item.status === 'unknown').length, 0);

    return (
        <article ref={ref} tabIndex="-1" className="audit-report" aria-labelledby="audit-report-title">
            <header className="audit-report__head">
                <p className="audit-report__eyebrow">Lead-leak audit</p>
                <h3 id="audit-report-title" className="audit-report__site">{report.site.host}</h3>
                <div className="audit-report__overall">
                    <p className="audit-report__score">
                        <span className="audit-report__num">{report.overall.score}</span>
                        <span className="audit-report__of">/100 overall</span>
                    </p>
                    <p className="audit-report__verdict">{report.overall.verdict}</p>
                </div>
            </header>

            <ul className="audit-sections" aria-label="Scores by section">
                {report.sections.map((section) => (
                    <li key={section.key} className="audit-section">
                        <p className="audit-section__name">{section.name}</p>
                        <p className="audit-section__q">{section.question}</p>
                        <p className="audit-section__score">
                            {section.measured ? (
                                <>
                                    {section.score}
                                    <span>/100</span>
                                </>
                            ) : (
                                <span className="audit-section__na">Not measured</span>
                            )}
                        </p>
                        <ScoreBar score={section.measured ? section.score : null} />
                        {SECTION_NOTE[section.key] && section.measured && (
                            <p className="audit-section__note">{SECTION_NOTE[section.key]}</p>
                        )}
                    </li>
                ))}
            </ul>

            <section className="audit-fixes" aria-labelledby="audit-fixes-title">
                <h4 id="audit-fixes-title" className="audit-report__label">Fix these first</h4>
                {report.topFixes.length ? (
                    <ol className="audit-fixes__list">
                        {report.topFixes.map((fix) => (
                            <li key={fix.id} className="audit-fix">
                                <p className="audit-fix__title">{fix.title}</p>
                                <p className="audit-fix__text">{fix.fix}</p>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="audit-fix__text">Nothing major turned up. Your basics are covered.</p>
                )}
            </section>

            <div className="audit-limit">
                <p className="audit-limit__line">{report.limitation}</p>
                <p className="audit-limit__invite">
                    If you want a second pair of eyes on any of this, reply to the report email. It goes straight to John,
                    and he&apos;s happy to talk it through.
                </p>
            </div>

            <details className="audit-all">
                <summary className="audit-all__summary">
                    <span>Every check we ran</span>
                    <span className="audit-all__counts">
                        {total} checks: {report.counts.pass} good, {report.counts.warn} to improve, {report.counts.fail} to fix
                        {unknown ? `, ${unknown} not checked` : ''}
                    </span>
                </summary>
                {report.sections.map((section) => (
                    <div key={section.key} className="audit-all__group">
                        <p className="audit-all__section">{section.name}</p>
                        <ul>
                            {section.checks.map((item) => (
                                <li key={item.id} className="audit-check">
                                    <span className={`audit-pill is-${item.status}`}>{STATUS_LABEL[item.status] || item.status}</span>
                                    <p className="audit-check__text">
                                        <strong>{item.label}.</strong> {item.detail}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
                <p className="audit-all__scoring">{report.scoring}</p>
            </details>

            {report.notes.length > 0 && (
                <div className="audit-notes">
                    {report.notes.map((note) => (
                        <p key={note}>{note}</p>
                    ))}
                </div>
            )}

            <footer className="audit-report__foot">
                <p role="status">
                    {email?.sent ? (
                        <>Full report sent to <strong>{email.to}</strong>.</>
                    ) : (
                        <>We couldn&apos;t email the report just now, so this page is your copy. Questions: theprovidersystem@gmail.com.</>
                    )}
                </p>
                {onReset && (
                    <button type="button" className="audit-report__again" onClick={onReset}>
                        Check another site
                    </button>
                )}
            </footer>
        </article>
    );
}
