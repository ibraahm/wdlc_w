import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import SendMoneyDestinations from './_body';

export const generateMetadata = () => managedMetadata('sendMoney');

export default function Page() {
  return <ManagedPage pageKey="sendMoney" parts={{ 'sendMoney.destinations': SendMoneyDestinations }} />;
}
