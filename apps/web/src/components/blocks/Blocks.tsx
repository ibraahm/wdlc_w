import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type {
  Block, CardItem, CardsWidget, LinkButton, SectionBlock, SectionLayout, TextStyle, Widget,
} from '@wdlc/shared/pages/blocks';
import { fillTokens } from '@wdlc/shared/pages/tokens';

// Draws a page builder document with the site's own components and classes
// (the same markup as components/ui.tsx), so a page made in the console looks
// like one written in code. No 'use client' and nothing server-only: pages
// render it on the server, and the builder's canvas renders it in the browser.
//
// Fields documented as HTML in packages/shared/src/pages/blocks.ts are set
// with dangerouslySetInnerHTML; the API cleans them when a page is saved and
// again when it is read.

type Context = {
  /** Dynamic values for {{name}} in text. */
  values: Record<string, string>;
  /** The coded parts a document may place, by module key. */
  modules: Record<string, ReactNode>;
  /** In the builder: every block and widget is marked so it can be picked, and a missing module shows a box. */
  editing: boolean;
};

const EXTERNAL = /^https?:\/\//i;

// Attributes of a block's or widget's own element. `data-block` is what the
// builder's canvas looks for; it is only written there.
function marks(node: { id: string; anchor?: string }, ctx: Context) {
  return { id: node.anchor || undefined, ...(ctx.editing ? { 'data-block': node.id } : {}) };
}

const hideClass = (hideOn?: 'mobile' | 'desktop') => (hideOn === 'mobile' ? 'max-md:hidden' : hideOn === 'desktop' ? 'md:hidden' : '');
const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ') || undefined;

function Anchor({ href, className, newTab, children }: { href: string; className?: string; newTab?: boolean; children: ReactNode }) {
  if (!href) return <span className={className}>{children}</span>;
  if (href.startsWith('/')) return <Link href={href} className={className} target={newTab ? '_blank' : undefined}>{children}</Link>;
  const blank = newTab || EXTERNAL.test(href);
  return <a href={href} className={className} target={blank ? '_blank' : undefined} rel={blank ? 'noopener noreferrer' : undefined}>{children}</a>;
}

function Buttons({ items, ctx }: { items: LinkButton[]; ctx: Context }) {
  return (
    <>
      {items.filter((b) => b.label).map((b, i) => (
        <Anchor key={i} href={fillTokens(b.href ?? '', ctx.values)} newTab={b.newTab} className={cx('button', b.style === 'secondary' && 'button-secondary')}>
          {fillTokens(b.label, ctx.values)}
        </Anchor>
      ))}
    </>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow"><span /><p>{children}</p></div>;
}

function Heading({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="section-heading">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

function MissingModule({ name }: { name: string }) {
  return (
    <div className="callout" style={{ margin: '16px 0' }}>
      <strong>{name}</strong> is a part of the site built in code. It shows on the page itself.
    </div>
  );
}

// ── Widgets ──────────────────────────────────────────────────────────────────

const TEXT_CLASS: Record<TextStyle, string> = {
  prose: 'prose-content',
  body: 'copy',
  compact: 'copy text-[0.9375rem]',
  large: 'copy text-lg',
  lead: 'rich-lead',
  small: 'rich-small',
};

// Written out in full: Tailwind only generates the classes it finds as text.
const CARD_GRID: Record<NonNullable<CardsWidget['columns']>, Record<'usual' | 'one' | 'full', string>> = {
  1: { usual: 'grid gap-5', one: 'grid gap-5', full: 'grid gap-5' },
  2: { usual: 'grid gap-5 sm:grid-cols-2', one: 'grid gap-5 lg:grid-cols-2', full: 'grid gap-5 sm:grid-cols-2' },
  3: { usual: 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3', one: 'grid gap-5 lg:grid-cols-3', full: 'grid gap-5 md:grid-cols-3' },
  4: { usual: 'grid gap-5 sm:grid-cols-2 lg:grid-cols-4', one: 'grid gap-5 lg:grid-cols-4', full: 'grid gap-5 md:grid-cols-4' },
};

function CardView({ item, level: H, ctx }: { item: CardItem; level: 'h2' | 'h3'; ctx: Context }) {
  const t = (s: string) => fillTokens(s, ctx.values);
  const html = (s: string) => ({ __html: fillTokens(s, ctx.values, { html: true }) });
  const href = item.href ? t(item.href) : '';
  const link = href ? item.link ?? 'card' : undefined;
  const id = item.anchor || undefined;
  const title = <H>{t(item.title)}</H>;

  if (link === 'card' || link === 'plain') {
    return (
      <Anchor href={href} className="card">
        {id && <span id={id} />}
        {title}
        {item.html && <div className="card-body" dangerouslySetInnerHTML={html(item.html)} />}
        {link === 'card' && <div className="card-more">{item.linkLabel ? t(item.linkLabel) : 'Learn more'} →</div>}
      </Anchor>
    );
  }
  const isButton = link === 'button' || link === 'button-secondary';
  return (
    <div className="card" id={id}>
      {title}
      {isButton ? (
        // The stylesheet sets a card body's last block at the bottom of the card: the button.
        <div className="card-body">
          {item.html && <div dangerouslySetInnerHTML={html(item.html)} />}
          <div>
            <Anchor href={href} className={cx('button', link === 'button-secondary' && 'button-secondary')}>{t(item.linkLabel || 'Learn more')}</Anchor>
          </div>
        </div>
      ) : (
        item.html && <div className="card-body" dangerouslySetInnerHTML={html(item.html)} />
      )}
      {item.note && <div className="mt-4"><div className="callout" dangerouslySetInnerHTML={html(item.note)} /></div>}
      {link === 'text' && <Anchor href={href} className="link link-row mt-2">{t(item.linkLabel || 'Learn more')} →</Anchor>}
    </div>
  );
}

function WidgetView({ widget: w, ctx }: { widget: Widget; ctx: Context }) {
  const t = (s?: string) => fillTokens(s ?? '', ctx.values);
  const html = (s?: string) => ({ __html: fillTokens(s ?? '', ctx.values, { html: true }) });

  switch (w.type) {
    case 'heading':
      return w.level === 'h3' ? (
        <>
          {w.eyebrow && <Eyebrow>{t(w.eyebrow)}</Eyebrow>}
          <h3>{t(w.text)}</h3>
          {w.subtitle && <p className="copy mt-2">{t(w.subtitle)}</p>}
        </>
      ) : (
        <Heading eyebrow={w.eyebrow && t(w.eyebrow)} title={t(w.text)} subtitle={w.subtitle && t(w.subtitle)} />
      );
    case 'text':
      return <div className={TEXT_CLASS[w.style ?? 'body'] ?? TEXT_CLASS.body} dangerouslySetInnerHTML={html(w.html)} />;
    case 'cards':
      return (
        <div className={(CARD_GRID[w.columns ?? 3] ?? CARD_GRID[3])[w.tablet ?? 'usual']}>
          {(w.items ?? []).map((item, i) => <CardView key={i} item={item} level={w.level ?? 'h3'} ctx={ctx} />)}
        </div>
      );
    case 'callout':
      return <div className={cx('callout', w.variant !== 'info' && `callout-${w.variant ?? 'gold'}`)} dangerouslySetInnerHTML={html(w.html)} />;
    case 'checklist':
      return (
        <ul className="checks">
          {(w.items ?? []).map((item, i) => <li key={i} dangerouslySetInnerHTML={html(item)} />)}
        </ul>
      );
    case 'steps':
      return (
        <div className={cx('steps', w.columns && 'steps-cols')}>
          {(w.items ?? []).map((item, i) => (
            <article key={i}>
              <span>0{i + 1}</span>
              <p><strong className="sub-title">{t(item.title)}</strong></p>
              {item.body && <p dangerouslySetInnerHTML={html(item.body)} />}
            </article>
          ))}
        </div>
      );
    case 'accordion':
      return (
        <div className="accordion">
          {(w.items ?? []).map((item, i) => (
            <details key={i}>
              <summary>{t(item.q)}</summary>
              <div dangerouslySetInnerHTML={html(item.a)} />
            </details>
          ))}
        </div>
      );
    case 'facts':
      if (w.layout === 'pairs') {
        return (
          <dl className="grid gap-6 md:grid-cols-2">
            {(w.rows ?? []).map((row, i) => (
              <div key={i}>
                <dt className="sub-title">{t(row.label)}</dt>
                <dd className="copy mt-1" dangerouslySetInnerHTML={html(row.value)} />
              </div>
            ))}
          </dl>
        );
      }
      return (
        <dl className="facts">
          {(w.rows ?? []).map((row, i) => (
            <div key={i}>
              <dt>{t(row.label)}</dt>
              <dd dangerouslySetInnerHTML={html(row.value)} />
            </div>
          ))}
        </dl>
      );
    case 'quote':
      return (
        <div className="grid max-w-5xl gap-10 md:grid-cols-2">
          {(w.items ?? []).map((item, i) => (
            <figure key={i}>
              {item.label && <p className="kicker">{t(item.label)}</p>}
              <blockquote className="statement">{t(item.text)}</blockquote>
            </figure>
          ))}
        </div>
      );
    case 'panel': {
      const H = w.level ?? 'h3';
      return (
        <div className="card">
          {w.label && <p className="kicker">{t(w.label)}</p>}
          {w.title && <H className="text-[1.625rem]">{t(w.title)}</H>}
          {w.html && <div className={cx('copy', w.title && 'mt-2')} dangerouslySetInnerHTML={html(w.html)} />}
          {w.items && w.items.length > 0 && (
            <ul className="checks">
              {w.items.map((item, i) => <li key={i} dangerouslySetInnerHTML={html(item)} />)}
            </ul>
          )}
          {w.button?.label && <div className="mt-6"><Buttons items={[w.button]} ctx={ctx} /></div>}
        </div>
      );
    }
    case 'buttons':
      return <div className="flex flex-wrap gap-3"><Buttons items={w.items ?? []} ctx={ctx} /></div>;
    case 'image': {
      if (!w.src) return ctx.editing ? <div className="callout">Give this image an address.</div> : null;
      // eslint-disable-next-line @next/next/no-img-element -- an address typed in the console, on any host
      const img = <img src={t(w.src)} alt={t(w.alt)} loading="lazy" decoding="async" className="block h-auto max-w-full rounded" />;
      return (
        <figure>
          {w.href ? <Anchor href={t(w.href)}>{img}</Anchor> : img}
          {w.caption && <figcaption className="rich-small mt-2">{t(w.caption)}</figcaption>}
        </figure>
      );
    }
    case 'divider':
      return <hr style={{ borderTop: '1px solid var(--line)' }} />;
    case 'module':
      return <>{ctx.modules[w.module] ?? (ctx.editing ? <MissingModule name={w.module} /> : null)}</>;
    default:
      return null;
  }
}

/** Space above a widget that does not set its own: none under a section-style heading, which carries its own. */
function defaultSpace(previous: Widget | undefined): number {
  if (!previous) return 0;
  if (previous.type === 'heading') return previous.level === 'h3' ? 12 : 0;
  return 24;
}

function Column({ widgets, ctx }: { widgets: Widget[]; ctx: Context }) {
  return (
    <>
      {widgets.map((w, i) => {
        const space = w.space ?? defaultSpace(widgets[i - 1]);
        const style: CSSProperties | undefined = space ? { marginTop: space } : undefined;
        return (
          <div key={w.id} {...marks(w, ctx)} className={cx(w.width === 'narrow' && 'narrow', w.width === 'small' && 'max-w-md', hideClass(w.hideOn))} style={style}>
            <WidgetView widget={w} ctx={ctx} />
          </div>
        );
      })}
    </>
  );
}

// ── Blocks ───────────────────────────────────────────────────────────────────

const GRID: Record<Exclude<SectionLayout, 'one' | 'split'>, string> = {
  two: 'lg:grid-cols-2',
  three: 'lg:grid-cols-3',
  four: 'sm:grid-cols-2 lg:grid-cols-4',
  aside: 'items-start lg:grid-cols-[minmax(0,1fr)_360px]',
};

function SectionView({ block: b, ctx }: { block: SectionBlock; ctx: Context }) {
  const t = (s?: string) => (s ? fillTokens(s, ctx.values) : undefined);
  const layout = b.layout ?? 'one';
  const heading = b.title ? <Heading eyebrow={t(b.eyebrow)} title={t(b.title)!} subtitle={t(b.subtitle)} /> : null;
  const columns = b.columns ?? [];

  let body: ReactNode;
  if (layout === 'one') {
    body = <>{heading}<Column widgets={columns[0] ?? []} ctx={ctx} /></>;
  } else if (layout === 'split') {
    body = <div className="split">{heading ?? <div />}<div><Column widgets={columns[0] ?? []} ctx={ctx} /></div></div>;
  } else {
    body = (
      <>
        {heading}
        <div className={`grid ${b.gap === 'normal' ? 'gap-5' : layout === 'aside' ? 'gap-10' : 'gap-12'} ${GRID[layout]}`}>
          {columns.map((widgets, i) => <div key={i} className="min-w-0"><Column widgets={widgets} ctx={ctx} /></div>)}
        </div>
      </>
    );
  }
  return (
    <section {...marks(b, ctx)} className={cx('page-section', b.background === 'muted' && 'page-section-muted', hideClass(b.hideOn))}>
      <div className="shell">{body}</div>
    </section>
  );
}

function BlockView({ block: b, ctx }: { block: Block; ctx: Context }) {
  const t = (s?: string) => fillTokens(s ?? '', ctx.values);
  switch (b.type) {
    case 'hero':
      return (
        <section {...marks(b, ctx)} className={cx('page-hero', hideClass(b.hideOn))}>
          <div className="shell">
            {b.eyebrow && <Eyebrow>{t(b.eyebrow)}</Eyebrow>}
            <h1>{t(b.title)}</h1>
            {b.subtitle && <p>{t(b.subtitle)}</p>}
            {b.buttons && b.buttons.length > 0 && <div className="button-row"><Buttons items={b.buttons} ctx={ctx} /></div>}
          </div>
        </section>
      );
    case 'section':
      return <SectionView block={b} ctx={ctx} />;
    case 'cta':
      return (
        <section {...marks(b, ctx)} className={cx('on-dark cta-band', hideClass(b.hideOn))}>
          <div className="shell">
            <h2>{t(b.heading)}</h2>
            {b.subtext && <p>{t(b.subtext)}</p>}
            {b.buttons && b.buttons.length > 0 && <div className="button-row"><Buttons items={b.buttons} ctx={ctx} /></div>}
          </div>
        </section>
      );
    case 'stats': {
      const items = b.items ?? [];
      return (
        <div {...marks(b, ctx)} className={cx('stat-strip', hideClass(b.hideOn))} style={{ '--stat-cols': items.length || 1 } as CSSProperties}>
          <div className="shell">
            {items.map((s, i) => (
              <div key={i}>
                <div className="stat-value">{t(s.value)}</div>
                <div className="stat-label">{t(s.label)}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'module': {
      const node = ctx.modules[b.module] ?? (ctx.editing ? <div className="shell"><MissingModule name={b.module} /></div> : null);
      // The builder needs one element to pick the module by. The page itself
      // gets the module bare, so its sections sit beside their neighbours as
      // the stylesheet's sibling rules expect.
      return ctx.editing ? <div {...marks(b, ctx)} data-module="">{node}</div> : <>{node}</>;
    }
    default:
      return null;
  }
}

export default function Blocks({ blocks, values, modules = {}, editing = false }: {
  blocks: Block[];
  values: Record<string, string>;
  modules?: Record<string, ReactNode>;
  editing?: boolean;
}) {
  const ctx: Context = { values, modules, editing };
  return <>{blocks.map((b) => <BlockView key={b.id} block={b} ctx={ctx} />)}</>;
}
