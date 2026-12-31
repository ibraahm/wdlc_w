import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('contact');

export default function Page() {
  return <ManagedPage pageKey="contact" />;
}
