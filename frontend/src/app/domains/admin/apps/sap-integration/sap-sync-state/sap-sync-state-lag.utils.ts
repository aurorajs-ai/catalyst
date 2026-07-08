// #region AI customizations

/**
 * Computes a human-readable lag string from a lastSyncAt ISO timestamp.
 * Returns "—" when lastSyncAt is null/undefined (never synced).
 * Pure function — receives nowMs so callers can inject the current time
 * (makes it testable without mocking Date).
 */
export function formatSyncLag(lastSyncAt: string | null | undefined, nowMs: number): string {
  if (!lastSyncAt) return '—';

  const diffMs = nowMs - new Date(lastSyncAt).getTime();
  if (diffMs < 0) return '< 1 min';

  const totalSeconds = Math.floor(diffMs / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;

  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) return `${totalHours} h`;

  const totalDays = Math.floor(totalHours / 24);
  return `${totalDays} d`;
}

/**
 * Returns the lag in whole seconds as a numeric value for TanStack sorting.
 * Returns Infinity when lastSyncAt is null/undefined (never synced → most stale).
 */
export function lagSeconds(lastSyncAt: string | null | undefined, nowMs: number): number {
  if (!lastSyncAt) return Infinity;
  const diffMs = nowMs - new Date(lastSyncAt).getTime();
  return diffMs < 0 ? 0 : Math.floor(diffMs / 1000);
}

// #endregion
