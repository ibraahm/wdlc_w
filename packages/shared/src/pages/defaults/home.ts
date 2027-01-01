import { page, section } from './build';

// The customer home page. Its opening, the two lists drawn from data and the
// two panels that hold checklists are code (apps/web/src/page-modules/home.tsx).
export default page([
  { type: 'module', module: 'home.hero' },
  {
    type: 'stats',
    items: [
      { value: '{{company.foundedYear}}', label: 'Founded in {{company.foundedState}}' },
      { value: '{{licenses.count}}', label: 'Licensed jurisdictions' },
      { value: '{{company.nmls}}', label: 'NMLS ID' },
      { value: 'FinCEN', label: 'Registered MSB' },
    ],
  },
  section([
    {
      type: 'steps', columns: true,
      items: [
        { title: 'Bring your ID and your receiver’s details', body: 'A valid government photo ID, plus your receiver’s full name, country and how they want to collect. The agent verifies you under our anti-money-laundering program.' },
        { title: 'Review the written disclosure, then pay', body: 'You see the fee, exchange rate, any taxes and the exact amount delivered before any money changes hands. You can decline at no cost.' },
        { title: 'Share the reference number', body: 'Your receipt carries a reference number. Your receiver uses it, with their ID, to collect by cash pickup, bank deposit or mobile wallet.' },
      ],
    },
  ], { eyebrow: 'How it works', title: 'What happens at the agent', subtitle: 'Three steps, one visit. The agent does the regulated work with you, face to face.' }),
  section([
    {
      type: 'cards', columns: 4,
      items: [
        { title: 'In your neighborhood', html: 'Authorized agents are local businesses: grocery stores, phone shops and other shops in your community.' },
        { title: 'Licensed and accountable', html: 'Every agent operates under World Direct Link&rsquo;s state licenses, federal registration and compliance program.' },
        { title: 'Nothing hidden', html: 'A written pre-payment disclosure with fee, rate and amount delivered. You decide before you pay.' },
        { title: 'Help from a person', html: 'Questions about a transfer go to the agent who sent it, backed by our team in Georgia.' },
      ],
    },
  ], { background: 'muted', eyebrow: 'Why an agent', title: 'Sent by a person you can see', subtitle: 'The protections of a licensed transfer, delivered in your neighborhood.' }),
  { type: 'module', module: 'home.network' },
  { type: 'module', module: 'home.prepare' },
  { type: 'module', module: 'home.help' },
  {
    type: 'section', layout: 'split', eyebrow: 'Questions', title: 'About visiting an agent',
    columns: [[
      {
        type: 'accordion',
        items: [
          { q: 'Can I send money on this website or through an app?', a: 'No. World Direct Link transfers are completed in person at an authorized agent. The website helps you find the nearest agent, understand what to bring, and see where your family can collect.' },
          { q: 'How much will it cost?', a: 'Fees and exchange rates depend on the destination, amount and delivery method. Your agent shows them in a written pre-payment disclosure before you pay, and you can decline at no cost.' },
          { q: 'How do I know an agent is genuine?', a: 'Every authorized location is listed in our locator and operates under World Direct Link, Corp.’s licenses (NMLS ID {{company.nmls}}). If a location is not in the locator, call us before sending.' },
          { q: 'I already sent money. How do I check on it?', a: 'Contact the agent who sent it, with the reference number on your receipt. Our support team can also help at {{company.tollFree}}.' },
          { q: 'What if something goes wrong?', a: 'Federal remittance rules give you error-resolution rights. Contact us first; if your complaint is not resolved, your state regulator’s contact details are on our Licenses page.' },
        ],
      },
    ]],
  },
  {
    type: 'cta', heading: 'Become a World Direct Link agent',
    subtext: 'Offer money transfers in your store with our compliance training, onboarding and settlement support.',
    buttons: [{ label: 'Apply now', href: '/us/agents/become-an-agent' }, { label: 'Agent resources', href: '/us/agents/resources' }],
  },
]);
