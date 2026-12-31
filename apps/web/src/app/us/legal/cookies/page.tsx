import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('cookies');

export default function Page() {
  return <ManagedPage pageKey="cookies" />;
}
