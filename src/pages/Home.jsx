import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SEO from '../components/SEO';
import AuditForm from '../components/AuditForm';
import { industries, regions } from '../data/siteContent';
import { projects } from '../data/projects';
import { playbooks } from '../data/playbooks';
import './home.css';

/*
 * The homepage is one ScrollForge film (see ~/scrollforge/builds/provider-system/BRIEF.md):
 *   the day (hero) -> the quiet beat -> the clear-out (peak) -> the machine
 * all inside ONE pinned act, so the sticky note left on the clean dash can become the lead card.
 * Then flow acts: proof, index, close. The engine (/scrollforge/scrollforge.js) owns every
 * data-sf-* element; the page-local loop below only drives the note, the card and the stations.
 */

const PHONE_MQ = '(max-aspect-ratio: 4/5)';
const ENGINE_SRC = '/scrollforge/scrollforge.js';

// Act clock (fraction of the pinned film). Keep in step with the data-sf-* attributes below.
const T = {
    noteIn: [0.28, 0.33],
    carry: [0.62, 0.705],
    swap: [0.695, 0.725],
    station0: 0.745,
    stationStep: 0.047,
};

// The dash, console and seat planes are each ONE registered full-frame cutout. Every slice below is
// a copy of one of them, cropped to a region (box = [x, y, w, h] in % of the frame), so the mess can
// leave along different paths. d = 16:9 composition, m = 9:16 phone composition.
const slices = [
    { key: 'dash-a', layer: 'dash', plane: 0.34, d: [22.5, 34, 7.5, 26.5], m: [30.5, 54.5, 8, 14.5],
        tween: 'x 0 -40vw 0.27 0.5 in; y 0 -30vh 0.27 0.5 in; rotate 0 -32 0.27 0.5 in; scale 1 2.3 0.27 0.5 in; opacity 1 0 0.43 0.5' },
    { key: 'dash-b', layer: 'dash', plane: 0.36, d: [30, 34, 16.5, 17], m: [38.5, 54, 22.5, 8.5],
        tween: 'x 0 -14vw 0.29 0.53 in; y 0 -66vh 0.29 0.53 in; rotate 0 16 0.29 0.53 in; scale 1 2.7 0.29 0.53 in; opacity 1 0 0.46 0.53' },
    { key: 'dash-c', layer: 'dash', plane: 0.4, d: [30, 51, 16.5, 9], m: [38.5, 62.5, 22.5, 6.5],
        tween: 'x 0 -34vw 0.315 0.54 in; y 0 22vh 0.315 0.54 in; rotate 0 -44 0.315 0.54 in; scale 1 2.1 0.315 0.54 in; opacity 1 0 0.47 0.54' },
    { key: 'dash-d', layer: 'dash', plane: 0.36, d: [46.5, 36, 20, 20], m: [61, 55.5, 27.5, 12],
        tween: 'x 0 20vw 0.3 0.55 in; y 0 -62vh 0.3 0.55 in; rotate 0 22 0.3 0.55 in; scale 1 2.9 0.3 0.55 in; opacity 1 0 0.47 0.55' },
    { key: 'dash-e', layer: 'dash', plane: 0.34, d: [66.5, 41.5, 16, 13], m: [88.5, 57.5, 11.5, 8.5],
        tween: 'x 0 46vw 0.33 0.56 in; y 0 -22vh 0.33 0.56 in; rotate 0 38 0.33 0.56 in; scale 1 2.3 0.33 0.56 in; opacity 1 0 0.49 0.56' },
    { key: 'clipboard', layer: 'console', plane: 0.82, d: [8.5, 66, 30, 31.5], m: [0.5, 75, 45, 20.5],
        tween: 'x 0 -34vw 0.255 0.43 in; y 0 46vh 0.255 0.43 in; rotate 0 -20 0.255 0.43 in; scale 1 1.55 0.255 0.43 in; opacity 1 0 0.37 0.43' },
    { key: 'cup', layer: 'console', plane: 0.86, d: [38.5, 64.5, 7, 15.5], m: [45.5, 73.5, 13, 14.5],
        tween: 'x 0 -8vw 0.27 0.43 in; y 0 52vh 0.27 0.43 in; rotate 0 34 0.27 0.43 in; scale 1 1.6 0.27 0.43 in; opacity 1 0 0.38 0.43' },
    { key: 'seat', layer: 'seat', plane: 0.92, d: [44.5, 75.5, 35.5, 24.5], m: [54.5, 81.5, 45.5, 18.5],
        tween: 'x 0 30vw 0.26 0.45 in; y 0 44vh 0.26 0.45 in; rotate 0 16 0.26 0.45 in; scale 1 1.45 0.26 0.45 in; opacity 1 0 0.39 0.45' },
];

const layerSrc = {
    plate: { d: '/hero/cab-v1-plate.webp', m: '/hero/cab-v1-m-plate.webp' },
    dash: { d: '/hero/cab-v1-dash.webp', m: '/hero/cab-v1-m-dash.webp' },
    console: { d: '/hero/cab-v1-console.webp', m: '/hero/cab-v1-m-console.webp' },
    seat: { d: '/hero/cab-v1-seat.webp', m: '/hero/cab-v1-m-seat.webp' },
};

const stations = [
    { n: '01', name: 'Website', text: 'Found on Google. Understood in five seconds.', to: '/services/websites' },
    { n: '02', name: 'Lead', text: 'The form or missed call becomes a record, not a sticky note.', to: '/services/lead-generation' },
    { n: '03', name: 'CRM', text: "One view: who, which job, what's next.", to: '/services/crm-jobber-alternatives' },
    { n: '04', name: 'Follow-up', text: 'An answer goes out automatically, then again until they reply.', to: '/services/lead-follow-up' },
    { n: '05', name: 'Booked', text: 'The estimate lands on the calendar.', to: '/services/automation' },
];

// What the sample lead's record holds after each station (sample data, labelled as such).
const leadRecord = [
    ['Found', 'Google, water heater page'],
    ['Record', 'Missed call, Tue 4:12 pm'],
    ['CRM', 'New · water heater · call back'],
    ['Follow-up', 'Text sent 4:13 pm, they replied'],
    ['Booked', 'Estimate, Wed 9:00 am'],
];

// Proof: real client sites (src/data/projects.js), one label schema for every plate.
const proofOrder = [
    ['master-commercial-clean', 'Commercial cleaning', 'San Angelo, Abilene, Lubbock, Midland–Odessa'],
    ['heart-of-texas-outfitters', 'Hunting outfitter', 'Texas'],
    ['weathersbee-electric', 'Industrial electrical', 'San Angelo'],
    ['mansfield-mining', 'Mining & site work', 'Permian Basin'],
    ['roller-rink-usa', 'Skating rink & parties', 'San Angelo'],
    ['total-quality-plumbing', 'Plumbing', 'Abilene'],
    ['abilene-commercial', 'Commercial real estate', 'Abilene'],
];
const proofSites = proofOrder
    .map(([slug, trade, where]) => {
        const project = projects.find((item) => item.slug === slug);
        if (!project) return null;
        const host = new URL(project.liveUrl).hostname.replace(/^www\./, '');
        return { ...project, trade, where, host, built: project.services.slice(0, 3).join(' · ') };
    })
    .filter(Boolean);

const indexGroups = [
    {
        title: 'Services',
        links: [
            ['Websites', '/services/websites'],
            ['Local visibility', '/services/local-seo'],
            ['Lead capture & routing', '/services/lead-generation'],
            ['CRM & lead management', '/services/crm-jobber-alternatives'],
            ['Lead follow-up', '/services/lead-follow-up'],
            ['Automation & integrations', '/services/automation'],
            ['All services', '/services'],
        ],
    },
    {
        title: 'Industries',
        links: [...industries.map((industry) => [industry.name, `/industries/${industry.slug}`]), ['All industries', '/industries']],
    },
    {
        title: 'Texas markets',
        links: [...regions.map((region) => [region.name, `/texas/${region.slug}`]), ['All Texas markets', '/texas']],
    },
    {
        title: 'Reading & work',
        links: [
            ['Playbooks', '/playbooks'],
            ...playbooks.slice(0, 2).map((playbook) => [playbook.title, `/playbooks/${playbook.slug}`]),
            ['Client work', '/work'],
            ['Process', '/process'],
            ['About John', '/about'],
            ['FAQ', '/faq'],
        ],
    },
];

const schemas = [
    {
        '@type': 'Organization',
        '@id': 'https://theprovidersystem.com/#organization',
        name: 'The Provider System',
        url: 'https://theprovidersystem.com',
        founder: { '@type': 'Person', name: 'John W Johnson' },
        email: 'theprovidersystem@gmail.com',
        description:
            'Websites and lead systems for service businesses: the website, lead capture, CRM, follow-up and booking, connected. Based in San Angelo, Texas.',
        areaServed: [
            { '@type': 'City', name: 'San Angelo' },
            { '@type': 'City', name: 'Abilene' },
            { '@type': 'City', name: 'Midland' },
            { '@type': 'City', name: 'Odessa' },
            { '@type': 'City', name: 'Lubbock' },
            { '@type': 'State', name: 'Texas' },
        ],
        knowsAbout: ['service business websites', 'lead capture', 'CRM', 'lead follow-up', 'online booking'],
    },
    {
        '@type': 'WebSite',
        '@id': 'https://theprovidersystem.com/#website',
        url: 'https://theprovidersystem.com',
        name: 'The Provider System',
        publisher: { '@id': 'https://theprovidersystem.com/#organization' },
    },
];

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
const smooth = (value) => value * value * (3 - 2 * value);
const window01 = (p, [a, b]) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;

function Slice({ slice }) {
    const [dx, dy, dw, dh] = slice.d;
    const [mx, my, mw, mh] = slice.m;
    const src = layerSrc[slice.layer];
    return (
        <div
            className={`slice slice--${slice.layer}`}
            data-sf-plane={slice.plane}
            data-sf-tween={slice.tween}
            style={{ '--dx': dx, '--dy': dy, '--dw': dw, '--dh': dh, '--mx': mx, '--my': my, '--mw': mw, '--mh': mh }}
            aria-hidden="true"
        >
            <picture>
                <source media={PHONE_MQ} srcSet={src.m} width="1400" height="2488" />
                <img src={src.d} width="2600" height="1462" alt="" decoding="async" />
            </picture>
        </div>
    );
}

export default function Home() {
    const rootRef = useRef(null);
    const filmRef = useRef(null);
    const cabRef = useRef(null);
    const noteRef = useRef(null);
    const anchorRef = useRef(null);
    const machineRef = useRef(null);
    const exitRef = useRef(null);
    const cardRef = useRef(null);
    const notchRef = useRef(null);
    const trackRef = useRef(null);
    const fillRef = useRef(null);
    const markerRef = useRef(null);
    const location = useLocation();

    // Dark document while the film page is mounted (index.css keys the ground off this class).
    useEffect(() => {
        document.documentElement.classList.add('tps-film');
        return () => document.documentElement.classList.remove('tps-film');
    }, []);

    // Hold the hero planes back until every one of them has decoded, so the scene never assembles piecemeal.
    useEffect(() => {
        const cab = cabRef.current;
        if (!cab) return undefined;
        let cancelled = false;
        const images = Array.from(cab.querySelectorAll('img'));
        const reveal = () => !cancelled && cab.classList.add('is-ready');
        const fallback = window.setTimeout(reveal, 3500);
        Promise.all(images.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))).then(reveal);
        return () => {
            cancelled = true;
            window.clearTimeout(fallback);
        };
    }, []);

    // Mount the engine on this page only; destroy it on the way out (client-side navigation safe).
    useEffect(() => {
        // The script tag is added even while prerendering, so the static homepage starts loading the engine early.
        let script = document.querySelector(`script[src="${ENGINE_SRC}"]`);
        if (!script && !window.ScrollForge) {
            script = document.createElement('script');
            script.src = ENGINE_SRC;
            script.defer = true;
            document.head.appendChild(script);
        }
        if (window.__TPS_PRERENDER__) return undefined;
        let api = null;
        let cancelled = false;
        const mount = () => {
            if (cancelled || api || !rootRef.current || !window.ScrollForge) return;
            api = window.ScrollForge.mount(rootRef.current);
            rootRef.current.classList.add('is-live');
            window.dispatchEvent(new Event('tps:film-ready'));
        };
        if (window.ScrollForge) mount();
        else script?.addEventListener('load', mount);
        return () => {
            cancelled = true;
            script?.removeEventListener('load', mount);
            api?.destroy();
            api = null;
            rootRef.current?.classList.remove('is-live');
        };
    }, []);

    // Page-local signature move: the sticky note, the lead card and the five stations.
    useEffect(() => {
        if (window.__TPS_PRERENDER__) return undefined;
        const film = filmRef.current;
        const note = noteRef.current;
        const anchor = anchorRef.current;
        const machine = machineRef.current;
        const card = cardRef.current;
        const notch = notchRef.current;
        const track = trackRef.current;
        const fill = fillRef.current;
        const marker = markerRef.current;
        const exit = exitRef.current;
        if (!film || !note || !anchor || !machine || !card || !track) return undefined;

        const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
        const verticalMQ = window.matchMedia('(max-width: 760px)');
        let geo = null;
        let raf = 0;
        let lastActive = null;
        const stationEls = Array.from(machine.querySelectorAll('.station'));
        const rowEls = Array.from(card.querySelectorAll('.lead-card__row'));
        const rail = track.querySelector('.rail');

        const measure = () => {
            const tr = track.getBoundingClientRect();
            const nodes = Array.from(track.querySelectorAll('.station__node')).map((node) => {
                const r = node.getBoundingClientRect();
                return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
            });
            geo = { nodes, width: tr.width, cardW: card.offsetWidth, vertical: verticalMQ.matches };
            // short screens: when the machine needs the room, the exit line steps aside for it
            const machineTop = machine.getBoundingClientRect().top;
            geo.clash = exit ? exit.getBoundingClientRect().bottom > machineTop - 8 : false;
            // the vertical rail runs node 1 to node 5; its length depends on the wrapped station text
            if (rail) rail.style.height = geo.vertical && nodes.length === 5 ? `${Math.round(nodes[4].y - nodes[0].y)}px` : '';
        };

        const tick = () => {
            raf = requestAnimationFrame(tick);
            const rect = film.getBoundingClientRect();
            const vh = window.innerHeight;
            if (rect.bottom < -vh || rect.top > vh * 1.5) return;
            if (!geo) measure();
            const reduce = reduceMQ.matches;
            const p = clamp01(-rect.top / Math.max(1, rect.height - vh));

            // the note: fades in under the flying paper, waits on the clean dash, then flies to the card
            const noteIn = smooth(window01(p, T.noteIn));
            const noteOut = 1 - smooth(window01(p, reduce ? [0.64, 0.69] : [0.705, 0.73]));
            note.style.opacity = (noteIn * noteOut).toFixed(3);
            const k = reduce ? 0 : smooth(window01(p, T.carry));
            if (k > 0) {
                const a = anchor.getBoundingClientRect();
                const c = card.getBoundingClientRect();
                const camera = a.width / Math.max(1, anchor.offsetWidth);
                const ax = a.left + a.width / 2;
                const ay = a.top + a.height / 2;
                const cx = c.left + c.width / 2;
                const cy = c.top + c.height / 2;
                const lift = Math.sin(Math.min(1, k * 1.6) * Math.PI) * -0.04 * vh;
                const size = lerp(1, (c.height * 0.82) / Math.max(1, a.width), k);
                note.style.transform = `translate3d(${(((cx - ax) * k) / camera).toFixed(2)}px, ${((((cy - ay) * k) + lift) / camera).toFixed(2)}px, 0) rotate(${lerp(-4, 0, k).toFixed(2)}deg) scale(${size.toFixed(4)})`;
                note.classList.add('is-lifted');
            } else {
                note.style.transform = 'rotate(-4deg)';
                note.classList.remove('is-lifted');
            }
            if (exit) exit.style.opacity = geo.clash ? (1 - smooth(window01(p, [0.655, 0.685]))).toFixed(3) : '';
            card.style.opacity = smooth(window01(p, reduce ? [0.67, 0.71] : T.swap)).toFixed(3);

            // the stations
            const seg = (p - T.station0) / T.stationStep;
            const active = p < T.station0 ? -1 : Math.min(4, Math.floor(seg));
            const within = active < 0 ? 0 : seg - active;
            const u = active < 0 ? 0 : active >= 4 ? 4 : active + (reduce ? 0 : smooth(clamp01((within - 0.62) / 0.38)));
            if (active !== lastActive) {
                lastActive = active;
                machine.setAttribute('data-active', String(active));
                stationEls.forEach((el, i) => {
                    el.classList.toggle('is-on', i <= active);
                    el.classList.toggle('is-current', i === active);
                });
                rowEls.forEach((el, i) => el.classList.toggle('is-in', i <= active));
            }
            const { nodes } = geo;
            if (nodes.length === 5) {
                const i0 = Math.floor(u);
                const i1 = Math.min(4, i0 + 1);
                const f = u - i0;
                if (geo.vertical) {
                    const y = lerp(nodes[i0].y, nodes[i1].y, f);
                    if (marker) marker.style.transform = `translate3d(0, ${(y - nodes[0].y).toFixed(2)}px, 0)`;
                    if (fill) fill.style.transform = `scaleY(${((y - nodes[0].y) / Math.max(1, nodes[4].y - nodes[0].y)).toFixed(4)})`;
                    card.style.transform = '';
                } else {
                    const x = lerp(nodes[i0].x, nodes[i1].x, f);
                    const half = geo.cardW / 2;
                    const center = reduce ? geo.width / 2 : Math.min(geo.width - half, Math.max(half, x));
                    card.style.transform = `translate3d(${(center - half).toFixed(2)}px, 0, 0)`;
                    if (notch) notch.style.transform = `translate3d(${(x - center).toFixed(2)}px, 0, 0)`;
                    if (fill) fill.style.transform = `scaleX(${((x - nodes[0].x) / Math.max(1, nodes[4].x - nodes[0].x)).toFixed(4)})`;
                    if (marker) marker.style.transform = `translate3d(${(x - nodes[0].x).toFixed(2)}px, 0, 0)`;
                }
            }
        };

        let resizeTimer = 0;
        const onResize = () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => { geo = null; }, 140);
        };
        const onReady = () => { geo = null; };
        window.addEventListener('resize', onResize);
        window.addEventListener('tps:film-ready', onReady);
        document.fonts?.ready.then(onReady);
        raf = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(raf);
            window.clearTimeout(resizeTimer);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('tps:film-ready', onReady);
        };
    }, []);

    // /#audit (the nav and footer CTA) lands on the close, even from another page.
    useEffect(() => {
        if (location.hash !== '#audit') return undefined;
        let tries = 0;
        let timer = 0;
        const go = () => {
            const target = document.getElementById('audit');
            const live = rootRef.current?.classList.contains('is-live') || window.__TPS_PRERENDER__;
            if (target && (live || tries > 20)) {
                target.scrollIntoView({ behavior: 'instant', block: 'start' });
                return;
            }
            tries += 1;
            timer = window.setTimeout(go, 100);
        };
        timer = window.setTimeout(go, 60);
        return () => window.clearTimeout(timer);
    }, [location.hash, location.key]);

    // A station link focused from the keyboard scrolls the film to the moment that station is lit.
    const focusStation = (index) => {
        const film = filmRef.current;
        if (!film) return;
        requestAnimationFrame(() => {
            const rect = film.getBoundingClientRect();
            const travel = rect.height - window.innerHeight;
            if (travel <= 0) return;
            const p = T.station0 + T.stationStep * index + T.stationStep * 0.3;
            window.scrollTo({ top: Math.round(window.scrollY + rect.top + travel * p), behavior: 'instant' });
        });
    };

    return (
        <main ref={rootRef} className="tps-home">
            <SEO
                title="Websites & Lead Systems for Texas Service Businesses"
                description="The Provider System builds websites and lead systems for service businesses: the website, lead capture, CRM, follow-up and booking, connected. Based in San Angelo, Texas."
                url="/"
                schemas={schemas}
            />

            {/* ACTS 1-4: the day, the quiet beat, the clear-out, the machine (one pinned film) */}
            <section
                id="the-day"
                ref={filmRef}
                className="film"
                data-sf-act="pin"
                data-sf-span="8.6"
                data-sf-span-reduced="5"
                data-sf-label="the day / quiet / clear-out / machine"
                aria-labelledby="hero-title"
            >
                <div data-sf-stage className="film__stage">
                    <div
                        ref={cabRef}
                        className="cab"
                        data-sf-depth="14"
                        data-sf-anchor="58% 36%"
                        data-sf-tween="scale 1 1.03 0 0.26 linear; scale 1 1.1 0.26 0.62 in-out"
                        aria-hidden="true"
                    >
                        <div className="cab__frame">
                            <picture>
                                <source media={PHONE_MQ} srcSet={layerSrc.plate.m} width="1400" height="2488" />
                                <img
                                    className="cab__plate"
                                    src={layerSrc.plate.d}
                                    width="2600"
                                    height="1462"
                                    alt=""
                                    fetchPriority="high"
                                    data-sf-plane="0.05"
                                    data-sf-tween="brightness 0.9 1.06 0.3 0.6"
                                />
                            </picture>
                            <div className="grade grade--dusk" data-sf-tween="opacity 0 1 0.09 0.22; opacity 1 0 0.27 0.44" />
                            <div className="grade grade--warm" data-sf-tween="opacity 0 1 0.3 0.6" />
                            <div className="grade grade--night" data-sf-tween="opacity 0 1 0.61 0.7" />
                            <div ref={anchorRef} className="note-box note-anchor" />
                            <div ref={noteRef} className="note-box note" style={{ opacity: 0 }}>
                                <span className="note__face">
                                    <span className="note__line">Call back:</span>
                                    <span className="note__line">water heater,</span>
                                    <span className="note__line">Abilene</span>
                                </span>
                            </div>
                            {slices.map((slice) => (
                                <Slice key={slice.key} slice={slice} />
                            ))}
                        </div>
                    </div>

                    <div className="film__scrim" data-sf-tween="opacity 1 0.6 0.3 0.6" aria-hidden="true" />
                    <div className="film__floor" data-sf-tween="opacity 0 1 0.6 0.72" aria-hidden="true" />

                    <div className="hero-copy" data-sf-cue="0 0.12 0 0.05" data-sf-tween="y 0 -7vh 0 0.12">
                        <p className="hero-copy__eyebrow">Websites · CRM · Follow-up · Booking for service businesses</p>
                        <h1 id="hero-title" className="hero-copy__title">
                            <span>Good at the work.</span> <span>Buried in everything else.</span>
                        </h1>
                        <p className="hero-copy__sub">
                            The Provider System builds the website, lead capture, CRM, follow-up and booking that
                            keep your business running while you&apos;re on the job.
                        </p>
                    </div>

                    <div className="quiet film__late">
                        <p className="quiet__line" data-sf-cue="0.11 0.27 0.03 0.035">
                            Somewhere in that pile is a homeowner who called once, on Tuesday.
                        </p>
                        <p className="quiet__line quiet__line--second" data-sf-cue="0.165 0.27 0.03 0.035">
                            They hired whoever called back first.
                        </p>
                    </div>

                    <div ref={exitRef} className="exit film__late">
                        <h2 className="exit__title" data-sf-cue="0.47 1 0.05 0">
                            Same day. One machine.
                        </h2>
                        <p className="exit__sub" data-sf-cue="0.5 0.72 0.04 0.04">
                            Every call, form and estimate lands in one place, gets an answer, and ends up on the calendar.
                        </p>
                    </div>

                    <div
                        ref={machineRef}
                        className="machine film__late"
                        data-sf-cue="0.68 1 0.03 0"
                        data-sf-rise="0"
                        data-active="-1"
                    >
                        <div className="machine__inner">
                            <div className="machine__cardzone">
                                <article ref={cardRef} className="lead-card" aria-labelledby="lead-card-title" style={{ opacity: 0 }}>
                                    <p className="lead-card__label">Sample lead</p>
                                    <h3 id="lead-card-title" className="lead-card__name">Water heater, Abilene</h3>
                                    <p className="lead-card__meta">Called Tue 4:12 pm. Nobody picked up.</p>
                                    <dl className="lead-card__rows">
                                        {leadRecord.map(([label, value], index) => (
                                            <div key={label} className="lead-card__row" data-i={index}>
                                                <dt>{label}</dt>
                                                <dd>{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <span ref={notchRef} className="lead-card__notch" aria-hidden="true" />
                                </article>
                            </div>
                            <div ref={trackRef} className="machine__track">
                                <span className="rail" aria-hidden="true">
                                    <span ref={fillRef} className="rail__fill" />
                                    <span ref={markerRef} className="rail__marker" />
                                </span>
                                <ol className="stations" aria-label="How one lead moves through the system">
                                    {stations.map((station, index) => (
                                        <li key={station.n} className="station" data-i={index}>
                                            <span className="station__node" aria-hidden="true" />
                                            <Link
                                                to={station.to}
                                                className="station__link"
                                                onFocus={() => focusStation(index)}
                                            >
                                                <span className="station__n">{station.n}</span>
                                                <span className="station__name">{station.name}</span>
                                            </Link>
                                            <p className="station__text">{station.text}</p>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ACT 5: proof */}
            <section className="proof" data-sf-act="flow" aria-labelledby="proof-title">
                <div className="proof__head">
                    <h2 id="proof-title" className="proof__title">Businesses already running on it.</h2>
                    <Link to="/work" className="proof__all">All client work</Link>
                </div>
                <ol className="plates">
                    {proofSites.map((site, index) => (
                        <li key={site.slug} className={`plate plate--${index + 1}`} data-sf-in data-sf-stagger="70">
                            <a
                                className="plate__shot"
                                href={site.liveUrl}
                                target="_blank"
                                rel="noopener"
                                tabIndex="-1"
                                aria-hidden="true"
                            >
                                <img
                                    src={`/home/work/${site.slug}-v1.webp`}
                                    width="1100"
                                    height="688"
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    data-sf-tilt="3"
                                />
                            </a>
                            <div className="plate__caption">
                                <span className="plate__n">{String(index + 1).padStart(2, '0')}</span>
                                <h3 className="plate__name">{site.client}</h3>
                                <dl className="plate__facts">
                                    <div>
                                        <dt>Trade</dt>
                                        <dd>{site.trade}</dd>
                                    </div>
                                    <div>
                                        <dt>Where</dt>
                                        <dd>{site.where}</dd>
                                    </div>
                                    <div>
                                        <dt>Built</dt>
                                        <dd>{site.built}</dd>
                                    </div>
                                </dl>
                                <p className="plate__links">
                                    <a href={site.liveUrl} target="_blank" rel="noopener">
                                        {site.host}
                                        <span className="sr-only"> (live site, opens in a new tab)</span>
                                    </a>
                                    <Link to={`/work/${site.slug}`}>
                                        Case study<span className="sr-only">: {site.client}</span>
                                    </Link>
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            {/* ACT 6a: the index (keeps the internal links Google already knows) */}
            <section className="index" data-sf-act="flow" aria-labelledby="index-title">
                <div className="index__inner">
                    <h2 id="index-title" className="index__title">Index</h2>
                    <p className="index__lede">Every service, industry and Texas market, written up in full.</p>
                    <div className="index__cols">
                        {indexGroups.map((group) => (
                            <nav key={group.title} className="index__group" aria-label={group.title}>
                                <h3 className="index__head">{group.title}</h3>
                                <ul>
                                    {group.links.map(([label, to]) => (
                                        <li key={to}>
                                            <Link to={to} className="index__link">
                                                <span className="index__label">{label}</span>
                                                <span className="index__leader" aria-hidden="true" />
                                                <span className="index__path">{to}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        ))}
                    </div>
                </div>
            </section>

            {/* ACT 6b: the close */}
            <section id="audit" className="close" data-sf-act="flow" aria-labelledby="audit-title">
                <div className="close__inner">
                    <h2 id="audit-title" className="close__title">Find out where your leads are leaking.</h2>
                    <p className="close__text">
                        Send your website. You&apos;ll get a short recorded walkthrough of where your site and
                        follow-up are losing jobs, and what to fix first. Free.
                    </p>
                    <AuditForm />
                </div>
            </section>
        </main>
    );
}
