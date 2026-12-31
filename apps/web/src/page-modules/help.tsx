import type { ModuleComponents } from './shared';

/** The Help Center's search field. Shown disabled until the help articles it would search exist. */
export function HelpSearch() {
  return (
    <div className="relative">
      <svg aria-hidden="true" className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
      </svg>
      <input type="search" disabled placeholder="Search help articles…" aria-label="Search help articles" className="input pl-11" />
    </div>
  );
}

export const HELP_MODULES: ModuleComponents = {
  'help.search': HelpSearch,
};
