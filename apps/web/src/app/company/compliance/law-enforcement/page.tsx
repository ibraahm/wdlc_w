import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('lawEnforcement');

export default function Page() {
  return <ManagedPage pageKey="lawEnforcement" />;
}
