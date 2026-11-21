import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { formatDate } from '@/lib/format';
import type { SiteRoute } from '@/lib/routes';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`shell ${className}`}>{children}</div>;
}

// "Effective date" line for legal / policy pages, from the route's maintained
// date in lib/routes.ts. Never renders an auto-generated year.
export function EffectiveDate({ route, className = '' }: { route: SiteRoute; className?: string }) {
  if (!route.effectiveDate) return null;
  return (
    <p className={`meta ${className}`}>
      <time>Effective date: {formatDate(route.effectiveDate)}</time>
    </p>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span />
      <p>{children}</p>
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="shell">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {children && <div className="button-row">{children}</div>}
      </div>
    </section>
  );
}

export function Section({
  children,
  className = '',
  muted = false,
  id,
}: {
  children: ReactNode;
  className?: string;
  muted?: boolean;
  /** Optional anchor target so in-page navigation can link to the section. */
  id?: string;
}) {
  return (
    <section id={id} className={`page-section ${muted ? 'page-section-muted ' : ''}${className}`}>
      <div className="shell">{children}</div>
    </section>
  );
}

type BtnProps = { href: string; children: ReactNode; external?: boolean; className?: string };

function LinkButton({ secondary, href, children, external, className = '' }: BtnProps & { secondary?: boolean }) {
  const cls = `button ${secondary ? 'button-secondary ' : ''}${className}`;
  return external ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{children}</a>
  ) : (
    <Link href={href} className={cls}>{children}</Link>
  );
}

/** The page's main action: solid navy on light, gold on navy. */
export function ButtonPrimary(props: BtnProps) {
  return <LinkButton {...props} />;
}

/** A second action beside a primary one: outlined. */
export function ButtonSecondary(props: BtnProps) {
  return <LinkButton secondary {...props} />;
}

export function SectionHeading({
  title,
  children,
  subtitle,
  eyebrow,
}: {
  title?: string;
  children?: ReactNode;
  subtitle?: string;
  eyebrow?: string;
}) {
  return (
    <div className="section-heading">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2>{title ?? children}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

export function Card({
  title,
  children,
  href,
  heading: Heading = 'h3',
}: {
  title: string;
  children?: ReactNode;
  href?: string;
  /** 'h2' where no section heading comes between the cards and the page's h1; looks the same. */
  heading?: 'h2' | 'h3';
}) {
  const inner = (
    <>
      <Heading>{title}</Heading>
      {children && <div className="card-body">{children}</div>}
      {href && <div className="card-more">Learn more →</div>}
    </>
  );
  return href ? <Link href={href} className="card">{inner}</Link> : <div className="card">{inner}</div>;
}

export function Callout({ children, variant = 'gold' }: { children: ReactNode; variant?: 'gold' | 'info' | 'warning' }) {
  return <div className={`callout${variant === 'info' ? '' : ` callout-${variant}`}`}>{children}</div>;
}

export function Checklist({ items }: { items: ReactNode[] }) {
  return (
    <ul className="checks">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

/** Numbered steps; `columns` sets three across on wide screens. */
export function Steps({ items, columns = false }: { items: { title: string; body?: ReactNode }[]; columns?: boolean }) {
  return (
    <div className={`steps${columns ? ' steps-cols' : ''}`}>
      {items.map((item, i) => (
        <article key={i}>
          <span>0{i + 1}</span>
          <p><strong className="sub-title">{item.title}</strong></p>
          {item.body && <p>{item.body}</p>}
        </article>
      ))}
    </div>
  );
}

export function StatStrip({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <div className="stat-strip" style={{ '--stat-cols': stats.length } as CSSProperties}>
      <div className="shell">
        {stats.map((s, i) => (
          <div key={i}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Accordion({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="accordion">
      {items.map((item, i) => (
        <details key={i}>
          <summary>{item.q}</summary>
          <div>{item.a}</div>
        </details>
      ))}
    </div>
  );
}

export function FactTable({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="facts">
      {rows.map((row, i) => (
        <div key={i}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CtaBand({
  heading,
  subtext,
  children,
}: {
  heading: string;
  subtext?: string;
  children?: ReactNode;
}) {
  return (
    <section className="on-dark cta-band">
      <div className="shell">
        <h2>{heading}</h2>
        {subtext && <p>{subtext}</p>}
        {children && <div className="button-row">{children}</div>}
      </div>
    </section>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      <ol>
        {items.map((item, i) => (
          <li key={i} aria-current={item.href ? undefined : 'page'}>
            {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="prose-content">{children}</div>;
}
