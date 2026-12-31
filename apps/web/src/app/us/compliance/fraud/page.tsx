import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('fraud');

export default function Page() {
  return <ManagedPage pageKey="fraud" />;
}
