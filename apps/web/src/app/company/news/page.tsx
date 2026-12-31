import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('news');

export default function Page() {
  return <ManagedPage pageKey="news" />;
}
