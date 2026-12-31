import ManagedPage, { managedMetadata } from '@/components/ManagedPage';

export const generateMetadata = () => managedMetadata('sendMoney');

export default function Page() {
  return <ManagedPage pageKey="sendMoney" />;
}
