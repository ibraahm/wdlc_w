import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('trust');

export default function Page() {
  return <ManagedPage pageKey="trust" />;
}
