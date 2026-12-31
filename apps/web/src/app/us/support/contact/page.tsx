import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { CONTACT_MODULES } from '@/page-modules/forms';

export const generateMetadata = () => managedMetadata('contact');

export default function Page() {
  return <ManagedPage pageKey="contact" parts={CONTACT_MODULES} />;
}
