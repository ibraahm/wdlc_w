import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('licenses');

export default function Page() {
  return <ManagedPage pageKey="licenses" />;
}
