import { page } from './build';

export default page([
  {
    type: 'hero', eyebrow: 'Agents & Partners', title: 'Become a World Direct Link Agent',
    subtitle: 'Partner with a licensed money transmitter. Earn commissions and serve your community.',
    buttons: [{ label: 'Start Your Application', href: '#apply' }],
  },
  { type: 'module', module: 'proof-bar' },
  { type: 'module', module: 'becomeAgent.application' },
]);
