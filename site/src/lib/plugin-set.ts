// The plugin set lives in the browser tab (FR-037).
import { useSyncExternalStore } from 'react';

const KEY = 'km-set';
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let current: string[] | null = null;

function read(): string[] {
  if (current) return current;
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    current = Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : EMPTY;
  } catch {
    current = EMPTY;
  }
  return current;
}
export function writeSet(next: string[]): void {
  current = [...new Set(next)];
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked: the set still works until the page is left.
  }
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  // A page restored by the Back button may hold an older set.
  const refresh = (e: PageTransitionEvent) => { if (e.persisted) { current = null; listener(); } };
  listeners.add(listener);
  addEventListener('pageshow', refresh);
  return () => { listeners.delete(listener); removeEventListener('pageshow', refresh); };
}
export const usePluginSet = () => useSyncExternalStore(subscribe, read, () => EMPTY);
const never = () => () => {};
/** False in the generated page and during start-up, true once the browser has taken over. */
export const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);
