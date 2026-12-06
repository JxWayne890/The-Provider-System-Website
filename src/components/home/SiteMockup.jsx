import { memo, useLayoutEffect, useRef, useState } from 'react';
import {
    BadgeCheck, Blocks, Bug, Car, Clock, Droplets, Factory, Fence, HardHat, Home, MapPin,
    Phone, ShieldCheck, Snowflake, Sparkles, Star, Trees, TreePine, Truck, Waves, Zap,
} from 'lucide-react';

const ICONS = { BadgeCheck, Blocks, Bug, Car, Droplets, Factory, Fence, HardHat, Home, Snowflake, Sparkles, Trees, TreePine, Truck, Waves, Zap };

const THEMES = {
    bold: { bg: '#0B0B10', panel: '#15151D', text: '#F5F5F7', soft: 'rgba(245,245,247,.62)', line: 'rgba(255,255,255,.09)', head: 'Geist, system-ui, sans-serif', headWeight: 700, track: '-0.045em' },
    clean: { bg: '#FFFFFF', panel: '#F3F5F9', text: '#0E1525', soft: 'rgba(14,21,37,.6)', line: 'rgba(14,21,37,.08)', head: 'Geist, system-ui, sans-serif', headWeight: 600, track: '-0.04em' },
    classic: { bg: '#F5EFE4', panel: '#EBE2D2', text: '#2A2118', soft: 'rgba(42,33,24,.65)', line: 'rgba(42,33,24,.12)', head: '"Instrument Serif", Georgia, serif', headWeight: 400, track: '-0.01em' },
};


function Stars({ value = 5, color, size = 12 }) {
    return (
        <span style={{ display: 'inline-flex', gap: 2 }}>
            {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} size={size} fill={i < Math.round(value) ? color : 'transparent'} color={color} strokeWidth={1.5} />
            ))}
        </span>
    );
}

// Renders a real-looking site at a fixed design width, scaled to fit its box.
function Scaled({ width, height, children, className = '' }) {
    const boxRef = useRef(null);
    const [scale, setScale] = useState(0.4);
    useLayoutEffect(() => {
        const el = boxRef.current;
        if (!el) return undefined;
        const ro = new ResizeObserver(([entry]) => {
            const next = entry.contentRect.width / width;
            setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, [width]);
    return (
        <div ref={boxRef} className={`relative w-full overflow-hidden ${className}`} style={{ height: height * scale, contain: 'layout paint' }}>
            <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
        </div>
    );
}

function SiteMockup({ brief, style = 'bold', variant = 'desktop', buildKey = 0, building = false, empty = false, still = false }) {
    const t = THEMES[style];
    const [c1, c2] = brief.trade.hue;
    const accent = style === 'classic' ? shade(c1, -0.35) : c1;
    const Icon = ICONS[brief.trade.icon] || BadgeCheck;
    const phone = variant === 'phone';
    const W = phone ? 390 : 1280;
    const H = phone ? 820 : 800;
    const reviews = brief.reviews || [];
    const hasReviews = reviews.length > 0;
    const where = brief.city ? `${brief.city}'s` : 'Your town’s';
    const headline = brief.isReal || brief.name !== 'Your Business'
        ? `${where} most trusted ${brief.trade.noun}.`
        : 'Your website, built in seconds.';

    const anim = (i) => (building ? { animation: `mk-in .7s cubic-bezier(.2,.8,.2,1) ${0.15 + i * 0.32}s both` } : undefined);
    const pad = phone ? 22 : 64;

    if (empty) {
        return (
            <Scaled width={W} height={H}>
                <div style={{ width: W, height: H, background: '#07090F' }} className="relative overflow-hidden">
                    <div className="blueprint-field absolute inset-0 opacity-90" />
                    <Wire phone={phone} />
                </div>
            </Scaled>
        );
    }

    return (
        <Scaled width={W} height={H}>
            <div
                key={buildKey}
                style={{ width: W, height: H, background: t.bg, color: t.text, fontFamily: 'Geist, system-ui, sans-serif', transition: 'background .5s, color .5s' }}
                className="relative overflow-hidden"
            >
                {phone && (
                    <div style={{ height: 38, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 28px 0', fontSize: 13, fontWeight: 600, background: t.bg, position: 'relative', zIndex: 2 }}>
                        <span>9:41</span><span style={{ letterSpacing: 2 }}>●●● ▮</span>
                    </div>
                )}
                <div className={building || still ? '' : 'mk-autoscroll'} style={{ '--mk-h': phone ? '-620px' : '-760px' }}>
                    {/* nav */}
                    <div style={{ ...anim(0), display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `${phone ? 16 : 22}px ${pad}px`, borderBottom: `1px solid ${t.line}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ width: phone ? 32 : 38, height: phone ? 32 : 38, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: phone ? 13 : 15, color: '#0B0B10', background: `linear-gradient(135deg, ${c2}, ${c1})` }}>
                                {brief.initials}
                            </span>
                            <span style={{ fontWeight: 700, fontSize: phone ? 15 : 18, letterSpacing: '-0.02em', maxWidth: phone ? 190 : 360, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{brief.name}</span>
                        </div>
                        {phone ? (
                            <span style={{ width: 34, height: 34, borderRadius: 99, display: 'grid', placeItems: 'center', background: accent, color: '#fff' }}><Phone size={15} /></span>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 30, fontSize: 14, color: t.soft, fontWeight: 500 }}>
                                <span>Services</span><span>Reviews</span><span>Service area</span><span>About</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 18px', borderRadius: 99, background: accent, color: '#fff', fontWeight: 700 }}>
                                    <Phone size={14} /> {brief.phone || 'Call now'}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* hero */}
                    <div style={{ ...anim(1), position: 'relative', display: phone ? 'block' : 'grid', gridTemplateColumns: '1.1fr .9fr', gap: 48, padding: `${phone ? 30 : 64}px ${pad}px ${phone ? 28 : 56}px`, alignItems: 'center', overflow: 'hidden' }}>
                        {style === 'bold' && (
                            <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(600px circle at 85% 20%, ${c1}33, transparent 60%)`, pointerEvents: 'none' }} />
                        )}
                        <div style={{ position: 'relative' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 99, border: `1px solid ${t.line}`, background: t.panel, fontSize: phone ? 11 : 13, fontWeight: 600 }}>
                                {brief.rating ? <Stars value={brief.rating} color={style === 'clean' ? '#F5A524' : c1} size={phone ? 10 : 12} /> : <BadgeCheck size={phone ? 12 : 14} color={c1} />}
                                {brief.rating ? `${brief.rating.toFixed(1)} · ${brief.reviewCount} Google reviews` : `${brief.trade.stat[0]}`}
                            </div>
                            <h1 style={{ fontFamily: t.head, fontWeight: t.headWeight, letterSpacing: t.track, fontSize: phone ? 38 : 68, lineHeight: 0.98, margin: `${phone ? 16 : 22}px 0 0` }}>
                                {headline}
                            </h1>
                            <p style={{ fontSize: phone ? 15 : 19, lineHeight: 1.5, color: t.soft, marginTop: phone ? 14 : 20, maxWidth: 520 }}>
                                {brief.trade.promise} {brief.city ? `Proudly serving ${brief.city} and the surrounding area.` : 'Proudly local.'}
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: phone ? 20 : 30 }}>
                                <span style={{ padding: phone ? '13px 18px' : '16px 26px', borderRadius: style === 'classic' ? 6 : 99, background: accent, color: '#fff', fontWeight: 700, fontSize: phone ? 14 : 16, boxShadow: `0 12px 30px -10px ${c1}` }}>
                                    {brief.trade.cta} →
                                </span>
                                {!phone && (
                                    <span style={{ padding: '16px 24px', borderRadius: style === 'classic' ? 6 : 99, border: `1px solid ${t.line}`, fontWeight: 600, fontSize: 16 }}>
                                        {brief.phone ? `Call ${brief.phone}` : 'Call us today'}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div style={{ position: 'relative', marginTop: phone ? 26 : 0, height: phone ? 210 : 380, borderRadius: style === 'classic' ? 8 : 24, overflow: 'hidden', background: brief.photo ? '#111' : `linear-gradient(140deg, ${c1}, ${shade(c1, -0.55)})` }}>
                            {brief.photo ? (
                                <img src={brief.photo} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <>
                                    <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)', backgroundSize: '36px 36px', opacity: 0.5 }} />
                                    <Icon size={phone ? 90 : 170} color="rgba(255,255,255,.92)" strokeWidth={1.1} style={{ position: 'absolute', right: phone ? 24 : 40, bottom: phone ? 20 : 36 }} />
                                    <span style={{ position: 'absolute', left: 20, top: 18, fontFamily: '"Geist Mono", monospace', fontSize: 11, letterSpacing: '.15em', color: 'rgba(255,255,255,.8)' }}>YOUR JOB PHOTOS HERE</span>
                                </>
                            )}
                            <div style={{ position: 'absolute', left: 14, bottom: 14, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 13px', borderRadius: 14, background: 'rgba(10,10,14,.72)', backdropFilter: 'blur(8px)', color: '#fff', fontSize: phone ? 11 : 13, fontWeight: 600 }}>
                                <ShieldCheck size={phone ? 13 : 15} color={c2} /> {brief.trade.stat[1]}
                            </div>
                        </div>
                    </div>

                    {/* services */}
                    <div style={{ ...anim(2), padding: `${phone ? 26 : 50}px ${pad}px`, background: t.panel, borderTop: `1px solid ${t.line}` }}>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase', color: accent }}>What we do</div>
                        <div style={{ fontFamily: t.head, fontWeight: t.headWeight, letterSpacing: t.track, fontSize: phone ? 26 : 40, marginTop: 8 }}>
                            {brief.trade.label} services{brief.city ? ` in ${brief.city}` : ''}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: phone ? '1fr 1fr' : 'repeat(4, 1fr)', gap: phone ? 10 : 16, marginTop: phone ? 16 : 26 }}>
                            {brief.trade.services.map((s) => (
                                <div key={s} style={{ padding: phone ? 14 : 22, borderRadius: style === 'classic' ? 6 : 18, background: t.bg, border: `1px solid ${t.line}` }}>
                                    <span style={{ width: phone ? 30 : 40, height: phone ? 30 : 40, borderRadius: 12, display: 'grid', placeItems: 'center', background: `${c1}22`, color: accent }}>
                                        <Icon size={phone ? 15 : 19} />
                                    </span>
                                    <div style={{ fontWeight: 700, fontSize: phone ? 13 : 16, marginTop: phone ? 10 : 16 }}>{s}</div>
                                    {!phone && <div style={{ fontSize: 13, color: t.soft, marginTop: 6, lineHeight: 1.5 }}>Fast, honest, guaranteed work from a local {brief.trade.noun}.</div>}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* reviews */}
                    <div style={{ ...anim(3), padding: `${phone ? 26 : 50}px ${pad}px` }}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
                            <div style={{ fontFamily: t.head, fontWeight: t.headWeight, letterSpacing: t.track, fontSize: phone ? 26 : 40 }}>
                                {hasReviews ? 'What your customers say' : 'Your Google reviews'}
                            </div>
                            {!phone && brief.rating && (
                                <div style={{ fontSize: 14, color: t.soft }}><b style={{ color: t.text, fontSize: 22 }}>{brief.rating.toFixed(1)}</b> / 5 on Google</div>
                            )}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: phone ? '1fr' : 'repeat(3, 1fr)', gap: 14, marginTop: phone ? 16 : 24 }}>
                            {hasReviews ? reviews.slice(0, phone ? 2 : 3).map((r, i) => (
                                <div key={i} style={{ padding: phone ? 16 : 22, borderRadius: style === 'classic' ? 6 : 18, background: t.panel, border: `1px solid ${t.line}` }}>
                                    <Stars value={r.rating} color={style === 'clean' ? '#F5A524' : c1} />
                                    <p style={{ fontSize: phone ? 13 : 14.5, lineHeight: 1.55, marginTop: 10, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>“{r.text}”</p>
                                    <div style={{ fontSize: 12, color: t.soft, marginTop: 10, fontWeight: 600 }}>— {r.author}</div>
                                </div>
                            )) : [0, 1, 2].slice(0, phone ? 2 : 3).map((i) => (
                                // No invented reviews: an empty slot that shows where their real ones will go.
                                <div key={i} style={{ padding: phone ? 16 : 22, borderRadius: style === 'classic' ? 6 : 18, border: `1.5px dashed ${t.line.replace(/[\d.]+\)$/, '.28)')}`, minHeight: phone ? 96 : 150 }}>
                                    <div style={{ height: 10, width: '38%', borderRadius: 6, background: t.line }} />
                                    <div style={{ height: 9, width: '92%', borderRadius: 6, background: t.line, marginTop: 16 }} />
                                    <div style={{ height: 9, width: '80%', borderRadius: 6, background: t.line, marginTop: 9 }} />
                                    <div style={{ fontFamily: '"Geist Mono", monospace', fontSize: 11, letterSpacing: '.12em', color: t.soft, marginTop: 16 }}>YOUR REVIEWS, PULLED IN</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* area + hours */}
                    <div style={{ ...anim(4), display: 'grid', gridTemplateColumns: phone ? '1fr' : '1.2fr 1fr', gap: 16, padding: `0 ${pad}px ${phone ? 26 : 50}px` }}>
                        <div style={{ position: 'relative', minHeight: phone ? 130 : 210, borderRadius: style === 'classic' ? 6 : 20, overflow: 'hidden', background: style === 'bold' ? '#101722' : '#DDE6EE', border: `1px solid ${t.line}` }}>
                            <div style={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(${t.line} 1px, transparent 1px), linear-gradient(90deg, ${t.line} 1px, transparent 1px)`, backgroundSize: '28px 28px' }} />
                            <div style={{ position: 'absolute', left: '44%', top: '38%', width: phone ? 90 : 140, height: phone ? 90 : 140, borderRadius: 999, background: `${c1}30`, border: `2px solid ${c1}`, transform: 'translate(-50%,-50%)' }} />
                            <MapPin size={phone ? 24 : 30} color={accent} fill={c2} style={{ position: 'absolute', left: '44%', top: '38%', transform: 'translate(-50%,-100%)' }} />
                            <div style={{ position: 'absolute', left: 16, bottom: 14, fontWeight: 700, fontSize: phone ? 13 : 15, color: style === 'bold' ? '#fff' : '#0E1525' }}>
                                Serving {brief.city || 'your area'}{brief.address ? '' : ' & nearby'}
                            </div>
                        </div>
                        <div style={{ padding: phone ? 16 : 24, borderRadius: style === 'classic' ? 6 : 20, background: t.panel, border: `1px solid ${t.line}` }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}><Clock size={16} color={accent} /> Hours</div>
                            <div style={{ marginTop: 10, fontSize: phone ? 12 : 13.5, color: t.soft, lineHeight: 1.85 }}>
                                {(brief.hours?.length ? brief.hours.slice(0, phone ? 3 : 5) : ['Monday–Friday: 7:00 AM – 6:00 PM', 'Saturday: 8:00 AM – 2:00 PM', 'Emergencies: call anytime']).map((h) => (
                                    <div key={h}>{h}</div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* cta band */}
                    <div style={{ ...anim(5), margin: `0 ${pad}px`, padding: phone ? 22 : 40, borderRadius: style === 'classic' ? 6 : 24, background: `linear-gradient(120deg, ${c1}, ${shade(c1, -0.4)})`, color: '#fff', display: phone ? 'block' : 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
                        <div style={{ fontFamily: t.head, fontWeight: t.headWeight, letterSpacing: t.track, fontSize: phone ? 24 : 36, lineHeight: 1.05 }}>Ready when you are.</div>
                        <span style={{ display: 'inline-block', marginTop: phone ? 14 : 0, padding: '14px 22px', borderRadius: 99, background: '#fff', color: '#0B0B10', fontWeight: 700, fontSize: 15 }}>{brief.trade.cta}</span>
                    </div>
                    <div style={{ padding: `${phone ? 22 : 30}px ${pad}px 60px`, fontSize: 12, color: t.soft }}>
                        © {new Date().getFullYear()} {brief.name}{brief.city ? ` · ${brief.city}` : ''}
                    </div>
                </div>

                {phone && (
                    <div style={{ ...anim(6), position: 'absolute', left: 12, right: 12, bottom: 14, display: 'flex', gap: 8 }}>
                        <span style={{ flex: 1, textAlign: 'center', padding: '14px 0', borderRadius: 16, background: accent, color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: `0 10px 30px -8px ${c1}` }}>
                            <Phone size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} />Call now
                        </span>
                        <span style={{ flex: 1, textAlign: 'center', padding: '14px 0', borderRadius: 16, background: t.text, color: t.bg, fontWeight: 700, fontSize: 14 }}>Get a quote</span>
                    </div>
                )}
            </div>
        </Scaled>
    );
}

export function Wire({ phone = false }) {
    const s = 'rgba(140,180,255,.35)';
    return (
        <svg viewBox={phone ? '0 0 390 820' : '0 0 1280 800'} className="absolute inset-0 h-full w-full" fill="none" stroke={s} strokeWidth={phone ? 1.4 : 1.6} strokeDasharray="6 6">
            {phone ? (
                <>
                    <rect x="22" y="20" width="120" height="30" rx="8" />
                    <circle cx="350" cy="35" r="16" />
                    <rect x="22" y="90" width="300" height="40" rx="6" />
                    <rect x="22" y="140" width="240" height="40" rx="6" />
                    <rect x="22" y="200" width="330" height="16" rx="4" />
                    <rect x="22" y="250" width="180" height="46" rx="23" stroke="rgba(255,159,28,.7)" />
                    <rect x="22" y="320" width="346" height="200" rx="18" />
                    <rect x="22" y="545" width="165" height="110" rx="14" />
                    <rect x="203" y="545" width="165" height="110" rx="14" />
                    <rect x="12" y="750" width="366" height="52" rx="16" stroke="rgba(255,159,28,.7)" />
                </>
            ) : (
                <>
                    <rect x="64" y="24" width="200" height="34" rx="8" />
                    <rect x="1010" y="22" width="206" height="40" rx="20" stroke="rgba(255,159,28,.7)" />
                    <rect x="64" y="130" width="560" height="64" rx="8" />
                    <rect x="64" y="206" width="460" height="64" rx="8" />
                    <rect x="64" y="300" width="520" height="18" rx="4" />
                    <rect x="64" y="328" width="420" height="18" rx="4" />
                    <rect x="64" y="390" width="230" height="56" rx="28" stroke="rgba(255,159,28,.7)" />
                    <rect x="700" y="110" width="516" height="380" rx="24" />
                    <line x1="700" y1="110" x2="1216" y2="490" />
                    <line x1="1216" y1="110" x2="700" y2="490" />
                    {[64, 354, 644, 934].map((x) => <rect key={x} x={x} y="560" width="282" height="180" rx="18" />)}
                </>
            )}
        </svg>
    );
}

function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
    const r = f(n >> 16);
    const g = f((n >> 8) & 255);
    const b = f(n & 255);
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export default memo(SiteMockup);
