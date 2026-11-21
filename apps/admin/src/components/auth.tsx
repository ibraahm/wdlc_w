import type { ReactNode } from 'react';
import Link from 'next/link';

// The pieces every signed-out screen (sign in, forgot and reset password) shares.

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children && <p className="mt-1.5 text-muted">{children}</p>}
    </div>
  );
}

export const AUTH_FORM = 'space-y-5';


/** The link, or link-like button, under an auth form. */
export function AuthFooterLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: ReactNode }) {
  return (
    <p className="mt-6 text-center">
      {href ? (
        <Link href={href} className="link">{children}</Link>
      ) : (
        <button type="button" onClick={onClick} className="link">{children}</button>
      )}
    </p>
  );
}
