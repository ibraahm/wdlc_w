export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="on-dark auth">
      <div className="brand mb-6">
        <span className="brand-mark" aria-hidden="true">W</span>
        <span>
          <span className="brand-name text-lg">World Direct Link</span>
          <span className="brand-sub">Admin Console</span>
        </span>
      </div>
      <main className="on-light auth-card">{children}</main>
      <p className="mt-6 text-center text-xs text-white/70">
        &copy; {new Date().getFullYear()} World Direct Link, Corp. · Internal Use Only
      </p>
    </div>
  );
}
