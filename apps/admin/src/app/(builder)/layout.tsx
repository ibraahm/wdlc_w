import { FeedbackProvider } from '@/components/ui/Feedback';
import { requireSession } from '@/lib/page';

// The page builder takes the whole window: no sidebar, no top bar. It is
// still a signed-in screen, and still under /pages for the middleware.
export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <FeedbackProvider>{children}</FeedbackProvider>;
}
