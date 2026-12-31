import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import LicenseRegister from './_body';

export const generateMetadata = () => managedMetadata('licenses');

export default function Page() {
  return <ManagedPage pageKey="licenses" parts={{ 'licenses.register': LicenseRegister }} />;
}
