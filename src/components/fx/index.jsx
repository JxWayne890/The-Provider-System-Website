import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useInView(options = { threshold: 0.2 }, once = true) {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        if (typeof IntersectionObserver === 'undefined') { setInView(true); return undefined; }
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setInView(true);
                if (once) io.disconnect();
            } else if (!once) setInView(false);
        }, options);
        io.observe(el);
        return () => io.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return [ref, inView];
}

/** Fades/lifts children in when scrolled into view. */
export function Reveal({ as = 'div', delay = 0, className = '', children, ...rest }) {
    const Tag = as;
    const [ref, inView] = useInView({ threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    return (
        <Tag
            ref={ref}
            className={cn('transition-[opacity,transform,filter] duration-[900ms] ease-[cubic-bezier(.2,.75,.2,1)]', inView ? 'translate-y-0 opacity-100 blur-0' : 'translate-y-8 opacity-0 blur-[3px]', className)}
            style={{ transitionDelay: `${delay}ms` }}
            {...rest}
        >
            {children}
        </Tag>
    );
}

/** Heading whose words rise one after another. */
export function SplitWords({ text, className = '', wordClassName = '', delay = 0 }) {
    const [ref, inView] = useInView({ threshold: 0.3 });
    return (
        <span ref={ref} className={className} aria-label={text}>
            {text.split(' ').map((w, i) => (
                <span key={`${w}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden="true">
                    <span
                        className={cn('inline-block transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)]', inView ? 'translate-y-0' : 'translate-y-[110%]', wordClassName)}
                        style={{ transitionDelay: `${delay + i * 55}ms` }}
                    >
                        {w}&nbsp;
                    </span>
                </span>
            ))}
        </span>
    );
}

/** Pulls toward the cursor a little. */
export function Magnetic({ children, strength = 0.28, className = '' }) {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || reduced() || window.matchMedia('(pointer: coarse)').matches) return undefined;
        const move = (e) => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - (r.left + r.width / 2)) * strength;
            const y = (e.clientY - (r.top + r.height / 2)) * strength;
            el.style.transform = `translate(${x}px, ${y}px)`;
        };
        const leave = () => { el.style.transform = ''; };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    }, [strength]);
    return <span ref={ref} className={cn('inline-block transition-transform duration-300 ease-out', className)}>{children}</span>;
}

export function CountUp({ to, duration = 1600, prefix = '', suffix = '', decimals = 0 }) {
    const [ref, inView] = useInView({ threshold: 0.5 });
    const [value, setValue] = useState(0);
    useEffect(() => {
        if (!inView) return undefined;
        let raf;
        const start = performance.now();
        const span = reduced() ? 1 : duration;
        const tick = (now) => {
            const t = Math.min(1, (now - start) / span);
            setValue(to * (1 - Math.pow(1 - t, 4)));
            if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [inView, to, duration]);
    return <span ref={ref}>{prefix}{value.toFixed(decimals)}{suffix}</span>;
}

/** 0→1 progress of an element scrolling through the viewport (for sticky scenes). */
export function useScrollProgress() {
    const ref = useRef(null);
    const [p, setP] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        let raf = 0;
        const update = () => {
            raf = 0;
            const r = el.getBoundingClientRect();
            const total = r.height - window.innerHeight;
            const next = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
            // only re-render when the change is visible (≈ 400 steps across the scene)
            setP((prev) => (Math.abs(prev - next) < 0.0025 && next !== 0 && next !== 1 ? prev : next));
        };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
    }, []);
    return [ref, p];
}

/** map p from [a,b] to [0,1], clamped */
export const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** Card that tilts toward the pointer. */
export function Tilt({ children, className = '', max = 8 }) {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el || reduced() || window.matchMedia('(pointer: coarse)').matches) return undefined;
        const move = (e) => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            el.style.transform = `perspective(1200px) rotateY(${px * max}deg) rotateX(${-py * max}deg)`;
            el.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
            el.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
        };
        const leave = () => { el.style.transform = ''; };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    }, [max]);
    return <div ref={ref} className={cn('transition-transform duration-300 ease-out will-change-transform', className)}>{children}</div>;
}
