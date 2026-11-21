import type { ReactNode } from 'react';
import { cx } from './cx';

/** One headline number with its caption. */
export function StatCard({ label, value, sub, compact }: { label: string; value: ReactNode; sub?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('stat', compact && 'stat-compact')}>
      <StatBody label={label} value={value} sub={sub} />
    </div>
  );
}

/** The inside of a StatCard, for a stat that is a link. */
export function StatBody({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </>
  );
}
