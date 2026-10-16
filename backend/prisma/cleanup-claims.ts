/**
 * Removes the "affordable" pricing claim from page descriptions stored in the
 * CMS database (they override the code's descriptions in search results and
 * link previews). Only that phrase is rewritten; nothing else is touched.
 *
 * Idempotent - safe to re-run.  Run:  npm run content:cleanup
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const FIND = /fast, affordable,? and reliable/gi;
const REPLACE = 'fast and reliable';

const fix = (text: string | null) => (text ? text.replace(FIND, (m) => (m[0] === 'F' ? 'Fast and reliable' : REPLACE)) : text);

async function main() {
  const pages = await prisma.page.findMany({ select: { id: true, slug: true, description: true, seoDescription: true } });
  let changed = 0;
  for (const p of pages) {
    const description = fix(p.description);
    const seoDescription = fix(p.seoDescription);
    if (description === p.description && seoDescription === p.seoDescription) continue;
    await prisma.page.update({ where: { id: p.id }, data: { description, seoDescription } });
    console.log(`Updated description for "${p.slug}"`);
    changed++;
  }
  console.log(changed ? `Content cleanup: ${changed} page(s) updated.` : 'Content cleanup: nothing to change.');
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
