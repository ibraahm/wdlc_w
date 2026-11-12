import { requireSession } from '@/lib/page';
import { TRAINING_TABS, tabsFor } from '@/lib/routes';
import TrainingTabs from '@/features/training/TrainingTabs';

// Tabs replace a long sidebar list for the Training section. A role left with
// a single tab (regional officers only have Reports) sees no tab strip.
export default async function TrainingLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <div>
      <TrainingTabs tabs={tabsFor(user, TRAINING_TABS)} />
      {children}
    </div>
  );
}
