import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import AgentApplication from './_body';

export const generateMetadata = () => managedMetadata('becomeAgent');

export default function Page() {
  return <ManagedPage pageKey="becomeAgent" parts={{ 'becomeAgent.application': AgentApplication }} />;
}
