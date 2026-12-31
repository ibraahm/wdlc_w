import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('help');

export default function Page() {
  return <ManagedPage pageKey="help" />;
}
