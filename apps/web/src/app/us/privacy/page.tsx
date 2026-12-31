import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('privacy');

export default function Page() {
  return <ManagedPage pageKey="privacy" />;
}
