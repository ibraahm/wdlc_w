import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { REPORT_MODULES } from '@/page-modules/forms';

export const generateMetadata = () => managedMetadata('report');

export default function Page() {
  return <ManagedPage pageKey="report" parts={REPORT_MODULES} />;
}
