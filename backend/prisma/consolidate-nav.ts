/**
 * One-time cleanup of the live (database) menus after the October 2026 page
 * consolidation. Several pages were merged into others and now redirect; this
 * points their menu entries at the new home or removes entries that duplicate
 * one that already exists. Nothing else in the menus is touched.
 *
 * A second step puts Send Money first in the header (with our key corridors)
 * and drops the header's duplicate Licenses link (it stays in the top bar).
 *
 * Idempotent: each step is guarded by a run-once marker, and safe to re-run.
 * Run:  npm run nav:consolidate
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MARKER = '__seed__:nav.consolidate.2026-10';

// Retired URL -> new URL (entry kept, link updated).
const REWRITE: Record<string, string> = {
  '/services/send-money': '/send-money',
};

// Retired URLs whose content now lives on a page the menus already link to
// (Services, Newsroom, Agent Resources, About), so the entry is removed.
const REMOVE = [
  '/services/cash-pickup',
  '/services/bank-deposit',
  '/services/mobile-wallet',
  '/news/press',
  '/compliance/notices',
  '/about/company',
];

const MARKER_SEND_MONEY = '__seed__:nav.send-money.2026-10';

const MARKER_TRUST_PRESS = '__seed__:nav.trust-press.2026-10';

async function main() {
  await consolidatePages();
  await sendMoneyFirst();
  await trustAndPress();
}

async function consolidatePages() {
  if (await prisma.siteSetting.findUnique({ where: { key: MARKER } })) {
    console.log('Menu consolidation already applied - nothing to do.');
    return;
  }

  for (const [from, to] of Object.entries(REWRITE)) {
    const res = await prisma.navItem.updateMany({ where: { href: from }, data: { href: to } });
    console.log(`Rewrote ${res.count} menu item(s): ${from} -> ${to}`);
  }

  const doomed = await prisma.navItem.findMany({ where: { href: { in: REMOVE } }, select: { id: true, label: true, href: true, location: true } });
  // Children of a removed entry would be orphaned; none are expected, but never delete a parent with children.
  const withChildren = await prisma.navItem.findMany({ where: { parentId: { in: doomed.map((d) => d.id) } }, select: { parentId: true } });
  const keep = new Set(withChildren.map((c) => c.parentId));
  for (const d of doomed) {
    if (keep.has(d.id)) { console.log(`Kept "${d.label}" (${d.href}, ${d.location}) - it has sub-items`); continue; }
    await prisma.navItem.delete({ where: { id: d.id } });
    console.log(`Removed "${d.label}" (${d.href}, ${d.location})`);
  }

  await prisma.siteSetting.create({ data: { key: MARKER, value: JSON.stringify(new Date().toISOString()) } });
  console.log('Menu consolidation applied.');
}

async function sendMoneyFirst() {
  if (await prisma.siteSetting.findUnique({ where: { key: MARKER_SEND_MONEY } })) {
    console.log('Send Money menu already applied - nothing to do.');
    return;
  }
  const header = await prisma.navItem.findMany({ where: { location: 'HEADER' }, orderBy: { order: 'asc' } });
  const top = header.filter((n) => !n.parentId);
  if (top.length === 0) {
    // No stored header menu: the site uses the built-in one, which already has this.
    console.log('No stored header menu - nothing to change.');
  } else {
    // Licenses: keep it in the top bar only.
    const inUtility = await prisma.navItem.count({ where: { location: 'UTILITY', href: '/licenses' } });
    for (const n of top.filter((t) => t.href === '/licenses')) {
      if (!inUtility || header.some((c) => c.parentId === n.id)) continue;
      await prisma.navItem.delete({ where: { id: n.id } });
      console.log('Removed the header Licenses link (still in the top bar)');
    }

    if (!top.some((t) => t.href === '/send-money')) {
      // The old Services > Send Money sub-item becomes redundant.
      const sub = await prisma.navItem.deleteMany({ where: { location: 'HEADER', href: '/send-money', parentId: { not: null } } });
      if (sub.count) console.log('Removed Services > Send Money (now top-level)');

      const first = Math.min(...top.map((t) => t.order)) - 1;
      const parent = await prisma.navItem.create({ data: { label: 'Send Money', href: '/send-money', location: 'HEADER', order: first } });
      const live = new Set((await prisma.networkCountry.findMany({ where: { active: true }, select: { name: true } })).map((c) => c.name));
      const children = [
        ...(live.has('Somalia') ? [{ label: 'Somalia', href: '/send-money/usa-to-somalia' }] : []),
        ...(live.has('Kenya') ? [{ label: 'Kenya', href: '/send-money/usa-to-kenya' }] : []),
        { label: 'East Africa', href: '/send-money/east-africa' },
        { label: 'Africa', href: '/send-money/africa' },
        { label: 'All Countries', href: '/send-money' },
      ];
      await prisma.navItem.createMany({
        data: children.map((c, i) => ({ ...c, location: 'HEADER', order: i, parentId: parent.id })),
      });
      console.log(`Added Send Money to the header with ${children.length} sub-items`);
    }
  }
  await prisma.siteSetting.create({ data: { key: MARKER_SEND_MONEY, value: JSON.stringify(new Date().toISOString()) } });
}

// Insert a link right after an existing one (same menu, parent and column),
// unless that menu already links to `href`.
async function addAfter(location: string, afterHref: string, label: string, href: string): Promise<boolean> {
  if (await prisma.navItem.count({ where: { location, href } })) return false;
  // A section and its first sub-item often share a URL (Compliance > Compliance
  // Overview); add to the sub-menu, not the top level.
  const anchors = await prisma.navItem.findMany({ where: { location, href: afterHref }, orderBy: { order: 'asc' } });
  const anchor = anchors.find((a) => a.parentId) ?? anchors[0];
  if (!anchor) return false;
  const group = { location, parentId: anchor.parentId, column: anchor.column };
  await prisma.navItem.updateMany({ where: { ...group, order: { gt: anchor.order } }, data: { order: { increment: 1 } } });
  await prisma.navItem.create({ data: { ...group, label, href, order: anchor.order + 1 } });
  console.log(`Added "${label}" after ${afterHref} (${location})`);
  return true;
}

// Trust & Safety hub and Press Kit (Oct 2026): next to Compliance Overview /
// Newsroom in the header, and next to Licenses in the footer.
async function trustAndPress() {
  if (await prisma.siteSetting.findUnique({ where: { key: MARKER_TRUST_PRESS } })) {
    console.log('Trust & Press menu links already applied - nothing to do.');
    return;
  }
  await addAfter('HEADER', '/compliance', 'Trust & Safety', '/trust');
  await addAfter('HEADER', '/news', 'Press Kit', '/press-kit');
  if (await addAfter('FOOTER', '/licenses', 'Trust & Safety', '/trust')) {
    await addAfter('FOOTER', '/trust', 'Press Kit', '/press-kit');
  }
  await prisma.siteSetting.create({ data: { key: MARKER_TRUST_PRESS, value: JSON.stringify(new Date().toISOString()) } });
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
