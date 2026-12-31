import { page, section } from './build';

export default page([
  { type: 'hero', eyebrow: 'Compliance', title: 'Compliance & Anti-Money Laundering', subtitle: 'How we meet our federal and state obligations.' },
  section([
    { type: 'text', style: 'small', html: '<p>Effective date: {{page.effectiveDate}}</p>' },
    {
      type: 'text', style: 'lead', space: 18,
      html: '<p>World Direct Link, Corp. maintains a comprehensive, risk-based compliance program designed to prevent the misuse of our services for money laundering, terrorist financing, or other illegal activity. Our program is approved by our Board of Directors, administered by our designated BSA/AML Compliance Officer, and reviewed independently on a regular basis.</p>',
    },
  ]),
  section([
    {
      type: 'checklist',
      items: [
        'Bank Secrecy Act (BSA) and Anti-Money Laundering (AML) policies',
        'USA PATRIOT Act obligations and Customer Identification',
        'OFAC sanctions screening on every transaction (sender and recipient)',
        'Currency Transaction Reports (CTRs) and Suspicious Activity Reports (SARs)',
        'Agent due diligence, training, and ongoing monitoring',
        'Five-year recordkeeping and regulatory cooperation',
      ],
    },
    { type: 'callout', variant: 'info', width: 'narrow', space: 32, html: "Every transaction is screened against OFAC's SDN and related lists, regardless of amount." },
  ], { background: 'muted', title: 'Our program covers' }),
  section([
    {
      type: 'cards', columns: 3,
      items: [
        { title: 'Fraud & Consumer Scams', html: 'Learn how to spot and avoid common money-transfer scams.', href: '/us/compliance/fraud' },
        { title: 'Report or File a Complaint', html: 'One intake for fraud, suspicious activity, transaction issues, refunds, and agent conduct.', href: '/us/compliance/report' },
        { title: 'Agent Regulatory Notices', html: 'Posting requirements and compliance updates for authorized delegates.', href: '/us/agents/resources#notices' },
        { title: 'Law Enforcement Requests', html: 'How to submit records requests, subpoenas, and warrants.', href: '/company/compliance/law-enforcement' },
        { title: 'Compliance Resources', html: 'References for customers, agents, and partners.', href: '/company/compliance/resources' },
      ],
    },
  ], { title: 'Explore our compliance resources' }),
]);
