export const MONETAG_DIRECT_LINK = 'https://uplcm.com/4/12452820';

const UNLOCK_STORAGE_KEY = 'pixeldrop_dl_unlock_ts';
const UNLOCK_WINDOW_MS = 120_000; // 2-minute unlock window per sponsor click

let inMemoryUnlockTs = 0;

export function isSponsorUnlocked(): boolean {
  const now = Date.now();
  if (inMemoryUnlockTs > 0 && now - inMemoryUnlockTs < UNLOCK_WINDOW_MS) {
    return true;
  }

  try {
    const raw = window.sessionStorage.getItem(UNLOCK_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (Number.isFinite(ts) && ts > 0 && now - ts < UNLOCK_WINDOW_MS) {
      inMemoryUnlockTs = ts;
      return true;
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }

  return false;
}

export function markSponsorUnlocked(): void {
  const now = Date.now();
  inMemoryUnlockTs = now;
  try {
    window.sessionStorage.setItem(UNLOCK_STORAGE_KEY, String(now));
  } catch {
    // Ignore storage access errors in restricted frames
  }
}
