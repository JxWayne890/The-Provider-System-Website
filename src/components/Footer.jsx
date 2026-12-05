import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { industries } from '../data/siteContent';

const serviceLinks = [
    ['Websites', '/services/websites'],
    ['Local SEO', '/services/local-seo'],
    ['Lead generation', '/services/lead-generation'],
    ['CRM & job operations', '/services/crm-jobber-alternatives'],
    ['Lead follow-up', '/services/lead-follow-up'],
    ['AI receptionist', '/services/ai-receptionist'],
    ['Automation', '/services/automation'],
];

const companyLinks = [
    ['Work', '/work'],
    ['Pricing', '/pricing'],
    ['Process', '/process'],
    ['About', '/about'],
    ['Playbooks', '/playbooks'],
    ['FAQ', '/faq'],
    ['Free preview', '/start'],
];

const marketLinks = [
    ['San Angelo', '/texas/san-angelo-concho-valley'],
    ['Abilene', '/texas/abilene-big-country'],
    ['Midland–Odessa', '/texas/midland-odessa'],
    ['Lubbock', '/texas/lubbock'],
    ['All of Texas', '/texas'],
];

function Column({ title, links }) {
    return (
        <div>
            <h3 className="mb-5 font-data text-[0.65rem] uppercase tracking-[0.22em] text-fog">{title}</h3>
            <ul className="space-y-3">
                {links.map(([label, to]) => (
                    <li key={to}>
                        <Link to={to} className="text-sm text-bone/70 transition hover:text-sun">{label}</Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function Footer() {
    return (
        <footer className="relative overflow-hidden border-t border-white/[0.06] bg-ink pt-20">
            <div className="wide-shell">
                <div className="grid gap-12 pb-16 lg:grid-cols-[1.3fr_repeat(4,0.7fr)]">
                    <div>
                        <Logo className="mb-7" />
                        <p className="max-w-sm text-fog">
                            Custom websites for service businesses, built in San Angelo, Texas. Made to rank on Google and make your phone ring.
                        </p>
                        <div className="mt-7 flex flex-col items-start gap-3">
                            <Link to="/start" className="button-primary">
                                Get my free preview <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <a href="tel:+13252495191" className="inline-flex items-center gap-2 text-sm text-bone/80 hover:text-sun" aria-label="Call The Provider System at 325 249 5191">
                                <Phone className="h-4 w-4" aria-hidden="true" /> (325) 249-5191
                            </a>
                            <a href="mailto:theprovidersystem@gmail.com" className="inline-flex items-center gap-2 text-sm text-bone/80 hover:text-sun">
                                <Mail className="h-4 w-4" aria-hidden="true" /> theprovidersystem@gmail.com
                            </a>
                        </div>
                    </div>
                    <Column title="Services" links={serviceLinks} />
                    <Column title="Industries" links={industries.map((i) => [i.name, `/industries/${i.slug}`])} />
                    <Column title="Texas" links={marketLinks} />
                    <Column title="Company" links={companyLinks} />
                </div>
            </div>

            {/* giant wordmark */}
            <div className="pointer-events-none select-none overflow-hidden" aria-hidden="true">
                <p className="chrome-text -mb-[0.18em] whitespace-nowrap text-center font-heading text-[17vw] font-semibold leading-none tracking-[-0.07em] opacity-[0.16]">
                    Provider System
                </p>
            </div>

            <div className="border-t border-white/[0.06]">
                <div className="wide-shell flex flex-col gap-4 py-7 text-xs text-fog md:flex-row md:items-center md:justify-between">
                    <p>&copy; {new Date().getFullYear()} The Provider System · San Angelo, Texas</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                        <Link to="/privacy-policy" className="hover:text-bone">Privacy</Link>
                        <Link to="/sms-consent" className="hover:text-bone">SMS communications</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
