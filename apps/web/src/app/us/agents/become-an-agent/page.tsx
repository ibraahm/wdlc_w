import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('becomeAgent');

export default function Page() {
  return <ManagedPage pageKey="becomeAgent" />;
}
