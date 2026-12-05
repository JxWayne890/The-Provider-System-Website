import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Phone, X } from 'lucide-react';
import Logo from './Logo';
import { serviceGroups, services } from '../data/siteContent';
import { cn } from '../lib/cn';

const primaryNav = [
    { label: 'Work', to: '/work' },
    { label: 'Industries', to: '/industries' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'Playbooks', to: '/playbooks' },
    { label: 'About', to: '/about' },
];

const menuGroups = serviceGroups.filter((group) => ['visibility', 'operations'].includes(group.id));

export default function Navbar() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [servicesOpen, setServicesOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [hidden, setHidden] = useState(false);
    const location = useLocation();
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const lastY = useRef(0);

    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            setScrolled(y > 24);
            setHidden(y > 400 && y > lastY.current + 4);
            if (y < lastY.current - 4 || y < 400) setHidden(false);
            lastY.current = y;
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Close menus when the route changes (render-phase reset, no effect needed).
    const [path, setPath] = useState(location.pathname);
    if (path !== location.pathname) {
        setPath(location.pathname);
        setServicesOpen(false);
        setMobileOpen(false);
    }

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') { setServicesOpen(false); setMobileOpen(false); } };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (!mobileOpen) return undefined;
        const prev = document.activeElement;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        const dialog = dialogRef.current;
        const trap = (e) => {
            if (e.key !== 'Tab' || !dialog) return;
            const f = dialog.querySelectorAll('a[href], button:not([disabled])');
            if (!f.length) return;
            if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        };
        dialog?.addEventListener('keydown', trap);
        return () => { document.body.style.overflow = ''; dialog?.removeEventListener('keydown', trap); prev?.focus?.(); };
    }, [mobileOpen]);

    const isActive = (to) => location.pathname === to || location.pathname.startsWith(`${to}/`);

    return (
        <header
            className={cn('fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 sm:px-5 sm:pt-4', hidden && !mobileOpen && '-translate-y-[130%]')}
        >
            <nav
                aria-label="Primary navigation"
                className={cn(
                    'mx-auto flex h-[4.25rem] max-w-[96rem] items-center justify-between rounded-full border pl-5 pr-2 transition-all duration-500 sm:pl-6',
                    scrolled ? 'border-white/10 bg-ink/70 shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur-2xl' : 'border-transparent bg-transparent'
                )}
            >
                <Link to="/" aria-label="The Provider System home" className="-my-2 origin-left scale-[0.85] sm:scale-90">
                    <Logo compact />
                </Link>

                <div className="hidden items-center gap-0.5 lg:flex">
                    <div className="relative" onMouseLeave={() => setServicesOpen(false)}>
                        <button
                            type="button"
                            onClick={() => setServicesOpen((o) => !o)}
                            onMouseEnter={() => setServicesOpen(true)}
                            aria-expanded={servicesOpen}
                            aria-controls="services-menu"
                            className={cn('flex h-10 items-center gap-1 rounded-full px-4 text-sm text-bone/75 transition hover:text-bone', isActive('/services') && 'text-bone')}
                        >
                            Services <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', servicesOpen && 'rotate-180')} aria-hidden="true" />
                        </button>
                        <div
                            id="services-menu"
                            className={cn(
                                'absolute left-1/2 top-full w-[44rem] -translate-x-1/2 pt-3 transition-all duration-300',
                                servicesOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
                            )}
                        >
                            <div className="grid grid-cols-2 gap-2 rounded-3xl border border-white/10 bg-coal/95 p-3 shadow-lift backdrop-blur-2xl">
                                {menuGroups.map((group) => (
                                    <div key={group.id} className="rounded-2xl bg-white/[0.03] p-4">
                                        <p className="mb-2 font-data text-[0.62rem] uppercase tracking-[0.18em] text-fog">{group.name}</p>
                                        {group.serviceSlugs.map((slug) => {
                                            const s = services.find((x) => x.slug === slug);
                                            return s ? (
                                                <Link key={slug} to={`/services/${slug}`} className="block rounded-xl px-3 py-2 text-sm text-bone/85 transition hover:bg-white/[0.06] hover:text-sun">
                                                    {s.shortName}
                                                </Link>
                                            ) : null;
                                        })}
                                    </div>
                                ))}
                                <Link to="/services" className="col-span-2 flex items-center justify-between rounded-2xl bg-sun/10 px-5 py-3.5 text-sm font-medium text-flare transition hover:bg-sun/20">
                                    Every service we build <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </div>
                    {primaryNav.map((item) => (
                        <Link
                            key={item.to}
                            to={item.to}
                            aria-current={isActive(item.to) ? 'page' : undefined}
                            className={cn('relative flex h-10 items-center rounded-full px-4 text-sm text-bone/75 transition hover:text-bone', isActive(item.to) && 'text-bone')}
                        >
                            {item.label}
                            {isActive(item.to) && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-sun" />}
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <a href="tel:+13252495191" className="hidden h-11 items-center gap-2 rounded-full px-4 text-sm text-bone/75 transition hover:text-bone xl:flex" aria-label="Call The Provider System at 325 249 5191">
                        <Phone className="h-4 w-4 text-sun" aria-hidden="true" /> (325) 249-5191
                    </a>
                    <Link to="/start" className="button-primary hidden !min-h-11 sm:inline-flex">
                        Free preview <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        className="flex h-11 items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 text-sm text-bone lg:hidden"
                        aria-label="Open navigation"
                        aria-expanded={mobileOpen}
                    >
                        <span className="grid gap-1" aria-hidden="true">
                            <span className="block h-px w-4 bg-bone" />
                            <span className="block h-px w-4 bg-bone" />
                        </span>
                        Menu
                    </button>
                </div>
            </nav>

            {mobileOpen && (
                <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Navigation menu" className="fixed inset-0 z-[60] overflow-y-auto bg-ink lg:hidden">
                    <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-ember/20 blur-[120px]" aria-hidden="true" />
                    <div className="relative flex items-center justify-between px-6 py-5">
                        <Link to="/" aria-label="The Provider System home" className="origin-left scale-90"><Logo compact /></Link>
                        <button ref={closeRef} type="button" onClick={() => setMobileOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/12" aria-label="Close navigation">
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="relative px-6 pb-12 pt-6">
                        <ul className="grid gap-1">
                            {[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, ...primaryNav].map((item, i) => (
                                <li key={item.to} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                                    <Link to={item.to} className="flex items-baseline gap-4 py-2 font-heading text-4xl font-semibold tracking-[-0.05em] text-bone">
                                        <span className="font-data text-xs text-sun">0{i + 1}</span>{item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Link to="/start" className="button-primary mt-10 w-full !min-h-14">Get my free preview</Link>
                        <a href="tel:+13252495191" className="button-secondary mt-3 w-full !min-h-14"><Phone className="h-4 w-4" /> (325) 249-5191</a>
                    </div>
                </div>
            )}
        </header>
    );
}
