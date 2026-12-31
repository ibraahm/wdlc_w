import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('compliance');

export default function Page() {
  return <ManagedPage pageKey="compliance" />;
}
