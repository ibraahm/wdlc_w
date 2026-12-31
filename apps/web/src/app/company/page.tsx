import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('company');

export default function Page() {
  return <ManagedPage pageKey="company" />;
}
