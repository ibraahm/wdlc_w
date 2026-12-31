import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('accessibility');

export default function Page() {
  return <ManagedPage pageKey="accessibility" />;
}
