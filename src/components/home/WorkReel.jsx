import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { projects } from '../../data/projects';

const ORDER = [
    'total-quality-plumbing',
    'master-commercial-clean',
    'heart-of-texas-outfitters',
    'weathersbee-electric',
    'mansfield-mining',
    'adrians-custom-services',
    'roller-rink-usa',
    'arki-design-studio',
    'the-offer-hero',
    'flowos',
];

const reel = ORDER.map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);

const Card = memo(function Card({ project, index }) {
    return (
        <article className="group relative w-[84vw] flex-none snap-center sm:w-[30rem] lg:w-[40rem]">
            <div className="relative overflow-visible">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-white/10 bg-coal shadow-lift transition duration-700 group-hover:-translate-y-1 group-hover:border-white/20">
                    <img
                        src={`/images/projects/posters/${project.slug}.webp`}
                        alt={`${project.client} website homepage`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition duration-[1.4s] ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-80" />
                    <span className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 font-data text-[0.65rem] tracking-[0.16em] text-bone">
                        {String(index + 1).padStart(2, '0')} / {String(reel.length).padStart(2, '0')}
                    </span>
                </div>
                <div className="absolute -bottom-6 -right-3 w-[22%] overflow-hidden rounded-[1.1rem] border-[5px] border-[#0B0D14] bg-coal shadow-lift transition duration-700 group-hover:-translate-y-3 group-hover:rotate-[-3deg] sm:-right-5">
                    <img src={`/images/projects/posters/${project.slug}-phone.webp`} alt="" loading="lazy" decoding="async" className="aspect-[393/850] w-full object-cover object-top" />
                </div>
            </div>
            <div className="mt-9 flex items-start justify-between gap-6 pr-2">
                <div>
                    <h3 className="font-heading text-2xl font-semibold tracking-[-0.03em] text-bone">{project.client}</h3>
                    <p className="mt-1 text-sm text-fog">{project.category} · {project.location}</p>
                </div>
                <div className="flex flex-none gap-2">
                    <Link to={`/work/${project.slug}`} className="rounded-full border border-white/12 px-4 py-2 text-sm text-bone transition hover:border-white/30">
                        Case study
                    </Link>
                    <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit the live ${project.client} website`}
                        className="grid h-10 w-10 place-items-center rounded-full bg-bone text-ink transition hover:bg-sun"
                    >
                        <ArrowUpRight className="h-4 w-4" />
                    </a>
                </div>
            </div>
        </article>
    );
});

export default function WorkReel() {
    const ref = useRef(null);
    const trackRef = useRef(null);
    const [distance, setDistance] = useState(0);

    // Move the reel straight from the scroll position: no React re-render per frame.
    useEffect(() => {
        const section = ref.current;
        const track = trackRef.current;
        if (!section || !track || !distance) return undefined;
        let raf = 0;
        let last = -1;
        const update = () => {
            raf = 0;
            const r = section.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            const total = r.height - window.innerHeight;
            const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
            const x = Math.round(-p * distance);
            if (x !== last) { track.style.transform = `translate3d(${x}px,0,0)`; last = x; }
        };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
    }, [distance]);

    useLayoutEffect(() => {
        const el = trackRef.current;
        if (!el) return undefined;
        const measure = () => { const d = Math.max(0, el.scrollWidth - window.innerWidth + 64); setDistance((prev) => (Math.abs(prev - d) < 2 ? prev : d)); };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        window.addEventListener('resize', measure);
        return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
    }, []);

    const header = (
        <div className="wide-shell flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
                <p className="eyebrow">Real sites. Real businesses. Live right now.</p>
                <h2 id="work-title" className="section-title mt-5 max-w-3xl text-bone">
                    Don’t take our word for it. <span className="serif text-fog">Click one.</span>
                </h2>
            </div>
            <Link to="/work" className="button-secondary self-start md:self-auto">
                All work <ArrowUpRight className="h-4 w-4" />
            </Link>
        </div>
    );

    return (
        <section aria-labelledby="work-title" className="bg-ink">
            {/* desktop: vertical scroll drives a horizontal reel */}
            <div ref={ref} className="relative hidden lg:block" style={{ height: `calc(100vh + ${Math.round(distance * 0.6)}px)` }}>
                <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-14 overflow-hidden">
                    {header}
                    <div ref={trackRef} className="flex gap-16 pl-12 will-change-transform">
                        {reel.map((project, i) => <Card key={project.slug} project={project} index={i} />)}
                        <div className="w-12 flex-none" />
                    </div>
                </div>
            </div>

            {/* mobile/tablet: swipe */}
            <div className="py-24 lg:hidden">
                {header}
                <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-10 sm:px-8">
                    {reel.map((project, i) => <Card key={project.slug} project={project} index={i} />)}
                </div>
            </div>
        </section>
    );
}
