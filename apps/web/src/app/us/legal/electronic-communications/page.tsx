import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('electronicCommunications');

export default function Page() {
  return <ManagedPage pageKey="electronicCommunications" />;
}
