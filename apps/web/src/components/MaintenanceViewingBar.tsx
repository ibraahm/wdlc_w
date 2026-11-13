'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { maintenanceActionUrl } from '@wdlc/shared/public-site/maintenance';
import { VIEWING_COOKIE } from '@/lib/maintenance-cookies';

// Shown only to team members who unlocked the site during maintenance (the
// middleware sets the readable VIEWING_COOKIE for them), so nobody
// forgets the public is seeing the maintenance notice.
export default function MaintenanceViewingBar() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(new RegExp(`(?:^|;\\s*)${VIEWING_COOKIE}=1`).test(document.cookie));
  }, [pathname]);
  if (!show) return null;
  return (
    <div
      role="status"
      style={{
        position: 'fixed', left: 16, bottom: 16, zIndex: 60, maxWidth: 'calc(100vw - 32px)',
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px',
        padding: '10px 14px', borderRadius: 8, background: '#C9A84C', color: '#0B1F3A',
        fontSize: 13, fontWeight: 600, boxShadow: '0 10px 30px -10px rgba(11,31,58,.45)',
      }}
    >
      <span>Maintenance mode is on - visitors see the maintenance page.</span>
      <a href={maintenanceActionUrl('preview')} style={{ color: '#0B1F3A', textDecoration: 'underline' }}>View it</a>
      <a href={maintenanceActionUrl('lock')} style={{ color: '#0B1F3A', textDecoration: 'underline' }}>Lock this browser</a>
    </div>
  );
}
