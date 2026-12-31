import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('agentResources');

export default function Page() {
  return <ManagedPage pageKey="agentResources" />;
}
