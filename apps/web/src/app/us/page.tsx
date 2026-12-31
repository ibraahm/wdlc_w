import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('home');

export default function Page() {
  return <ManagedPage pageKey="home" />;
}
