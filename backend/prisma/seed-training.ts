/**
 * Seeds the real agent compliance curriculum: substantive BSA/AML, OFAC /
 * sanctions, and fraud / consumer-protection courses with sections, lessons,
 * and a scored final assessment - so the training portal is an actual training
 * site, not an empty shell.
 *
 * The content teaches the U.S. regulatory framework that applies to money
 * services businesses and their agents. It is intentionally general to the law;
 * for company-specific thresholds and procedures, every lesson defers to World
 * Direct Link's written AML program and its BSA/AML Compliance Officer.
 *
 * Safe & idempotent: courses are upserted by slug (so edits re-apply), and the
 * sections/lessons are only created when a course has none yet - so re-running
 * never duplicates content or wipes an agent's recorded lesson progress.
 *
 * Run:  npx ts-node prisma/seed-training.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type LessonSeed = { title: string; minutes: number; html: string };
type SectionSeed = { title: string; lessons: LessonSeed[] };
type QuizQ = { q: string; options: string[]; answer: number };
type CourseSeed = {
  slug: string;
  title: string;
  category: string;
  description: string;
  overviewHtml: string;
  passingScore: number;
  order: number;
  requireLessons?: boolean;
  requireAck?: boolean;
  policyStatement?: string;
  sections: SectionSeed[];
  quiz: QuizQ[];
};

const PROGRAM_NOTE =
  '<p class="note"><em>This lesson explains the regulatory framework. Always follow World Direct Link\'s written AML program and consult the company\'s BSA/AML Compliance Officer for the specific thresholds, forms, and procedures that apply to your role.</em></p>';

const COURSES: CourseSeed[] = [
  {
    slug: 'bsa-aml-fundamentals',
    title: 'BSA/AML Fundamentals for Money Transmission Agents',
    category: 'Compliance',
    description:
      'The Bank Secrecy Act, your obligations as a money services business agent, and the core reports and records that keep transfers lawful.',
    passingScore: 80,
    order: 1,
    requireLessons: true,
    overviewHtml: `
<p>As an authorized World Direct Link agent you are a front line of the U.S. anti-money-laundering (AML) system. Money launderers and fraudsters look for agents who do not know the rules. This course covers what the Bank Secrecy Act requires, the role you play, and the reports and records that must accompany the money you move.</p>
<p>You must complete every lesson and pass the final assessment. Keep your certificate as evidence of training - it is part of World Direct Link's regulator-facing compliance record.</p>`,
    sections: [
      {
        title: 'The Regulatory Framework',
        lessons: [
          {
            title: 'What is the Bank Secrecy Act?',
            minutes: 8,
            html: `
<h3>The foundation of U.S. AML law</h3>
<p>The <strong>Bank Secrecy Act (BSA)</strong>, enacted in 1970 and expanded by the USA PATRIOT Act, is the primary U.S. law requiring financial institutions to help detect and prevent money laundering and terrorist financing. It is administered by the <strong>Financial Crimes Enforcement Network (FinCEN)</strong>, a bureau of the U.S. Department of the Treasury.</p>
<p>The BSA does not ask you to be a detective. It asks you to do three things reliably:</p>
<ul>
  <li><strong>Identify</strong> your customers and keep required records of transactions.</li>
  <li><strong>Report</strong> certain transactions to the government (currency reports and suspicious-activity reports).</li>
  <li><strong>Cooperate</strong> with your company's compliance program - training, controls, and reviews.</li>
</ul>
<p>Failing to meet these obligations can expose the company - and, in serious cases, individuals - to civil penalties and criminal liability. Doing them well protects your customers, your business, and the communities that rely on remittances.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Money Services Businesses and your role as an agent',
            minutes: 7,
            html: `
<h3>What an MSB is</h3>
<p>A <strong>Money Services Business (MSB)</strong> includes money transmitters like World Direct Link, Corp. MSBs must <strong>register with FinCEN</strong> and renew that registration, maintain a written AML program, and comply with the BSA's reporting and recordkeeping rules. World Direct Link is a FinCEN-registered MSB and a state-licensed money transmitter (NMLS ID 1119263).</p>
<h3>Where you fit in</h3>
<p>An <strong>authorized delegate</strong> (agent) conducts transactions on the company's behalf. When you serve a customer you are acting within the company's license and program, which means you are responsible for:</p>
<ul>
  <li>Verifying customer identity as required before completing a transfer.</li>
  <li>Watching for and escalating suspicious activity.</li>
  <li>Completing and retaining the records the company requires.</li>
  <li>Never helping a customer avoid a reporting threshold.</li>
</ul>
<p>You are not expected to know every rule by heart - you are expected to follow the company's procedures and ask the Compliance Officer when something does not look right.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'The pillars of an AML compliance program',
            minutes: 6,
            html: `
<h3>How a compliant program is built</h3>
<p>Every MSB must maintain a written, risk-based AML program. Regulators expect it to rest on these pillars:</p>
<ul>
  <li><strong>A designated compliance officer</strong> - a named person (the BSA/AML Compliance Officer) accountable for the program.</li>
  <li><strong>Internal policies, procedures, and controls</strong> - the written rules you follow at the counter.</li>
  <li><strong>Ongoing training</strong> - courses like this one, refreshed regularly.</li>
  <li><strong>Independent testing</strong> - periodic review or audit of the program by someone not running it.</li>
  <li><strong>Customer due diligence</strong> - risk-based identification and understanding of customers.</li>
</ul>
<p>Your certificate of completion is part of the "ongoing training" pillar. When an examiner asks how the company trains its agents, records like yours are the answer.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
      {
        title: 'Core Reporting and Recordkeeping',
        lessons: [
          {
            title: 'Currency Transaction Reports (CTR) - the $10,000 rule',
            minutes: 7,
            html: `
<h3>When large cash triggers a federal report</h3>
<p>A <strong>Currency Transaction Report (CTR)</strong> must be filed for transactions in <strong>currency (cash) exceeding $10,000</strong> conducted by or on behalf of one person in a single business day. Multiple cash transactions are <strong>aggregated</strong> - two $6,000 cash transactions by the same customer in one day together exceed the threshold.</p>
<h3>Structuring is a crime</h3>
<p>A customer who breaks a large amount into smaller pieces to stay under $10,000 - or who asks you to do so - is <strong>structuring</strong>, which is a federal crime. You must never assist it, and attempts to structure are themselves reportable as suspicious activity.</p>
<p>Follow the company's procedure for gathering the required customer information whenever a CTR may apply. The CTR is a routine report, not an accusation - it simply gives Treasury visibility into large cash flows.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Suspicious Activity Reports (SAR) and confidentiality',
            minutes: 9,
            html: `
<h3>Reporting what does not add up</h3>
<p>A <strong>Suspicious Activity Report (SAR)</strong> is filed when a transaction (or attempted transaction) of <strong>$2,000 or more</strong> is known or suspected to involve funds from illegal activity, an attempt to evade the BSA, no apparent lawful purpose, or use of the business to facilitate a crime. SARs are typically filed within 30 days of detecting the activity.</p>
<h3>The "no tipping off" rule</h3>
<p>SARs are <strong>strictly confidential</strong>. You may never tell the customer - or anyone not authorized - that a SAR is being considered or has been filed. Disclosing a SAR is itself a violation of federal law.</p>
<p>Your job at the counter is not to file the SAR yourself but to <strong>recognize and escalate</strong>. Report anything that feels wrong to your supervisor or the Compliance Officer through the company's channel, and document what you observed. Common triggers include a customer who is evasive about the purpose, who is clearly being coached by someone on the phone, or who tries to avoid a reporting threshold.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Recordkeeping and the Travel Rule',
            minutes: 6,
            html: `
<h3>Records that must follow the money</h3>
<p>The BSA requires records that let law enforcement reconstruct a transaction. Two rules matter most day to day:</p>
<ul>
  <li><strong>The Recordkeeping Rule:</strong> for transmittals of funds of <strong>$3,000 or more</strong>, you must obtain and retain specific information about the sender and the recipient.</li>
  <li><strong>The Travel Rule:</strong> for those same $3,000-and-over transmittals, that sender/recipient information must be <strong>passed to the next financial institution</strong> in the payment chain.</li>
</ul>
<p>BSA records are generally retained for <strong>at least five years</strong>. Accurate, complete records are not paperwork for its own sake - they are what protects your customer's transfer and the company if a transaction is ever questioned. Always follow the company's procedure for collecting and storing this information.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
    ],
    quiz: [
      {
        q: 'Which agency administers the Bank Secrecy Act?',
        options: ['The FBI', 'FinCEN (a bureau of the U.S. Treasury)', 'The SEC', 'The state banking department only'],
        answer: 1,
      },
      {
        q: 'A Currency Transaction Report (CTR) is generally required for cash transactions that:',
        options: ['Exceed $3,000', 'Exceed $10,000 by or on behalf of one person in a business day', 'Involve any international transfer', 'Are under $2,000'],
        answer: 1,
      },
      {
        q: 'A customer asks you to split a $12,000 cash transfer into two smaller ones to "keep it simple." You should:',
        options: [
          'Do it, since each piece is under $10,000',
          'Refuse to assist and treat it as possible structuring to escalate',
          'Do it only if the customer shows ID',
          'Suggest they come back tomorrow for the second half',
        ],
        answer: 1,
      },
      {
        q: 'After a SAR is filed or considered, you may tell the customer about it:',
        options: ['Yes, if they ask directly', 'Yes, but only the amount', 'Never - SARs are strictly confidential', 'Only after 30 days'],
        answer: 2,
      },
      {
        q: 'The Travel Rule and recordkeeping requirements for transmittals generally apply at:',
        options: ['$500 or more', '$1,000 or more', '$3,000 or more', '$10,000 or more'],
        answer: 2,
      },
    ],
  },
  {
    slug: 'ofac-sanctions-screening',
    title: 'OFAC and Sanctions Screening',
    category: 'Compliance',
    description:
      'Why sanctions apply to every transfer, what the SDN list is, and exactly what to do when a customer may be a prohibited party.',
    passingScore: 80,
    order: 2,
    requireLessons: true,
    requireAck: true,
    policyStatement:
      'I understand that I must screen the parties to every transfer against applicable sanctions lists, that I must never complete a transfer involving a prohibited party, and that I will immediately escalate any potential match to the Compliance Officer.',
    overviewHtml: `
<p>U.S. sanctions law applies to every money transfer, without exception and regardless of amount. Getting a sanctions decision wrong can carry serious penalties because liability is <strong>strict</strong> - a good-faith mistake is still a violation. This short course explains what OFAC is, how screening works, and precisely what to do when a name may match a prohibited party.</p>
<p>This course requires an acknowledgment at the end. Read the lessons carefully before you attest.</p>`,
    sections: [
      {
        title: 'Understanding Sanctions',
        lessons: [
          {
            title: 'What is OFAC and why sanctions matter',
            minutes: 6,
            html: `
<h3>The Office of Foreign Assets Control</h3>
<p>The <strong>Office of Foreign Assets Control (OFAC)</strong> is part of the U.S. Treasury. It administers and enforces economic sanctions against targeted countries, regimes, terrorists, narcotics traffickers, and others who threaten U.S. security or foreign policy.</p>
<p>Sanctions apply to <strong>all U.S. persons and businesses</strong>, including money transmitters and their agents. There is <strong>no dollar minimum</strong> - a $20 transfer to a prohibited party is as much a violation as a $20,000 one.</p>
<h3>Strict liability</h3>
<p>OFAC violations are <strong>strict liability</strong>: you can be penalized even if you did not intend to break the law. That is exactly why screening every transaction, every time, matters so much - it is the control that keeps an innocent mistake from becoming a violation.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'The SDN list and prohibited parties',
            minutes: 6,
            html: `
<h3>Who you cannot do business with</h3>
<p>OFAC publishes the <strong>Specially Designated Nationals and Blocked Persons (SDN) list</strong> - individuals and entities whose assets are blocked and with whom U.S. persons generally may not transact. OFAC also maintains country-based and sectoral programs.</p>
<p>For money transfers, the parties you screen include the <strong>sender</strong>, the <strong>recipient</strong>, and, where relevant, the location and any intermediary. World Direct Link's systems and procedures apply this screening; your job is to collect accurate names and information and to act correctly on any alert the system raises.</p>
<p>Never rely on a customer's assurance that "it's fine." Screening is not about trust - it is a legal control that runs regardless of how well you know the customer.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
      {
        title: 'Screening in Practice',
        lessons: [
          {
            title: 'Screening senders and recipients',
            minutes: 7,
            html: `
<h3>Accurate information in, reliable screening out</h3>
<p>Screening is only as good as the information you enter. Capture full legal names, dates of birth or other identifiers where required, and destination details exactly as documented. Nicknames, misspellings, or skipped fields can cause a real match to be missed - or a false alarm that delays a legitimate customer.</p>
<p>If the system clears the parties, proceed under the company's procedures. If it raises a potential match, <strong>stop</strong> and follow the escalation steps in the next lesson. Do not decide on your own that an alert is a false positive.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Potential matches: block, reject, and escalate',
            minutes: 8,
            html: `
<h3>When a name may match a prohibited party</h3>
<p>If a party may match the SDN list or another sanctions target:</p>
<ul>
  <li><strong>Do not complete the transfer.</strong> Hold the transaction.</li>
  <li><strong>Do not tip off the customer</strong> about the reason for the delay beyond what the company authorizes you to say.</li>
  <li><strong>Escalate immediately</strong> to the Compliance Officer through the company's channel and provide the details you collected.</li>
</ul>
<h3>Blocking vs. rejecting</h3>
<p>Depending on the sanctions program, a transaction may need to be <strong>blocked</strong> (frozen and held, with funds unavailable to either party) or <strong>rejected</strong> (not processed and returned). Those are compliance decisions made under the company's program - and confirmed matches are reported to OFAC within the required timeframe. Your role is to halt the transaction and hand it to Compliance, not to make the block/reject call yourself.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
    ],
    quiz: [
      {
        q: 'Sanctions screening is required for money transfers:',
        options: ['Only above $3,000', 'Only for international transfers above $10,000', 'For every transfer, with no dollar minimum', 'Only when the customer is new'],
        answer: 2,
      },
      {
        q: 'OFAC violations are best described as:',
        options: ['Only punishable if intentional', 'Strict liability - a good-faith mistake can still be a violation', 'A state-level matter only', 'Not applicable to agents'],
        answer: 1,
      },
      {
        q: 'The "SDN list" refers to:',
        options: ['A list of approved agents', 'Specially Designated Nationals and Blocked Persons', 'A schedule of transfer fees', 'A list of licensed states'],
        answer: 1,
      },
      {
        q: 'The system flags a possible sanctions match on a recipient. You should:',
        options: [
          'Complete the transfer if the customer is a regular',
          'Decide it is a false positive and proceed',
          'Hold the transaction and escalate immediately to the Compliance Officer',
          'Tell the customer they are on a sanctions list',
        ],
        answer: 2,
      },
      {
        q: 'Deciding whether a flagged transaction is blocked or rejected is:',
        options: ['The agent’s call at the counter', 'A compliance decision made under the company’s program', 'Up to the customer', 'Never necessary'],
        answer: 1,
      },
    ],
  },
  {
    slug: 'fraud-prevention-consumer-protection',
    title: 'Fraud Prevention and Consumer Protection',
    category: 'Compliance',
    description:
      'Spot the scams that target remittance senders, recognize red flags at the counter, and understand the consumer protections that apply to every transfer.',
    passingScore: 80,
    order: 3,
    requireLessons: true,
    overviewHtml: `
<p>Many people who lose money to fraud send it through money-transfer services because transfers are fast and hard to reverse. As an agent you are often the last person who can stop a scam before the money is gone. This course helps you recognize the most common frauds, respond to red flags, and understand the consumer protections that apply to remittance transfers.</p>`,
    sections: [
      {
        title: 'Protecting Customers from Fraud',
        lessons: [
          {
            title: 'Common remittance scams',
            minutes: 8,
            html: `
<h3>The scams that show up at the counter</h3>
<p>Fraud changes constantly, but most schemes fall into a few patterns. Learn to recognize them:</p>
<ul>
  <li><strong>Emergency / "grandparent" scams</strong> - a caller claims a relative is in jail, in an accident, or stranded and needs money urgently and secretly.</li>
  <li><strong>Romance scams</strong> - an online "partner" the customer has never met in person asks for money for a plane ticket, medical bill, or emergency.</li>
  <li><strong>Lottery / prize scams</strong> - the customer is told they won, but must first send money for "taxes" or "fees" to collect.</li>
  <li><strong>Imposter scams</strong> - someone poses as the IRS, a utility, immigration, or a government agency and demands immediate payment by money transfer.</li>
  <li><strong>Job / mystery-shopper scams</strong> - the customer is "hired" and sent a check to deposit, then told to wire part of it back.</li>
</ul>
<p>A common thread: <strong>urgency, secrecy, and a stranger directing the transfer</strong>. Genuine businesses and government agencies do not demand payment by money transfer under pressure.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Red flags and how to respond',
            minutes: 7,
            html: `
<h3>What to watch for</h3>
<ul>
  <li>The customer is on the phone being told exactly what to enter.</li>
  <li>They are sending to someone they have never met, or cannot clearly explain who the recipient is.</li>
  <li>They seem fearful, rushed, or say they were told to keep the transfer secret.</li>
  <li>They mention a prize, an "emergency," a government demand, or a check they were asked to cash and forward.</li>
</ul>
<h3>How to respond</h3>
<p>You can slow a likely fraud without accusing anyone. Ask simple questions: <em>Do you know the person receiving this? How did they contact you? Has anyone told you to keep this secret?</em> Share the warning that agencies and prizes never require payment by money transfer. If it still looks like fraud, follow the company's procedure - decline the transaction where warranted and escalate. Stopping one fraudulent transfer can save a customer their savings.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
      {
        title: 'Consumer Protections for Remittance Transfers',
        lessons: [
          {
            title: 'Disclosures, receipts, and the right to cancel',
            minutes: 7,
            html: `
<h3>The Remittance Transfer Rule</h3>
<p>Consumer international transfers are protected by the <strong>Remittance Transfer Rule</strong> (Regulation E, administered by the CFPB). For covered transfers, the customer must receive clear <strong>disclosures</strong> - including the exchange rate, fees, and the amount the recipient will receive - and a <strong>receipt</strong>. These disclosures are provided at the point of transaction; that is exactly why World Direct Link does not quote rates or fees online.</p>
<h3>The right to cancel</h3>
<p>Customers generally have a window - <strong>at least 30 minutes</strong> after payment - to <strong>cancel</strong> a remittance transfer and get a full refund, as long as the funds have not yet been picked up or deposited. Make sure customers understand this right and how to exercise it under the company's procedures.</p>
${PROGRAM_NOTE}`,
          },
          {
            title: 'Error resolution and complaints',
            minutes: 6,
            html: `
<h3>When something goes wrong</h3>
<p>The Remittance Transfer Rule also gives senders <strong>error-resolution rights</strong>. If a customer reports a problem - money not received, wrong amount, or a similar error - generally <strong>within 180 days</strong>, the company must investigate and, where an error occurred, provide a remedy such as a refund or resending the funds.</p>
<h3>Your part</h3>
<p>Treat every complaint seriously and route it promptly through the company's process - never dismiss it at the counter. Handling complaints well is both a legal obligation and how World Direct Link keeps the trust of the communities it serves. When in doubt, escalate to your supervisor or the Compliance Officer.</p>
${PROGRAM_NOTE}`,
          },
        ],
      },
    ],
    quiz: [
      {
        q: 'Which combination is the clearest warning sign of a scam at the counter?',
        options: [
          'A local recipient the customer knows well',
          'Urgency, secrecy, and a stranger directing the transfer',
          'A transfer under $100',
          'A customer who brings valid ID',
        ],
        answer: 1,
      },
      {
        q: 'A customer says the "IRS" called and demands immediate payment by money transfer. This is:',
        options: ['Normal - agencies use money transfers', 'A classic imposter scam you should question and likely decline', 'Only a problem above $10,000', 'Fine if the customer insists'],
        answer: 1,
      },
      {
        q: 'Under the Remittance Transfer Rule, covered consumers generally have at least how long to cancel a transfer for a full refund (if not yet paid out)?',
        options: ['5 minutes', '30 minutes', '24 hours', 'No cancellation right'],
        answer: 1,
      },
      {
        q: 'Required disclosures such as exchange rate, fees, and amount received are provided:',
        options: ['On the public website', 'At the point of the transaction, on the disclosure and receipt', 'Only if the customer asks', 'Never'],
        answer: 1,
      },
      {
        q: 'A customer reports their transfer never arrived. You should:',
        options: [
          'Tell them nothing can be done',
          'Take it seriously and route it through the company’s error-resolution process',
          'Wait 180 days before acting',
          'Refund them cash from the drawer',
        ],
        answer: 1,
      },
    ],
  },
];

async function main() {
  for (const c of COURSES) {
    const data = {
      title: c.title,
      category: c.category,
      description: c.description,
      contentHtml: c.overviewHtml.trim(),
      questions: JSON.stringify(c.quiz),
      passingScore: c.passingScore,
      status: 'PUBLISHED',
      order: c.order,
      audience: 'ALL',
      language: 'en',
      requireLessons: c.requireLessons ?? false,
      requireAck: c.requireAck ?? false,
      policyStatement: c.policyStatement ?? null,
    };
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: data,
      create: { slug: c.slug, ...data },
    });

    const existingSections = await prisma.courseSection.count({ where: { courseId: course.id } });
    if (existingSections > 0) {
      console.log(`= ${c.slug}: course updated, ${existingSections} section(s) already present - leaving lessons untouched`);
      continue;
    }

    let so = 0;
    let lessonCount = 0;
    for (const s of c.sections) {
      const section = await prisma.courseSection.create({
        data: { courseId: course.id, title: s.title, order: so++ },
      });
      let lo = 0;
      for (const l of s.lessons) {
        await prisma.lesson.create({
          data: {
            sectionId: section.id,
            title: l.title,
            contentHtml: l.html.trim(),
            durationMinutes: l.minutes,
            order: lo++,
          },
        });
        lessonCount++;
      }
    }
    console.log(`+ ${c.slug}: created ${c.sections.length} sections, ${lessonCount} lessons, ${c.quiz.length}-question quiz`);
  }
  console.log('Training curriculum seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
