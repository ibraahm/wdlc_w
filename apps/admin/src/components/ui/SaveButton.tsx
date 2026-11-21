import { Button } from './Button';

/** Save button for a field that saves on its own: quiet until the field is edited, confirms briefly after saving. */
export function SaveButton({ dirty, pending, saved, onClick, size }: { dirty: boolean; pending: boolean; saved: boolean; onClick: () => void; size?: 'sm' }) {
  return (
    <Button variant={saved ? 'success' : dirty ? 'primary' : 'secondary'} size={size} onClick={onClick} disabled={pending || (!dirty && !saved)}>
      {pending ? 'Saving…' : saved ? 'Saved' : 'Save'}
    </Button>
  );
}
