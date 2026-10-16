/**
 * One-time cleanup of the live (database) menus after the October 2026 page
 * consolidation. Several pages were merged into others and now redirect; this
 * points their menu entries at the new home or removes entries that duplicate
 * one that already exists. Nothing else in the menus is touched.
 *
 * Idempotent: guarded by a run-once marker, and safe to re-run.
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

async function main() {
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

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
