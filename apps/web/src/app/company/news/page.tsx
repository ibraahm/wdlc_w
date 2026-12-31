import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import NewsBody from './_body';

export const generateMetadata = () => managedMetadata('news');

export default function Page() {
  return <ManagedPage pageKey="news" parts={{ 'news.body': NewsBody }} />;
}
