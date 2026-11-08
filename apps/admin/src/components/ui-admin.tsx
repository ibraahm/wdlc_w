import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

// ── Shared primitives ─────────────────────────────────────────────────────────
// One definition per control so every screen gets the same navy/gold styling,
// instead of each component re-typing its own Tailwind strings.

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-ivory hover:bg-navy-mid',
  secondary: 'border border-smoke bg-white text-navy hover:border-gold hover:text-navy',
  ghost: 'text-gray-600 hover:bg-gray-100 hover:text-navy',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
};
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${extra}`.trim();
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
}: { href: string; variant?: ButtonVariant; size?: ButtonSize; className?: string; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant, size, className)}>{children}</Link>;
}

type BadgeTone = 'neutral' | 'navy' | 'gold' | 'success' | 'warning' | 'danger';
const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-gray-100 text-gray-600',
  navy: 'bg-blue-50 text-navy',
  gold: 'bg-gold/10 text-[#8a6508]',
  success: 'bg-green-50 text-green-800',
  warning: 'bg-amber-50 text-amber-800',
  danger: 'bg-red-50 text-red-700',
};

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE_TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Card-framed table with the standard header row. Pass rows as children. */
export function Table({ columns, children }: { columns: { label: string; align?: 'left' | 'right' }[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-smoke">
        <thead>
          <tr className="bg-ivory">
            {columns.map((c) => (
              <th
                key={c.label}
                scope="col"
                className={`px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 ${c.align === 'right' ? 'text-right' : 'text-left'}`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-smoke/70">{children}</tbody>
      </table>
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-gray-200/70 ${className}`} aria-hidden="true" />;
}

export function HeaderSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  );
}

export function CardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-smoke bg-white shadow-sm">
      <div className="flex gap-4 border-b border-smoke bg-ivory px-6 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-smoke px-6 py-4 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ListPageSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-6">
      <HeaderSkeleton />
      <TableSkeleton rows={rows} cols={cols} />
    </div>
  );
}

export function EmptyState({
  icon = 'i',
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon?: string;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-smoke bg-white px-6 py-14 text-center shadow-sm">
      <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gold/10 text-sm font-black uppercase tracking-wider text-gold" aria-hidden="true">
        {icon}
      </div>
      <h3 className="text-base font-bold text-navy">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-charcoal/60">{description}</p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-5 rounded-lg bg-navy px-4 py-2 text-sm font-bold text-ivory hover:bg-navy-mid"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
