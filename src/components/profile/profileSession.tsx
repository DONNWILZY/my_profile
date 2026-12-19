//src\profile\profileSession.tsx

import {useSyncExternalStore} from 'react';
import {owner} from './profileData';

export type Viewer = {id: string; name: string; isOwner: boolean};

/** Where the "Sign in" links on the profile point. TODO: set to your real sign-in route. */
export const signInPath = '/login';

/**
 * TODO: connect your real authentication here.
 * Return the signed-in user, or null when signed out. Set `isOwner` only for your own account
 * (for example `user.id === OWNER_ID` from your backend).
 *
 * This is the only place the profile reads "who is signed in". Hiding the note composer in the browser is
 * a convenience, not protection: your server must also reject notes that aren't from the owner.
 */
export function useAuthViewer(): Viewer | null {
  return null;
}

/* ---------- preview mode (development, or VITE_PROFILE_PREVIEW=true) ---------- */

export const previewEnabled = import.meta.env.DEV || import.meta.env.VITE_PROFILE_PREVIEW === 'true';

type Mode = 'owner' | 'member' | 'guest';
const KEY = 'profile.preview-viewer';
const listeners = new Set<() => void>();

function readMode(): Mode {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'owner' || value === 'member' || value === 'guest' ? value : 'owner';
  } catch {
    return 'owner';
  }
}

function setMode(mode: Mode) {
  try { localStorage.setItem(KEY, mode); } catch { /* storage blocked */ }
  listeners.forEach(listener => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {listeners.delete(callback); window.removeEventListener('storage', callback);};
}

const previewViewers: Record<Mode, Viewer | null> = {
  owner: {id: owner.id, name: owner.name, isOwner: true},
  member: {id: 'member-demo', name: 'Demo Member', isOwner: false},
  guest: null,
};

export function useViewer(): Viewer | null {
  const real = useAuthViewer();
  const mode = useSyncExternalStore(subscribe, readMode, () => 'owner' as Mode);
  if (real) return real;
  return previewEnabled ? previewViewers[mode] : null;
}

/** Floating "Preview as" control so you can try the owner, member and signed-out views. Hidden once real auth returns a user. */
export function PreviewSwitcher() {
  const real = useAuthViewer();
  const mode = useSyncExternalStore(subscribe, readMode, () => 'owner' as Mode);
  if (!previewEnabled || real) return null;
  return <div role="group" aria-label="Preview this page as" className="fixed bottom-4 left-4 z-50 flex items-center gap-1 rounded-full bg-slate-900 p-1 text-xs text-white shadow-lg">
    <span className="px-3 text-slate-300">Preview as</span>
    {(['owner', 'member', 'guest'] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
      className={`rounded-full px-3 py-1.5 font-semibold capitalize transition ${mode === value ? 'bg-white text-slate-900' : 'text-slate-200 hover:bg-white/10'}`}>{value === 'guest' ? 'Signed out' : value}</button>)}
  </div>;
}
