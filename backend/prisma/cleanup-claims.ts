/**
 * Corrects content stored in the CMS database, which overrides the code's
 * defaults on the live site: site settings still at an old default, menu
 * labels, and menu links to pages that no longer exist. Nothing else is
 * touched.
 *
 * Idempotent - safe to re-run.  Run:  npm run content:cleanup
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

// Menu links to pages that were removed: the agent portal, the teller
// application and the partners page. Matched as a substring so the older
// hrefs without the /us prefix go too.
const RETIRED_LINKS = ['portal.worlddirectlink.com', '/agents/teller-application', '/agents/partners'];

async function main() {
  let changed = 0;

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
