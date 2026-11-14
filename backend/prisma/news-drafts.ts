/**
 * Adds ten News & Press posts as DRAFTS for review in Admin > Website > News &
 * Press. Nothing is public until an admin publishes a post.
 *
 * Content rules: only facts already published on the website or sourced public
 * statistics; no invented events, figures or quotes (add a real executive quote
 * to a press release before publishing if wanted); customers are not described
 * by nationality or immigration status.
 *
 * Runs once (run-once marker), never overwrites an existing slug, and won't
 * re-create a draft an admin deleted.  Run:  npm run news:drafts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MARKER = '__seed__:news.drafts.2026-10';
const AUTHOR = 'World Direct Link';

type Draft = { slug: string; category: 'NEWS' | 'PRESS'; title: string; summary: string; body: string };

const DRAFTS: Draft[] = [
  {
    slug: 'world-direct-link-launches-redesigned-website',
    category: 'PRESS',
    title: 'World Direct Link Launches Redesigned Website',
    summary: 'The new worlddirectlink.com makes it easier to find an agent, see how money is received in each country, and review our licenses and consumer rights.',
    body: `<p><strong>Stone Mountain, Georgia</strong> - World Direct Link, Corp., a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS ID 1119263), has launched a redesigned website at worlddirectlink.com.</p>
<p>The new site is organized around what customers and partners look for most:</p>
<ul>
<li><strong>Find an Agent</strong> - a map and state-by-state list of authorized World Direct Link agent locations.</li>
<li><strong>Country pages</strong> - for each destination, the payout methods available: cash pickup, bank deposit or mobile wallet.</li>
<li><strong>Licenses &amp; Regulatory Disclosures</strong> - license numbers, state regulator contacts and state-required consumer notices on one page.</li>
<li><strong>Your rights &amp; complaints</strong> - how the federal Remittance Transfer Rule protects customers, and how to report a problem.</li>
</ul>
<p>Businesses interested in offering money transfer services can apply to become an authorized agent online.</p>
<h2>About World Direct Link</h2>
<p>World Direct Link, Corp. has provided in-person money transfer services since 1999 through authorized agent locations in the United States and established payout partners abroad. The company is headquartered in Stone Mountain, Georgia.</p>`,
  },
  {
    slug: 'world-direct-link-more-than-25-years',
    category: 'PRESS',
    title: 'World Direct Link Marks More Than 25 Years as a Licensed Money Transmitter',
    summary: 'Founded in Georgia in 1999, World Direct Link is today licensed in 20 U.S. jurisdictions.',
    body: `<p><strong>Stone Mountain, Georgia</strong> - World Direct Link, Corp. has now served customers for more than 25 years. The company was incorporated in Georgia on November 2, 1999, as North American Money Transfer, Inc., and adopted its current name on February 14, 2018.</p>
<p>Today World Direct Link is a FinCEN-registered Money Services Business licensed as a money transmitter in 20 U.S. jurisdictions (NMLS ID 1119263). Customers send money in person, in U.S. dollars, at authorized agent locations, and funds are paid out through established partners in each destination country.</p>
<p>Nearly all of the transfers World Direct Link handles are family support - money customers send home for everyday needs - and most are $500 or less.</p>
<p>License details for every state are published at <a href="/company/licenses">worlddirectlink.com/licenses</a> and can be verified on NMLS Consumer Access.</p>
<h2>About World Direct Link</h2>
<p>World Direct Link, Corp. is a state-licensed money transmitter headquartered in Stone Mountain, Georgia.</p>`,
  },
  {
    slug: 'businesses-invited-to-become-world-direct-link-agents',
    category: 'PRESS',
    title: 'World Direct Link Invites Businesses to Join Its Authorized Agent Network',
    summary: 'Retailers and service businesses can apply to offer World Direct Link money transfers, with setup, training and ongoing support included.',
    body: `<p><strong>Stone Mountain, Georgia</strong> - World Direct Link, Corp. is welcoming applications from businesses that want to offer money transfer services to their customers as authorized World Direct Link agents.</p>
<h2>What agents receive</h2>
<ul>
<li>Commission on every transfer, with no upfront fees or investment.</li>
<li>Setup, marketing materials and training, plus ongoing support from our onboarding team.</li>
<li>A simple system - no complex hardware required.</li>
<li>The backing of a licensed money transmitter serving customers since 1999.</li>
</ul>
<h2>How to apply</h2>
<p>Complete the application at <a href="/us/agents/become-an-agent">worlddirectlink.com/agents/become-an-agent</a>. It takes about five minutes, and our onboarding team follows up within two business days. Every new agent completes our review and training before going live.</p>
<h2>About World Direct Link</h2>
<p>World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS ID 1119263) headquartered in Stone Mountain, Georgia.</p>`,
  },
  {
    slug: 'service-update-transfers-to-ethiopia',
    category: 'NEWS',
    title: 'Service Update: Transfers to Ethiopia Temporarily Unavailable',
    summary: 'Transfers to Ethiopia are temporarily unavailable while we work with our partners to restore the service.',
    body: `<p>Money transfer services to Ethiopia are temporarily unavailable. We are working with our partners to restore the service as quickly as possible, and we will post an update here when transfers to Ethiopia resume.</p>
<p>Transfers to the other countries we serve are not affected. See <a href="/us/send-money">the countries we send to</a>.</p>
<p>If you have questions about a transfer, contact your agent location or call us at 800-939-7185. We appreciate your patience.</p>`,
  },
  {
    slug: 'how-to-send-money-at-an-agent',
    category: 'NEWS',
    title: 'How to Send Money at a World Direct Link Agent',
    summary: 'What to bring, what you will be told before you pay, and what to keep afterwards.',
    body: `<p>Sending money with World Direct Link is done in person at an authorized agent location. Here is what to expect.</p>
<h2>What to bring</h2>
<ul>
<li>A valid government-issued photo ID.</li>
<li>Your recipient's full name and location or contact details.</li>
<li>The amount you want to send. Agents accept cash, and cashier's or personal checks at their discretion.</li>
</ul>
<h2>Before you pay</h2>
<p>Your agent tells you the exchange rate, all fees and the amount your recipient will receive. Read it, ask questions, and only pay when you are ready.</p>
<h2>After you pay</h2>
<p>Keep your receipt. It shows your transaction number and the date the money will be available, and it is what you will need if you ever have a question about the transfer.</p>
<p><a href="/us/find-an-agent">Find an agent near you</a>.</p>`,
  },
  {
    slug: 'your-rights-when-you-send-money-abroad',
    category: 'NEWS',
    title: 'Your Rights When You Send Money Abroad',
    summary: 'The federal Remittance Transfer Rule gives you up-front disclosures, a window to cancel, and help if something goes wrong.',
    body: `<p>International money transfers are protected by the Remittance Transfer Rule (Regulation E), enforced by the Consumer Financial Protection Bureau (CFPB). In plain terms:</p>
<ul>
<li><strong>Before you pay</strong>, you receive a disclosure showing the exchange rate, fees and the amount your recipient will receive.</li>
<li><strong>After you pay</strong>, you receive a receipt with the same information and the date the money will be available.</li>
<li><strong>You can cancel</strong> for a full refund within 30 minutes of paying, in most cases, as long as the money has not been picked up or deposited.</li>
<li><strong>If something goes wrong</strong>, you have 180 days from the date the money was promised to be available to report an error. We investigate and respond.</li>
</ul>
<p>Your specific disclosures and receipt always govern. To report a problem, start at <a href="/us/compliance/report#your-rights">Your rights &amp; complaints</a> or call 800-939-7185.</p>`,
  },
  {
    slug: 'protect-yourself-from-money-transfer-scams',
    category: 'NEWS',
    title: 'Protect Yourself From Money Transfer Scams',
    summary: 'A money transfer is like cash. Here is how to spot a scam before you send.',
    body: `<p>Once a money transfer is picked up, it usually cannot be recovered. Scammers know this. Before you send, ask yourself:</p>
<ul>
<li>Have I met this person in person?</li>
<li>Am I being asked to pay to receive a prize, a loan, a job or a refund?</li>
<li>Is someone rushing me or asking me to keep the transfer secret?</li>
<li>Was I contacted out of the blue about an emergency involving a relative?</li>
</ul>
<p>If any answer is yes, stop. Never send money to someone you have not met in person.</p>
<p>If you think you are the target of a scam, call us immediately at <strong>800-939-7185</strong>. Learn more on our <a href="/us/compliance/fraud">fraud &amp; consumer scams</a> page.</p>`,
  },
  {
    slug: 'choosing-a-payout-method',
    category: 'NEWS',
    title: 'Cash Pickup, Bank Deposit or Mobile Wallet: Choosing How Your Family Receives Money',
    summary: 'The three ways recipients can be paid, and what each one needs.',
    body: `<p>Depending on the destination country, your recipient can be paid in one of three ways.</p>
<h2>Cash pickup</h2>
<p>Your recipient collects the money at a payout location. They will usually need a valid ID and the details from your transfer.</p>
<h2>Bank deposit</h2>
<p>The money is sent to your recipient's bank account. Have their full name as it appears on the account and the account details ready.</p>
<h2>Mobile wallet</h2>
<p>The money goes to your recipient's mobile money account. Use the phone number registered to their wallet.</p>
<p>Not every method is available in every country. Each <a href="/us/send-money">country page</a> lists the methods available there, and your agent will confirm before you pay.</p>`,
  },
  {
    slug: 'international-day-of-family-remittances',
    category: 'NEWS',
    title: 'June 16: The International Day of Family Remittances',
    summary: 'Each year the United Nations recognizes the money families send home - and why it matters.',
    body: `<p>June 16 is the International Day of Family Remittances, recognized by the United Nations General Assembly in 2018. The day highlights the contribution of the money families send home.</p>
<p>Some figures from public sources:</p>
<ul>
<li>About $685 billion was sent to low- and middle-income countries in 2024 - more than those countries received in foreign direct investment and development aid combined (World Bank, 2024).</li>
<li>Remittances support an estimated 800 million family members worldwide (IFAD, 2024).</li>
<li>About three-quarters of the money families receive is spent on essentials such as food, housing, school fees and healthcare (IFAD, 2024).</li>
</ul>
<p>Nearly all of the transfers World Direct Link handles are family support, and most are $500 or less. Supporting those everyday transfers is what we have done since 1999.</p>`,
  },
  {
    slug: 'sending-money-to-somalia-and-kenya',
    category: 'NEWS',
    title: 'Sending Money to Somalia and Kenya: What to Know',
    summary: 'How recipients in Somalia and Kenya can be paid, and some context on mobile money in both countries.',
    body: `<p>Somalia and Kenya are among the countries World Direct Link sends to most. Here is what to know before you send.</p>
<h2>How recipients are paid</h2>
<p>Payout methods depend on the country and the payout partner. The current options are listed on the <a href="/us/send-money/usa-to-somalia">Somalia</a> and <a href="/us/send-money/usa-to-kenya">Kenya</a> pages, and your agent confirms them before you pay.</p>
<h2>Mobile money is common in both countries</h2>
<ul>
<li>Kenya is home to M-Pesa, launched in 2007, and receiving money by phone is an everyday way families get support (Safaricom, 2007).</li>
<li>About 73% of Somalis aged 16 and over use mobile money (World Bank, 2017).</li>
</ul>
<p>If you send to a mobile wallet, double-check the recipient's registered phone number. For cash pickup, make sure your recipient has a valid ID.</p>
<p><a href="/us/find-an-agent">Find an agent near you</a>.</p>`,
  },
];

async function main() {
  if (await prisma.siteSetting.findUnique({ where: { key: MARKER } })) {
    console.log('News drafts already added - nothing to do.');
    return;
  }
  let added = 0;
  for (const d of DRAFTS) {
    if (await prisma.newsPost.findUnique({ where: { slug: d.slug } })) continue;
    await prisma.newsPost.create({ data: { ...d, author: AUTHOR, status: 'DRAFT', publishedAt: null } });
    added++;
  }
  await prisma.siteSetting.create({ data: { key: MARKER, value: JSON.stringify(new Date().toISOString()) } });
  console.log(`Added ${added} news draft(s). Review and publish them in Admin > Website > News & Press.`);
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
