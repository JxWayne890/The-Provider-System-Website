import { Link } from 'react-router-dom';
import { ArrowRight, Check, Wrench } from 'lucide-react';
import { carePlan, packages } from '../data/pricing';
import { cn } from '../lib/cn';

export function PricingCards() {
    return (
        <div className="grid gap-6 lg:grid-cols-3">
            {packages.map((pkg) => (
                <article
                    key={pkg.key}
                    className={cn(
                        'relative flex flex-col rounded-[2rem] border p-8',
                        pkg.featured
                            ? 'border-sun bg-primary text-white shadow-lift lg:-mt-4 lg:pb-12'
                            : 'border-primary/10 bg-white text-primary shadow-card'
                    )}
                >
                    {pkg.featured && (
                        <span className="absolute -top-3 left-8 rounded-full bg-sun px-3 py-1 font-data text-[0.62rem] font-bold uppercase tracking-[0.16em] text-primary">
                            Most popular
                        </span>
                    )}
                    <h3 className="font-heading text-2xl font-semibold tracking-[-0.03em]">{pkg.name}</h3>
                    <p className="mt-6 flex items-baseline gap-2">
                        <span className="font-heading text-5xl font-semibold tracking-[-0.05em]">{pkg.price}</span>
                        <span className={cn('text-sm font-semibold', pkg.featured ? 'text-white/65' : 'text-muted')}>
                            {pkg.priceNote}
                        </span>
                    </p>
                    <p className={cn('mt-4 text-sm leading-6', pkg.featured ? 'text-white/75' : 'text-muted')}>
                        {pkg.bestFor}
                    </p>
                    <ul className="mt-7 flex-1 space-y-3">
                        {pkg.includes.map((item) => (
                            <li key={item} className="flex items-start gap-3 text-sm font-semibold leading-6">
                                <Check
                                    className={cn('mt-0.5 h-5 w-5 flex-none', pkg.featured ? 'text-sun' : 'text-teal')}
                                    aria-hidden="true"
                                />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <Link
                        to={`/start?package=${pkg.key}`}
                        className={cn('mt-8 w-full', pkg.featured ? 'button-primary' : 'button-secondary')}
                    >
                        Start with a free preview
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </article>
            ))}
        </div>
    );
}

export function CarePlanCard() {
    return (
        <div className="mt-8 grid gap-6 rounded-[2rem] border border-primary/10 bg-white p-8 shadow-card md:grid-cols-[auto_1fr_1fr] md:items-start">
            <Wrench className="h-8 w-8 text-accent" aria-hidden="true" />
            <div>
                <h3 className="font-heading text-2xl font-semibold tracking-[-0.03em] text-primary">
                    {carePlan.name} <span className="text-accent">{carePlan.price}</span>
                    <span className="ml-2 text-sm font-semibold text-muted">{carePlan.priceNote}</span>
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted">
                    Keep your site healthy after launch. Free for the first month with any one-time build and
                    included with Site on a Plan.
                </p>
            </div>
            <div className="grid gap-x-6 gap-y-2 text-sm font-semibold text-primary sm:grid-cols-2">
                {carePlan.includes.map((item) => (
                    <span key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 flex-none text-teal" aria-hidden="true" />
                        {item}
                    </span>
                ))}
                <span className="text-xs font-medium leading-5 text-muted sm:col-span-2">
                    Not included: {carePlan.notIncluded.join(', ').toLowerCase()}.
                </span>
            </div>
        </div>
    );
}
