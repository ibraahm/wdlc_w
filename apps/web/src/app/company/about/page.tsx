import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('about');

export default function Page() {
  return <ManagedPage pageKey="about" />;
}
