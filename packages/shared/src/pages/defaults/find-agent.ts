import { page } from './build';

export default page([
  { type: 'module', module: 'findAgent.finder' },
  { type: 'cta', heading: 'Want to join our authorized delegate network?', buttons: [{ label: 'Become an Agent', href: '/us/agents/become-an-agent' }] },
]);
