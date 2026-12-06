'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { maintenanceActionUrl } from '@wdlc/shared/public-site/maintenance';
import { VIEWING_COOKIE } from '@/lib/maintenance-cookies';

// Shown only to team members who unlocked the site during maintenance (the
// middleware sets the readable VIEWING_COOKIE for them), so nobody forgets the
// public is seeing the maintenance notice. Reads a cookie, so it is the one
// piece here that must run in the browser.
export default function MaintenanceViewingBar() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(new RegExp(`(?:^|;\\s*)${VIEWING_COOKIE}=1`).test(document.cookie));
  }, [pathname]);
  if (!show) return null;
  return (
    <div className="mx-bar" role="status">
      <span>Maintenance mode is on - visitors see the maintenance page.</span>
      <a href={maintenanceActionUrl('preview')}>View it</a>
      <a href={maintenanceActionUrl('lock')}>Lock this browser</a>
    </div>
  );
}
