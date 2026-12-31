import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('terms');

export default function Page() {
  return <ManagedPage pageKey="terms" />;
}
