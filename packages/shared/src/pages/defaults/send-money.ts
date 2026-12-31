import { page } from './build';

export default page([
  { type: 'module', module: 'sendMoney.destinations' },
  {
    type: 'cta', heading: 'Ready to send money home?',
    subtext: 'Find your nearest authorized World Direct Link agent, or partner with us to serve your community.',
    buttons: [{ label: 'Find an agent', href: '/us/find-an-agent' }, { label: 'Become an agent', href: '/us/agents/become-an-agent' }],
  },
]);
