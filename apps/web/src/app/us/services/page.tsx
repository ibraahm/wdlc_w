import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('services');

export default function Page() {
  return <ManagedPage pageKey="services" />;
}
