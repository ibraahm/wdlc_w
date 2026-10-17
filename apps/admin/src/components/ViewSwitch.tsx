import Link from 'next/link';

// Two-or-more-way switch between related lists on one page (links, so each
// view has its own URL and works with back/forward).
export default function ViewSwitch({ options, active }: { options: { href: string; label: string }[]; active: string }) {
  return (
    <div className="inline-flex rounded-lg border border-smoke bg-white p-1" role="tablist">
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          role="tab"
          aria-selected={o.href === active}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
            o.href === active ? 'bg-navy text-ivory' : 'text-gray-600 hover:text-navy'
          }`}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}
