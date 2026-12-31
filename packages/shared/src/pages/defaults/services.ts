import { page, section } from './build';

// The payout-method notes are disclosure language (a recipient may receive
// less than was sent) and are kept as the company wrote them.
export default page([
  { type: 'hero', eyebrow: 'Services', title: 'Our Services', subtitle: 'Cash pickup, bank deposit, and mobile wallet payout.' },
  section([
    {
      type: 'text', style: 'lead',
      html: '<p>World Direct Link makes it simple to support family abroad. All transfers are initiated in person at an authorized World Direct Link agent and delivered in U.S. dollars through our correspondent network. Choose the payout method that works best for your recipient.</p>',
    },
    {
      type: 'cards', columns: 2, level: 'h2', space: 40,
      items: [
        { title: 'Send Money', html: 'Start a transfer in person at any authorized World Direct Link agent - see what to bring and where we send.', href: '/us/send-money' },
        { title: 'Find an Agent', html: 'Locate an authorized World Direct Link agent near you.', href: '/us/find-an-agent' },
      ],
    },
  ]),
  section([
    {
      type: 'cards', columns: 3, tablet: 'one',
      items: [
        {
          title: 'Cash Pickup', anchor: 'cash-pickup',
          html: "Your recipient can collect funds in U.S. dollars at a participating payout location in our correspondent network. They'll need a valid ID and the transaction reference details you provide at the time of sending.",
          note: "Recipients may receive less due to fees charged by the recipient's bank and foreign taxes, as disclosed on your receipt.",
        },
        {
          title: 'Bank Deposit', anchor: 'bank-deposit',
          html: "Where available through our correspondent network, funds can be delivered directly to a recipient's bank account. Provide the recipient's account details at the time of sending, and our agent will confirm availability for the destination.",
          note: 'Deposit availability and timing depend on the destination and receiving institution.',
        },
        {
          title: 'Mobile Wallet Payout', anchor: 'mobile-wallet',
          html: "In selected destinations, recipients can receive funds to a supported mobile wallet through our correspondent network. Ask your World Direct Link agent whether mobile wallet payout is available for your recipient's location.",
          note: "Sending is always completed in person at an authorized delegate. Mobile wallet refers to the recipient's payout option only.",
        },
      ],
    },
  ], {
    background: 'muted', anchor: 'payout-methods', title: 'Payout methods',
    subtitle: 'How your recipient can receive the money. Availability depends on the destination - each country page lists its options.',
  }),
  section([
    {
      type: 'cards', columns: 1, width: 'small',
      items: [{ title: 'Check on a Transfer', html: 'How to get an update on a transfer you have already sent.', href: '/us/support/contact' }],
    },
  ], { title: 'Already sent a transfer?', subtitle: "Check the status of a transfer you've already started." }),
  { type: 'cta', heading: 'Find an agent to get started', buttons: [{ label: 'Find an Agent', href: '/us/find-an-agent' }] },
]);
