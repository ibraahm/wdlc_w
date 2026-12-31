import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { HELP_MODULES } from '@/page-modules/help';

export const generateMetadata = () => managedMetadata('help');

export default function Page() {
  return <ManagedPage pageKey="help" parts={HELP_MODULES} />;
}
