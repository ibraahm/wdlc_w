import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('report');

export default function Page() {
  return <ManagedPage pageKey="report" />;
}
