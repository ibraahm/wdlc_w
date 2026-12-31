import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('complianceResources');

export default function Page() {
  return <ManagedPage pageKey="complianceResources" />;
}
