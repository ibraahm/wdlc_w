import { page, section } from './build';

export default page([
  { type: 'hero', eyebrow: 'News & Support', title: 'Help Center', subtitle: 'Find answers about sending, receiving, fees, refunds, and your consumer rights.' },
  section([{ type: 'module', module: 'help.search', width: 'narrow' }], { background: 'muted' }),
  section([
    {
      type: 'cards', columns: 2,
      items: [
        { title: 'Pre-payment disclosure', html: "Before you pay, you'll receive disclosure of all fees, any applicable taxes, and the total amount your recipient will receive. Transfers are denominated and paid in U.S. dollars." },
        { title: 'Cancellation', html: 'You can cancel for a full refund within 30 minutes of payment, unless the funds have already been picked up or deposited.' },
        { title: 'Error resolution', html: "If you think there's an error, contact us within 180 days of the date funds were promised to your recipient. We'll investigate and respond within the timeframe required by applicable law." },
        { title: 'Refunds', html: 'For returns not at our fault, the transmittal amount (excluding commissions) is refunded; if the error was ours, all funds including commissions are refunded.' },
      ],
    },
  ], { title: 'Your rights as a sender' }),
  section([
    {
      type: 'accordion', width: 'narrow',
      items: [
        { q: 'How do I send money?', a: "Visit any authorized World Direct Link agent in person. Bring a valid government-issued photo ID and your recipient's name and contact details. Your agent will walk you through the transfer and provide a receipt with all fees and amounts disclosed upfront." },
        { q: 'What ID do I need?', a: "A valid, unexpired government-issued photo ID is required. Acceptable forms include a passport, driver's license, or state-issued ID card." },
        { q: 'How do I track a transfer?', a: 'Contact the agent location where you sent it (their details are on your receipt), or call {{company.tollFree}} with your receipt. If something is wrong, report it on our <a href="/us/compliance/report">Report or File a Complaint</a> page.' },
        { q: 'Why might my recipient get less than I sent?', a: "Recipients may receive less due to fees charged by the recipient's bank or foreign taxes. All applicable fees are disclosed on your receipt at the time of sending." },
        { q: 'How do I cancel or get a refund?', a: 'You may cancel within 30 minutes of payment for a full refund, as long as the funds have not already been picked up. Contact the authorized delegate location where you sent the transfer or call {{company.tollFree}}.' },
      ],
    },
    {
      type: 'text', style: 'small', width: 'narrow', space: 24,
      html: "<p>Recipients may receive less than the amount sent due to fees charged by the recipient's bank and foreign taxes, as disclosed on your receipt.</p>",
    },
  ], { background: 'muted', title: 'Frequently asked questions' }),
  {
    type: 'cta', heading: 'Still need help?',
    buttons: [{ label: 'Contact Us', href: '/us/support/contact' }, { label: 'Report or File a Complaint', href: '/us/compliance/report' }],
  },
]);
