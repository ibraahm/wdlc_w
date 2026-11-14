/**
 * Rewrites specific marketing claims in content stored in the CMS database,
 * which overrides the code's defaults on the live site (homepage blocks, page
 * titles/descriptions used in search results, menu labels). Each entry is an
 * exact phrase -> replacement; nothing else is touched.
 *
 * Idempotent - safe to re-run.  Run:  npm run content:cleanup
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Page titles / descriptions (search results and link previews).
const META_FIXES: [RegExp | string, string][] = [
  [/Fast, affordable,? and reliable/g, 'Fast and reliable'],
  [/fast, affordable,? and reliable/g, 'fast and reliable'],
  ['One link. Every way to deliver.', 'Cash pickup, bank deposit, and mobile wallet payout.'],
  ['Grow with a trusted principal.', 'Grow your business with a licensed money transmitter.'],
  ['Compliance you can count on.', 'How we meet our federal and state obligations.'],
  ['Track Your Transfer', 'Check on Your Transfer'],
  ['Check the status of a transfer using your transaction ID.', 'How to get an update on a transfer you have already sent.'],
  // Customers aren't described by immigration status.
  ['Fast and reliable money transfers for immigrant, refugee, and diaspora families.', 'Reliable money transfers for families sending money home.'],
  [/connecting immigrant, refugee, and diaspora communities with their families/g, 'helping customers support their families abroad'],
  ['Connecting communities with the people they love since 1999.', 'Serving customers since 1999.'],
  // The first Georgia money transmitter licence dates from December 24, 2003, not 1999.
  ['A licensed U.S. money transmitter since 1999.', 'Serving customers since 1999.'],
];

// Stored page content (the homepage blocks). There is no online tracking, and
// self-declared "trusted"/"worldwide" claims are replaced with plain facts.
const BLOCK_FIXES: [string, string][] = [
  ['Trusted by Families <em>Across the Globe</em>', 'Serving Families <em>Across Borders</em>'],
  ['we work through trusted payout partners in receiving countries', 'we work through payout partners in receiving countries'],
  ['"Trusted Service"', '"Since 1999"'],
  ["The reliability you've known for decades.", 'Serving families for over 25 years.'],
  // Customers aren't described by origin.
  ['Serving diaspora communities for over 25 years.', 'Serving families for over 25 years.'],
  ['"Global Network"', '"Payout Network"'],
  ['Our established worldwide payout network.', 'Cash pickup, bank deposit, and mobile wallet payout in the countries we serve.'],
  ['Built on Trust, <em>Driven by Purpose</em>', 'What to Expect <em>From Us</em>'],
  [' Real-time tracking keeps senders and recipients informed every step of the way.', ' Your receipt shows the date the money will be available.'],
  ['technology, and a trusted brand.', 'technology, and the backing of a licensed money transmitter.'],
  ['"Brand Trust"', '"Licensed Backing"'],
  ['under a licensed money transmitter operating since 1999.', 'under a licensed money transmitter serving customers since 1999.'],
  // Our Story: say what makes us specific (family support, small transfers).
  [
    'World Direct Link, Corp. has been connecting people with their loved ones since 1999. From our headquarters in Stone Mountain, Georgia, we operate from the United States in the states where we are licensed.\\nFor international payouts, we work through payout partners in receiving countries and continue to seek additional partners to expand reliable service for customers and families.',
    'Since 1999, World Direct Link has helped customers in the United States support their families abroad. Nearly all of the transfers we handle are family support - money for everyday needs back home - and most are $500 or less.\\nCustomers send in person at authorized agent locations in the states where we are licensed, and their families are paid through established partners in each destination country.',
  ],
  // Speed: no quantities ("most", percentages), and the compliance-review caveat.
  ['Most transfers are ready for payout within minutes.', 'Typically ready for pickup or deposit within minutes, subject to compliance review.'],
  ['Most transfers complete within minutes.', 'Transfers are typically ready for pickup or deposit within minutes, subject to compliance review.'],
];

// Site settings left at their old default (an admin-chosen value is kept).
const SETTING_FIXES: [string, string, string][] = [
  ['sendMoney.transferTime', 'Within minutes', 'Typically within minutes'],
  ['tagline', 'A Quarter Century of Financial Excellence', 'Sending Money Home Since 1999'],
  [
    'description',
    'Licensed money transmitter headquartered in Stone Mountain, Georgia, serving diaspora families with reliable in-person money transfer services.',
    'Licensed money transmitter headquartered in Stone Mountain, Georgia, serving families with reliable in-person money transfer services.',
  ],
];

// Menu labels.
const NAV_LABEL_FIXES: [string, string][] = [['Track Transfer', 'Check on a Transfer']];

// Menu links to the retired agent portal, and to the teller form (business
// owners kept choosing it over the agent application; staff get it from their
// location owner or Agent Resources).
const RETIRED_LINKS = ['portal.worlddirectlink.com', '/us/agents/teller-application'];

function apply(text: string | null, fixes: [RegExp | string, string][]): string | null {
  if (!text) return text;
  return fixes.reduce<string>((t, [from, to]) => (typeof from === 'string' ? t.split(from).join(to) : t.replace(from, to)), text);
}

async function main() {
  let changed = 0;

  // The seeded home SEO title/description were generic; clear them so the
  // site's keyword-specific defaults apply (an admin-written one is kept).
  const home = await prisma.page.updateMany({
    where: { slug: 'home', seoDescription: 'Fast and reliable money transfers for immigrant, refugee, and diaspora families.' },
    data: { seoDescription: null },
  });
  if (home.count) { console.log('Cleared the generic home SEO description'); changed++; }


  const pages = await prisma.page.findMany({ select: { id: true, slug: true, title: true, description: true, seoTitle: true, seoDescription: true, blocks: true } });
  for (const p of pages) {
    const next = {
      title: apply(p.title, META_FIXES) as string,
      description: apply(p.description, META_FIXES),
      seoTitle: apply(p.seoTitle, META_FIXES),
      seoDescription: apply(p.seoDescription, META_FIXES),
      blocks: apply(p.blocks, BLOCK_FIXES) as string,
    };
    const fields = (Object.keys(next) as (keyof typeof next)[]).filter((k) => next[k] !== p[k]);
    if (!fields.length) continue;
    await prisma.page.update({ where: { id: p.id }, data: next });
    console.log(`Updated "${p.slug}": ${fields.join(', ')}`);
    changed++;
  }

  for (const [key, from, to] of SETTING_FIXES) {
    const row = await prisma.siteSetting.findUnique({ where: { key } });
    if (row && row.value === JSON.stringify(from)) {
      await prisma.siteSetting.update({ where: { key }, data: { value: JSON.stringify(to) } });
      console.log(`Updated setting ${key}: "${from}" -> "${to}"`);
      changed++;
    }
  }

  for (const [from, to] of NAV_LABEL_FIXES) {
    const res = await prisma.navItem.updateMany({ where: { label: from }, data: { label: to } });
    if (res.count) { console.log(`Renamed ${res.count} menu item(s): "${from}" -> "${to}"`); changed += res.count; }
  }

  for (const link of RETIRED_LINKS) {
    const res = await prisma.navItem.deleteMany({ where: { href: { contains: link } } });
    if (res.count) { console.log(`Removed ${res.count} menu link(s) to ${link}`); changed += res.count; }
  }

  console.log(changed ? `Content cleanup: ${changed} change(s).` : 'Content cleanup: nothing to change.');
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
