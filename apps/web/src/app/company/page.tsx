import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { COMPANY_MODULES } from '@/page-modules/company';

export const generateMetadata = () => managedMetadata('company');

export default function Page() {
  return <ManagedPage pageKey="company" parts={COMPANY_MODULES} />;
}
