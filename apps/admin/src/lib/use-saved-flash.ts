import { useEffect, useState } from 'react';

/** A "Saved" indicator that turns itself off after `ms`. */
export function useSavedFlash(ms = 2000): [saved: boolean, flash: () => void, clear: () => void] {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), ms);
    return () => clearTimeout(timer);
  }, [saved, ms]);
  return [saved, () => setSaved(true), () => setSaved(false)];
}
