import Link from 'next/link';

const STEPS = [
  { key: 'applications', href: '/applications', label: 'Applications', detail: 'Review new leads: owner, address, products and review flags.' },
  { key: 'dd', href: '/agent-dd', label: 'Due Diligence', detail: 'Complete the file: documents, risk, expiry and review dates.' },
  { key: 'locations', href: '/agents', label: 'Agent Locations', detail: 'Publish to the map: keep addresses, phone numbers and pins accurate.' },
] as const;

type StepKey = (typeof STEPS)[number]['key'];

// One-line stepper showing where this page sits in the onboarding workflow
// (application -> due diligence -> published location). Each step links to its page.
export default function OnboardingFlow({ active }: { active: StepKey }) {
  const activeIndex = STEPS.findIndex((step) => step.key === active);

  return (
    <nav aria-label="Agent onboarding workflow">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {STEPS.map((step, index) => {
          const isActive = index === activeIndex;
          const isDone = index < activeIndex;
          return (
            <li key={step.key} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true" className="text-gray-300">→</span>}
              <Link
                href={step.href}
                title={step.detail}
                aria-current={isActive ? 'step' : undefined}
                className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 transition-colors ${
                  isActive
                    ? 'border-navy bg-navy text-ivory'
                    : 'border-smoke bg-white text-gray-600 hover:border-gold hover:text-navy'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive ? 'bg-gold text-navy' : isDone ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                  aria-hidden="true"
                >
                  {isDone ? '✓' : index + 1}
                </span>
                <span className="font-medium">{step.label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
