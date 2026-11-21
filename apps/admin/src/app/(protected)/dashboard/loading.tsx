import { HeaderSkeleton, CardsSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
export default function Loading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <HeaderSkeleton />
      <CardsSkeleton count={3} />
      <TableSkeleton rows={6} cols={4} />
    </div>
  );
}
