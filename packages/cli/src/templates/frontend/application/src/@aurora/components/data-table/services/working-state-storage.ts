import type { WorkingStateParams } from '../lib/parse-working-state';

const STORAGE_KEY_PREFIX = 'au-data-table-working-state:';

const STORED_PARAM_KEYS = ['search', 'sort', 'page', 'size', 'filter', 'view'] as const;

function storageKey(tableId: string): string {
  return `${STORAGE_KEY_PREFIX}${tableId}`;
}

/**
 * The copy lives in `sessionStorage`: it survives a reload of the tab but not a new session, which
 * starts from the active view instead of bringing back a forgotten search. It holds the URL form of the state on purpose: a restore goes through the same parser as
 * the URL, so a stale copy is discarded by the same rules. Every access degrades to "no copy".
 */
export function readWorkingStateCopy(tableId: string): WorkingStateParams | null {
  try {
    const stored = sessionStorage.getItem(storageKey(tableId));
    if (stored === null) return null;

    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

    const record = parsed as Record<string, unknown>;
    const copy: WorkingStateParams = {};
    for (const key of STORED_PARAM_KEYS) {
      const value = record[key];
      if (typeof value === 'string') copy[key] = value;
    }
    return copy;
  } catch {
    return null;
  }
}

export function writeWorkingStateCopy(tableId: string, params: WorkingStateParams): void {
  try {
    sessionStorage.setItem(storageKey(tableId), JSON.stringify(params));
  } catch {
    // Storage may be blocked or full; the URL remains the source of truth.
  }
}
