import { page } from './build';

export default page([
  {
    type: 'hero', eyebrow: 'Regulatory information', title: 'Licenses & Regulatory Disclosures',
    subtitle: '{{company.legalName}} is a state-licensed money transmitter and FinCEN-registered Money Services Business.',
  },
  { type: 'module', module: 'licenses.register' },
]);
