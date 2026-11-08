import { Fragment, type ReactNode } from 'react';
import sanitizeHtml from 'sanitize-html';
import { PageHero, Section, Callout, CtaBand, ButtonOnDark, ButtonPrimary } from '@/components/ui';
import NetworkMap from '@/components/NetworkMap';
import RemittanceFact from '@/components/RemittanceFact';
import { getCmsNetworkCountries } from '@/lib/cms';

const HEADING_ALLOW: sanitizeHtml.IOptions = {
  allowedTags: ['br', 'em', 'strong', 'b', 'i', 'span'],
  allowedAttributes: {},
};
const RICHTEXT_ALLOW: sanitizeHtml.IOptions = {
  allowedTags: ['br', 'em', 'strong', 'b', 'i', 'span', 'p', 'ul', 'ol', 'li', 'a', 'h2', 'h3', 'h4'],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['https', 'http', 'mailto'],
};
const sh = (html: string, opts: sanitizeHtml.IOptions) => sanitizeHtml(html, opts);

// Supports both Puck format ({ content: [...], root: {} }) and legacy format ([{ type, data }])
type LegacyBlock = { type: string; data: Record<string, unknown> };
type PuckBlock = { type: string; props: Record<string, unknown> };
type PuckData = { content: PuckBlock[]; root: { props: Record<string, unknown> } };

function normalise(raw: unknown): { type: string; props: Record<string, unknown> }[] {
  if (!raw) return [];
  if (typeof raw === 'object' && !Array.isArray(raw) && 'content' in (raw as object)) {
    return ((raw as PuckData).content ?? []);
  }
  if (Array.isArray(raw)) {
    return (raw as LegacyBlock[]).map((b) => ({ type: b.type, props: b.data ?? {} }));
  }
  return [];
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const lines = (v: unknown): string[] => str(v).split('\n').map((l) => l.trim()).filter(Boolean);

// ── Self-contained design CSS for the home page sections ──────────────────────
// Rendered once per page. Content is visible by default (no JS-gated reveal) so
// the page is never blank, and there are no per-section font/script reloads.
const HOME_CSS = `
.wdl-blocks { --navy:#0B1F3A; --navy-deep:#081729; --gold:#C9A84C; --gold-light:#DFC278; --gold-dark:#A8872E; --ivory:#FAFAF7; --ivory-dark:#E8E6DF; --line:rgba(11,31,58,.10); --text-mid:#4a4a4a; --text-light:#888; --font-heading:var(--display); --font-body:var(--body); --gutter:clamp(20px,5vw,48px); --section-y:clamp(64px,9vw,120px); --container-max:1320px; font-family:var(--font-body); width:100%; overflow-x:clip; }
.wdl-blocks * { box-sizing:border-box; }
.wdl-blocks a { text-decoration:none; }
.wdl-blocks img { max-width:100%; }
.wdl-blocks .wdl-container { width:100%; max-width:var(--container-max,1320px); margin:0 auto; padding:0 var(--gutter); }

/* ── Per-section design options (set via data-* on .wdl-sec wrapper) ───────── */
.wdl-blocks .wdl-sec { width:100%; }
/* Width: controls the inner content container for any block that uses --container-max */
.wdl-blocks .wdl-sec[data-width="boxed"] { --container-max:1080px; }
.wdl-blocks .wdl-sec[data-width="wide"]  { --container-max:1320px; }
.wdl-blocks .wdl-sec[data-width="full"]  { --container-max:100%; }
/* Vertical spacing override (home sections read --section-y) */
.wdl-blocks .wdl-sec[data-py="none"]     { --section-y:0; }
.wdl-blocks .wdl-sec[data-py="compact"]  { --section-y:clamp(36px,5vw,56px); }
.wdl-blocks .wdl-sec[data-py="normal"]   { --section-y:clamp(64px,9vw,120px); }
.wdl-blocks .wdl-sec[data-py="spacious"] { --section-y:clamp(96px,13vw,180px); }
.wdl-blocks .wdl-sec[data-py] > section, .wdl-blocks .wdl-sec[data-py] > div { padding-top:var(--section-y); padding-bottom:var(--section-y); }
/* Background override - neutralises the block's own background so the wrapper shows */
.wdl-blocks .wdl-sec[data-bg] > section, .wdl-blocks .wdl-sec[data-bg] > div { background:transparent; }
.wdl-blocks .wdl-sec[data-bg="white"]    { background:#fff; }
.wdl-blocks .wdl-sec[data-bg="ivory"]    { background:var(--ivory); }
.wdl-blocks .wdl-sec[data-bg="navy"]     { background:radial-gradient(120% 140% at 0% 0%,#10294a 0%,var(--navy) 45%,var(--navy-deep) 100%); }
.wdl-blocks .wdl-sec[data-bg="navy"] .wdl-headline, .wdl-blocks .wdl-sec[data-bg="navy"] .wdl-why-title { color:#fff; }
.wdl-blocks .wdl-sec[data-bg="navy"] .wdl-body-text, .wdl-blocks .wdl-sec[data-bg="navy"] .wdl-why-desc { color:rgba(255,255,255,.78); }
.wdl-blocks .wdl-sec[data-bg="navy"] .wdl-headline em { color:var(--gold-light); }
/* Text alignment */
.wdl-blocks .wdl-sec[data-align="center"] { text-align:center; }
.wdl-blocks .wdl-sec[data-align="center"] .wdl-body-text { margin-left:auto; margin-right:auto; }
.wdl-blocks .wdl-sec[data-align="center"] .wdl-hero-actions, .wdl-blocks .wdl-sec[data-align="center"] .wdl-hero-stats, .wdl-blocks .wdl-sec[data-align="center"] .wdl-hero-eyebrow { justify-content:center; }
.wdl-blocks .wdl-em em, .wdl-blocks h1 em, .wdl-blocks h2 em { color:var(--gold-dark); font-style:italic; }
.wdl-blocks .wdl-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:15px 34px; border-radius:4px; font-size:14px; font-weight:500; letter-spacing:.04em; transition:all .3s cubic-bezier(.4,0,.2,1); white-space:nowrap; }
.wdl-blocks .wdl-btn-primary { background:var(--navy); color:var(--ivory); }
.wdl-blocks .wdl-btn-primary:hover { background:var(--navy-deep); transform:translateY(-1px); box-shadow:0 8px 24px rgba(11,31,58,.25); }
.wdl-blocks .wdl-sec[data-bg="navy"] .wdl-btn-primary, .wdl-blocks .wdl-agent .wdl-btn-primary { background:var(--gold); color:var(--navy); }
.wdl-blocks .wdl-btn-outline { border:1.5px solid var(--navy); color:var(--navy); background:transparent; }
.wdl-blocks .wdl-btn-outline:hover { background:var(--navy); color:var(--ivory); transform:translateY(-1px); }
.wdl-blocks .wdl-label { display:block; margin-bottom:14px; color:var(--gold-dark); font-size:12px; font-weight:600; letter-spacing:.16em; text-transform:uppercase; }
.wdl-blocks .wdl-headline { margin:0 0 24px; color:var(--navy); font-family:var(--font-heading); font-size:clamp(34px,4.4vw,56px); font-weight:400; line-height:1.12; letter-spacing:-.005em; }
.wdl-blocks .wdl-body-text { margin:0 0 16px; color:var(--text-mid); font-size:clamp(15px,1.3vw,17px); line-height:1.78; max-width:62ch; }

/* Hero - full-bleed; top padding clears the fixed utility bar (34px) + header (72px) */
.wdl-hero { position:relative; min-height:calc(100vh - 106px); display:flex; align-items:center; overflow:hidden; background:linear-gradient(120deg,#fff 0%,#f6f4ee 100%); }
.wdl-hero-bg { position:absolute; inset:0; background-size:cover; background-position:center; }
.wdl-hero-overlay { position:absolute; inset:0; background:linear-gradient(110deg,rgba(255,255,255,.94) 0%,rgba(255,255,255,.82) 55%,rgba(250,250,247,.7) 100%); }
.wdl-hero-content { position:relative; z-index:1; width:100%; max-width:var(--container-max,1320px); margin:0 auto; padding:clamp(120px,16vh,168px) var(--gutter) clamp(72px,10vw,104px); }
.wdl-hero-eyebrow { display:inline-flex; align-items:center; gap:12px; margin-bottom:24px; }
.wdl-hero-eyebrow::before { content:''; display:block; width:32px; height:1px; background:var(--navy); }
.wdl-hero-eyebrow span { color:var(--navy); font-size:12px; font-weight:600; letter-spacing:.16em; text-transform:uppercase; }
.wdl-hero h1 { margin:0 0 40px; color:var(--navy); font-family:var(--font-heading); font-size:clamp(44px,8.5vw,108px); font-weight:300; line-height:1.04; letter-spacing:-.015em; max-width:16ch; }
.wdl-hero h1 em { color:var(--gold); font-style:italic; }
.wdl-hero-actions { display:flex; gap:16px; flex-wrap:wrap; margin-bottom:clamp(40px,6vw,64px); }
.wdl-hero-stats { display:flex; gap:clamp(28px,5vw,56px); flex-wrap:wrap; padding-top:clamp(28px,4vw,40px); border-top:1px solid var(--line); }
.wdl-hero-stat { display:flex; flex-direction:column; gap:4px; }
.wdl-hero-stat-num { color:var(--navy); font-family:var(--font-heading); font-size:clamp(28px,3vw,36px); font-weight:400; line-height:1; }
.wdl-hero-stat-label { color:var(--navy); font-size:11px; letter-spacing:.12em; text-transform:uppercase; }
/* Two-column hero: brand copy left, transfer widget right. Stacks on mobile. */
.wdl-hero-grid { display:grid; grid-template-columns:1.05fr minmax(340px,460px); gap:clamp(32px,5vw,72px); align-items:center; }
.wdl-hero-grid .wdl-hero-col { min-width:0; }
.wdl-hero-grid .wdl-hero-aside { justify-self:end; width:100%; max-width:460px; }
.wdl-hero-grid h1 { font-size:clamp(40px,5vw,76px); margin-bottom:28px; }
.wdl-hero-grid .wdl-hero-stats { gap:clamp(20px,3vw,40px); }
@media (max-width:900px) {
  /* Combined hero is tall on phones; top-align it (not centered) and give extra
     top clearance so the first line clears the fixed header (whose utility bar
     wraps to two lines on narrow screens) instead of hiding behind it. */
  .wdl-hero:has(.wdl-hero-grid) { align-items:flex-start; min-height:auto; }
  .wdl-hero:has(.wdl-hero-grid) .wdl-hero-content { padding-top:180px; }
  .wdl-hero-grid { grid-template-columns:1fr; gap:36px; }
  .wdl-hero-grid .wdl-hero-aside { justify-self:stretch; max-width:520px; margin:0 auto; }
  .wdl-hero-grid h1 { font-size:clamp(40px,9vw,64px); }
}

/* About */
.wdl-about { background:var(--ivory); padding:var(--section-y) 0; }
.wdl-about-grid { display:grid; grid-template-columns:1.05fr .95fr; gap:clamp(40px,6vw,80px); align-items:center; }
.wdl-about-stats { display:grid; grid-template-columns:repeat(3,1fr); gap:clamp(16px,3vw,28px); margin:32px 0; padding:32px 0; border-top:1px solid var(--ivory-dark); border-bottom:1px solid var(--ivory-dark); }
.wdl-about-stat strong { display:block; margin-bottom:6px; color:var(--navy); font-family:var(--font-heading); font-size:clamp(19px,2.2vw,24px); font-weight:500; line-height:1.2; }
.wdl-about-stat small { color:var(--text-light); font-size:12px; line-height:1.5; }
.wdl-about-image img { width:100%; height:clamp(320px,42vw,520px); object-fit:cover; border-radius:10px; background:#1a3a5c; box-shadow:0 30px 60px -24px rgba(11,31,58,.35); }
.wdl-about-image-ph { width:100%; height:clamp(320px,42vw,520px); border-radius:10px; background:linear-gradient(135deg,#0B1F3A,#1a3a5c); box-shadow:0 30px 60px -24px rgba(11,31,58,.35); }

/* Why */
.wdl-why { background:#fff; padding:var(--section-y) 0; }
.wdl-why-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:clamp(28px,4vw,48px); }
.wdl-why-item { display:flex; gap:24px; align-items:flex-start; padding-top:28px; border-top:1px solid var(--line); }
.wdl-why-num { min-width:40px; color:var(--gold-dark); opacity:.6; font-family:var(--font-heading); font-size:clamp(26px,3vw,34px); line-height:1; }
.wdl-why-title { margin:0 0 8px; color:var(--navy); font-family:var(--font-heading); font-size:clamp(22px,2.6vw,28px); font-weight:500; }
.wdl-why-desc { color:var(--text-mid); font-size:15px; line-height:1.7; }
.wdl-why-cta { margin-top:clamp(40px,6vw,56px); text-align:center; }

/* Stats */
.wdl-stats { padding:clamp(48px,7vw,72px) var(--gutter); background:linear-gradient(145deg,#fff 0%,#f5f6f8 100%); border-top:1px solid var(--line); border-bottom:1px solid var(--line); }
.wdl-stats-grid { max-width:var(--container-max,1320px); margin:0 auto; display:grid; grid-template-columns:repeat(4,1fr); gap:clamp(14px,2vw,24px); }
.wdl-stat-card { background:#fff; padding:clamp(24px,3vw,34px) clamp(16px,2vw,22px); text-align:center; border-radius:16px; border:1px solid var(--line); box-shadow:0 18px 36px -16px rgba(11,31,58,.12); transition:transform .3s ease, box-shadow .3s ease; }
.wdl-stat-card:hover { transform:translateY(-4px); box-shadow:0 26px 48px -18px rgba(11,31,58,.22); }
.wdl-stat-card .v { font-family:var(--font-heading); font-size:clamp(2rem,3.4vw,3rem); font-weight:500; line-height:1; margin-bottom:10px; color:var(--navy); }
.wdl-stat-card .l { font-size:.78rem; color:#555; font-weight:600; text-transform:uppercase; letter-spacing:.06em; }

/* Agent CTA - deep navy corporate band */
.wdl-agent { background:radial-gradient(120% 140% at 0% 0%,#10294a 0%,var(--navy) 45%,var(--navy-deep) 100%); padding:var(--section-y) 0; color:#fff; }
.wdl-agent .wdl-container { max-width:1040px; }
.wdl-agent .wdl-headline { color:#fff; }
.wdl-agent .wdl-headline em { color:var(--gold-light); }
.wdl-agent .wdl-body-text { color:rgba(255,255,255,.78); }
.wdl-agent-features { display:grid; grid-template-columns:repeat(2,1fr); gap:clamp(18px,3vw,28px); margin:36px 0; }
.wdl-agent-feature { padding-left:18px; border-left:2px solid rgba(201,168,76,.5); }
.wdl-agent-feature strong { display:block; margin-bottom:6px; color:#fff; font-size:15px; font-weight:600; }
.wdl-agent-feature span { color:rgba(255,255,255,.66); font-size:14px; line-height:1.65; }

/* Network */
.wdl-net { background:#fff; padding:var(--section-y) 0; }
.wdl-net-head { max-width:var(--container-max,1320px); margin:0 auto clamp(28px,4vw,40px); padding:0 var(--gutter); }

@media (max-width:1024px){
  .wdl-blocks .wdl-stats-grid { grid-template-columns:repeat(4,1fr); }
  .wdl-blocks .wdl-about-grid { gap:clamp(32px,5vw,56px); }
}
@media (max-width:860px){
  .wdl-blocks .wdl-about-grid { grid-template-columns:1fr; gap:40px; }
  .wdl-blocks .wdl-about-image { order:-1; }
  .wdl-blocks .wdl-why-grid { grid-template-columns:1fr; gap:0; }
  .wdl-blocks .wdl-why-item { padding:24px 0; }
  .wdl-blocks .wdl-why-item:first-child { border-top:1px solid var(--line); }
  .wdl-blocks .wdl-agent-features { grid-template-columns:1fr; }
  .wdl-blocks .wdl-stats-grid { grid-template-columns:repeat(2,1fr); }
}
@media (max-width:560px){
  .wdl-blocks .wdl-stats-grid { grid-template-columns:repeat(2,1fr); }
  .wdl-blocks .wdl-hero-actions .wdl-btn { flex:1 1 100%; }
  .wdl-blocks .wdl-hero-stats { gap:24px; }
  .wdl-blocks .wdl-hero-stat { flex:1 1 40%; }
  .wdl-blocks .wdl-about-stats { gap:14px; }
}
@media (max-width:380px){
  .wdl-blocks .wdl-stats-grid { grid-template-columns:1fr; }
}
`;

// ── Legacy / shared blocks ────────────────────────────────────────────────────

function HeroBlock({ props }: { props: Record<string, unknown> }) {
  return (
    <PageHero
      eyebrow={props.eyebrow as string | undefined}
      title={(props.heading as string) ?? ''}
      subtitle={(props.subtitle ?? props.subheading) as string | undefined}
    />
  );
}

function RichTextBlock({ props }: { props: Record<string, unknown> }) {
  const html = (props.html ?? props.content) as string;
  return (
    <Section>
      <div
        className="max-w-2xl space-y-4 text-lg text-charcoal/80 leading-relaxed prose"
        dangerouslySetInnerHTML={{ __html: sh(html ?? '', RICHTEXT_ALLOW) }}
      />
    </Section>
  );
}

function CalloutBlock({ props }: { props: Record<string, unknown> }) {
  return (
    <Section>
      <Callout variant={(props.variant as 'info' | 'warning') ?? 'info'}>
        {props.text as string}
      </Callout>
    </Section>
  );
}

function FactTableBlock({ props }: { props: Record<string, unknown> }) {
  const rows = (props.rows ?? props.data) as { label: string; value: string }[] ?? [];
  return (
    <Section muted>
      <div className="overflow-x-auto">
        <table className="min-w-full border border-smoke rounded-lg text-sm">
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-ivory' : 'bg-white'}>
                <td className="px-5 py-3 font-medium text-navy w-48 align-top">{row.label}</td>
                <td className="px-5 py-3 text-charcoal/80">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function FeatureGridBlock({ props }: { props: Record<string, unknown> }) {
  const items = props.items as { title: string; body: string; icon?: string }[] ?? [];
  const isDark = props.dark === 'dark';
  const cols = props.columns === '2' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
  return (
    <Section dark={isDark}>
      {!!(props.eyebrow || props.heading) && (
        <div className="mb-10">
          {!!props.eyebrow && <div className="eyebrow">{props.eyebrow as string}</div>}
          {!!props.heading && <h2 className={`font-display font-light text-4xl ${isDark ? 'text-ivory' : 'text-navy'}`}>{props.heading as string}</h2>}
        </div>
      )}
      <div className={`grid ${cols} gap-6`}>
        {items.map((item, i) => (
          <div key={i} className={`rounded-xl border p-6 ${isDark ? 'border-white/10 bg-white/5' : 'border-smoke bg-white'}`}>
            {item.icon && <div className="text-2xl mb-3">{item.icon}</div>}
            <div className={`font-medium mb-2 ${isDark ? 'text-ivory' : 'text-navy'}`}>{item.title}</div>
            <div className={`text-sm leading-relaxed ${isDark ? 'text-ivory/60' : 'text-charcoal/70'}`}>{item.body}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function CtaBandBlock({ props }: { props: Record<string, unknown> }) {
  return (
    <CtaBand heading={(props.heading as string) ?? ''}>
      {!!props.buttonText && <ButtonOnDark href={props.buttonHref as string}>{props.buttonText as string}</ButtonOnDark>}
      {!!props.secondaryText && <ButtonPrimary href={props.secondaryHref as string}>{props.secondaryText as string}</ButtonPrimary>}
    </CtaBand>
  );
}

function SpacerBlock({ props }: { props: Record<string, unknown> }) {
  return <div style={{ height: props.size as string ?? '48px' }} />;
}

// ── Home page section blocks (CMS-editable) ───────────────────────────────────

function HomeHeroBlock({ props, aside }: { props: Record<string, unknown>; aside?: ReactNode }) {
  const bg = str(props.backgroundImage);
  const stats = arr<{ value: string; label: string }>(props.stats);
  const heroInner = (
    <>
      {!!str(props.eyebrow) && (
        <div className="wdl-hero-eyebrow"><span>{str(props.eyebrow)}</span></div>
      )}
      <h1 className="wdl-em" dangerouslySetInnerHTML={{ __html: sh(str(props.headingHtml, 'Connecting<br>the World, <em>since 1999.</em>'), HEADING_ALLOW) }} />
      <div className="wdl-hero-actions">
        {!!str(props.primaryText) && <a className="wdl-btn wdl-btn-primary" href={str(props.primaryHref, '#')}>{str(props.primaryText)} &rarr;</a>}
        {!!str(props.secondaryText) && <a className="wdl-btn wdl-btn-outline" href={str(props.secondaryHref, '#')}>{str(props.secondaryText)}</a>}
      </div>
      {stats.length > 0 && (
        <div className="wdl-hero-stats">
          {stats.map((s, i) => (
            <div className="wdl-hero-stat" key={i}>
              <span className="wdl-hero-stat-num">{s.value}</span>
              <span className="wdl-hero-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
  return (
    <section className="wdl-hero" aria-label="Hero">
      {bg && <div className="wdl-hero-bg" style={{ backgroundImage: `url('${bg}')` }} />}
      <div className="wdl-hero-overlay" />
      {aside ? (
        // Two-column hero: brand copy on the left, transfer widget on the right.
        <div className="wdl-container wdl-hero-content wdl-hero-grid">
          <div className="wdl-hero-col">{heroInner}</div>
          <div className="wdl-hero-aside">{aside}</div>
        </div>
      ) : (
        <div className="wdl-container wdl-hero-content">{heroInner}</div>
      )}
    </section>
  );
}

function HomeAboutBlock({ props, facts = true }: { props: Record<string, unknown>; facts?: boolean }) {
  const stats = arr<{ title: string; desc: string }>(props.stats);
  const image = str(props.image);
  // With no image and the facts box switched off, the text takes the full width.
  const aside = image || facts;
  return (
    <section className="wdl-about" aria-label="About">
      <div className="wdl-container wdl-about-grid" style={aside ? undefined : { gridTemplateColumns: '1fr' }}>
        <div>
          {!!str(props.label) && <p className="wdl-label">{str(props.label)}</p>}
          <h2 className="wdl-headline wdl-em" dangerouslySetInnerHTML={{ __html: sh(str(props.headingHtml, 'Serving Families <em>Across Borders</em>'), HEADING_ALLOW) }} />
          {lines(props.body).map((p, i) => <p className="wdl-body-text" key={i}>{p}</p>)}
          {stats.length > 0 && (
            <div className="wdl-about-stats">
              {stats.map((s, i) => (
                <div className="wdl-about-stat" key={i}><strong>{s.title}</strong><small>{s.desc}</small></div>
              ))}
            </div>
          )}
          {!!str(props.buttonText) && <a className="wdl-btn wdl-btn-outline" href={str(props.buttonHref, '#')}>{str(props.buttonText)} &rarr;</a>}
        </div>
        {aside && (
          <div className="wdl-about-image">
            {image ? <img src={image} alt={str(props.label, 'About')} /> : <RemittanceFact />}
          </div>
        )}
      </div>
    </section>
  );
}

function HomeWhyBlock({ props }: { props: Record<string, unknown> }) {
  const items = arr<{ title: string; desc: string }>(props.items);
  return (
    <section className="wdl-why" aria-label="Why choose us">
      <div className="wdl-container">
        <div style={{ marginBottom: 48 }}>
          {!!str(props.label) && <p className="wdl-label">{str(props.label)}</p>}
          <h2 className="wdl-headline wdl-em" style={{ margin: 0 }} dangerouslySetInnerHTML={{ __html: sh(str(props.headingHtml, 'What to Expect <em>From Us</em>'), HEADING_ALLOW) }} />
        </div>
        <div className="wdl-why-grid">
          {items.map((item, i) => (
            <div className="wdl-why-item" key={i}>
              <span className="wdl-why-num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="wdl-why-title">{item.title}</h3>
                <p className="wdl-why-desc">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
        {!!str(props.buttonText) && (
          <div className="wdl-why-cta"><a className="wdl-btn wdl-btn-outline" href={str(props.buttonHref, '#')}>{str(props.buttonText)} &rarr;</a></div>
        )}
      </div>
    </section>
  );
}

function HomeStatsBlock({ props }: { props: Record<string, unknown> }) {
  const items = arr<{ value: string; label: string }>(props.items);
  return (
    <section className="wdl-stats" aria-label="Key statistics">
      <div className="wdl-stats-grid">
        {items.map((s, i) => (
          <div className="wdl-stat-card" key={i}>
            <div className="v">{s.value}</div>
            <div className="l">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HomeAgentCtaBlock({ props }: { props: Record<string, unknown> }) {
  const features = arr<{ title: string; desc: string }>(props.features);
  return (
    <section className="wdl-agent" aria-label="Become an agent">
      <div className="wdl-container">
        {!!str(props.label) && <p className="wdl-label" style={{ color: 'var(--gold)' }}>{str(props.label)}</p>}
        <h2 className="wdl-headline wdl-em" dangerouslySetInnerHTML={{ __html: sh(str(props.headingHtml, 'Grow Your Business <em>With Our Network</em>'), HEADING_ALLOW) }} />
        {lines(props.body).map((p, i) => <p className="wdl-body-text" key={i}>{p}</p>)}
        {features.length > 0 && (
          <div className="wdl-agent-features">
            {features.map((f, i) => (
              <div className="wdl-agent-feature" key={i}><strong>{f.title}</strong><span>{f.desc}</span></div>
            ))}
          </div>
        )}
        {!!str(props.buttonText) && <a className="wdl-btn wdl-btn-primary" href={str(props.buttonHref, '/us/agents/become-an-agent')}>{str(props.buttonText)} &rarr;</a>}
      </div>
    </section>
  );
}

async function NetworkMapBlock({ props }: { props: Record<string, unknown> }) {
  const countries = await getCmsNetworkCountries();
  return (
    <section className="wdl-net" aria-label="Global payout network">
      <div className="wdl-net-head">
        {!!str(props.label) && <p className="wdl-label">{str(props.label)}</p>}
        <h2 className="wdl-headline wdl-em" style={{ margin: 0 }} dangerouslySetInnerHTML={{ __html: sh(str(props.headingHtml, 'Where Your <em>Money Can Go</em>'), HEADING_ALLOW) }} />
      </div>
      <div className="wdl-container">
        <NetworkMap countries={countries} />
      </div>
    </section>
  );
}

// ── Per-block design-options wrapper ──────────────────────────────────────────
// Reads the shared layout props (width / paddingY / background / align) and
// exposes them as data-* attributes that the design CSS above keys off of.
// Defaults preserve each block's original look when nothing is configured.
function LayoutWrap({ props, children }: { props: Record<string, unknown>; children: React.ReactNode }) {
  const width = str(props.width, 'wide');
  const paddingY = str(props.paddingY, 'default');
  const background = str(props.background, 'default');
  const align = str(props.align, 'left');
  return (
    <div
      className="wdl-sec"
      data-width={width || 'wide'}
      data-py={paddingY !== 'default' ? paddingY : undefined}
      data-bg={background !== 'default' ? background : undefined}
      data-align={align !== 'left' ? align : undefined}
    >
      {children}
    </div>
  );
}

// ── Main renderer ────────────────────────────────────────────────────────────

function renderBlock(type: string, props: Record<string, unknown>, key: number, heroAside?: ReactNode, facts = true) {
  switch (type) {
    case 'Hero':
    case 'hero':         return <HeroBlock props={props} />;
    case 'RichText':
    case 'richText':
    case 'text':         return <RichTextBlock props={props} />;
    case 'Callout':
    case 'callout':      return <CalloutBlock props={props} />;
    case 'FactTable':
    case 'table':        return <FactTableBlock props={props} />;
    case 'FeatureGrid':
    case 'features':     return <FeatureGridBlock props={props} />;
    case 'CtaBand':
    case 'cta':          return <CtaBandBlock props={props} />;
    case 'Spacer':       return <SpacerBlock props={props} />;
    case 'HomeHero':     return <HomeHeroBlock props={props} aside={heroAside} />;
    case 'HomeAbout':    return <HomeAboutBlock props={props} facts={facts} />;
    case 'HomeWhy':      return <HomeWhyBlock props={props} />;
    case 'HomeStats':    return <HomeStatsBlock props={props} />;
    case 'HomeAgentCta': return <HomeAgentCtaBlock props={props} />;
    case 'NetworkMap':
    case 'networkMap':   return <NetworkMapBlock props={props} />;
    default:             return null;
  }
}

// `afterHero` is rendered directly below the HomeHero block (the key-market strip).
// `facts` switches the "Did you know?" box in the About block (admin setting).
export default function BlockRenderer({ blocks, heroAside, afterHero, facts = true }: { blocks: unknown; heroAside?: ReactNode; afterHero?: ReactNode; facts?: boolean }) {
  const normalised = normalise(blocks);
  if (normalised.length === 0) return null;

  return (
    <div className="wdl-blocks">
      <style dangerouslySetInnerHTML={{ __html: HOME_CSS }} />
      {normalised.map((block, i) => {
        const inner = renderBlock(block.type, block.props, i, heroAside, facts);
        if (inner === null) return null;
        // Spacer has no design options - render bare.
        if (block.type === 'Spacer') return <div key={i}>{inner}</div>;
        return (
          <Fragment key={i}>
            <LayoutWrap props={block.props}>{inner}</LayoutWrap>
            {block.type === 'HomeHero' && afterHero}
          </Fragment>
        );
      })}
    </div>
  );
}
