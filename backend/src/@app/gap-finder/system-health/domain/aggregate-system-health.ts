import type { GapFinderCronCatalogEntry } from './gap-finder-cron-catalog';

export interface SourceHealthRow {
  code: string;
  isActive: boolean;
  health: string;
  lastHealthcheck: string | null;
  lastLatencyMs: number | null;
  capabilities: string[];
}

export type CronLastStatus = 'ok' | 'error' | 'unknown';

export interface CronStamp {
  lastRunAt: string | null;
  lastResult: string | null;
}

export interface CronHealthRow {
  job: string;
  cronExpression: string;
  enabled: boolean;
  lastRunAt: string | null;
  lastResult: string | null;
  lastStatus: CronLastStatus;
}

export interface StuckRun {
  id: string;
  ticker: string;
  status: string;
  currentStep: string | null;
  updatedAt: string;
}

export interface RecentFailuresSummary {
  count: number;
  lastError: string | null;
}

export interface QuarantineGroup {
  ruleViolated: string;
  source: string;
  count: number;
}

export interface QuarantineSummary {
  total: number;
  groups: QuarantineGroup[];
}

export interface FxFreshnessRow {
  pair: string;
  rateDate: string;
  ingestedAt: string;
}

/** Maps a `source_registry` row (already `@Format`-ted by the get handler) to the pure shape. */
export function mapSourceRegistryRow(row: {
  code: string;
  isActive: boolean;
  health: string;
  lastHealthcheck: string | null | undefined;
  lastLatencyMs: number | null | undefined;
  capabilities: unknown;
}): SourceHealthRow {
  return {
    code: row.code,
    isActive: row.isActive,
    health: row.health,
    lastHealthcheck: row.lastHealthcheck ?? null,
    lastLatencyMs: row.lastLatencyMs ?? null,
    capabilities: Array.isArray(row.capabilities) ? (row.capabilities as string[]) : [],
  };
}

/**
 * Derives a cron's `lastStatus` from the `lastResult` summary's prefix (`'ok: ...'` /
 * `'error: ...'`, written by every scheduler via `stampCronRun`). `null` (never ran) → `'unknown'`
 * — sin-dato, never fabricated.
 */
export function deriveCronLastStatus(lastResult: string | null): CronLastStatus {
  if (lastResult === null) return 'unknown';
  if (lastResult.startsWith('ok:')) return 'ok';
  if (lastResult.startsWith('error:')) return 'error';
  return 'unknown';
}

/**
 * Joins the in-code cron catalogue (design D5 — the sole source of truth for WHAT crons exist)
 * with the key-value stamps read at query time. A cron with no stamp yet still yields a row
 * (`lastRunAt`/`lastResult: null`, `lastStatus: 'unknown'`) — never an absent/fabricated entry.
 */
export function buildCronHealthRows(
  catalog: readonly GapFinderCronCatalogEntry[],
  stampsByJob: ReadonlyMap<string, CronStamp>,
  envLookup: (key: string) => string | undefined = (key) => process.env[key],
): CronHealthRow[] {
  return catalog.map((entry) => {
    const stamp = stampsByJob.get(entry.job) ?? { lastRunAt: null, lastResult: null };

    return {
      job: entry.job,
      cronExpression: entry.cronExpression,
      enabled: envLookup(entry.envGate) !== 'false',
      lastRunAt: stamp.lastRunAt,
      lastResult: stamp.lastResult,
      lastStatus: deriveCronLastStatus(stamp.lastResult),
    };
  });
}

/**
 * Runs non-terminal (`QUEUED`/`RUNNING`) with `updatedAt` older than `staleRunMinutes` — the
 * EXACT SAME threshold the janitor sweeps by (imported from `GapFinderStudyRunJanitorService`,
 * single source of truth, design D6). A fresh run is excluded.
 */
export function aggregateStuckRuns(
  nonTerminalRuns: readonly {
    id: string;
    ticker: string;
    status: string;
    currentStep: string | null;
    updatedAt: string | null;
  }[],
  staleRunMinutes: number,
  now: Date,
): StuckRun[] {
  const cutoff = now.getTime() - staleRunMinutes * 60_000;

  return nonTerminalRuns
    .filter((run) => {
      const updatedAt = run.updatedAt ? new Date(run.updatedAt).getTime() : NaN;
      return !Number.isNaN(updatedAt) && updatedAt < cutoff;
    })
    .map((run) => ({
      id: run.id,
      ticker: run.ticker,
      status: run.status,
      currentStep: run.currentStep ?? null,
      updatedAt: run.updatedAt as string,
    }));
}

/**
 * Counts `FAILED` runs whose `finishedAt` falls within `recentFailuresDays`, exposing the MOST
 * RECENT one's `error`. Honesty scope (BR-016/017/018): gate failures never created a run, so
 * they can never appear here — this counts only runs that passed the gates and failed/hung after.
 */
export function aggregateRecentFailures(
  failedRuns: readonly { finishedAt: string | null; error: string | null }[],
  recentFailuresDays: number,
  now: Date,
): RecentFailuresSummary {
  const cutoff = now.getTime() - recentFailuresDays * 24 * 60 * 60_000;

  const withinWindow = failedRuns
    .filter((run) => run.finishedAt !== null && new Date(run.finishedAt).getTime() >= cutoff)
    .sort(
      (a, b) =>
        new Date(b.finishedAt as string).getTime() - new Date(a.finishedAt as string).getTime(),
    );

  return {
    count: withinWindow.length,
    lastError: withinWindow[0]?.error ?? null,
  };
}

/**
 * Groups unresolved (`isResolved = false`, BR-005) ingestion-quarantine rows by
 * `(ruleViolated, source)`. `total: 0` on an empty tray is a REAL positive zero (the table exists
 * and is empty), never sin-dato.
 */
export function aggregateQuarantine(
  unresolvedRows: readonly { ruleViolated: string; source: string }[],
): QuarantineSummary {
  const groupsByKey = new Map<string, QuarantineGroup>();

  for (const row of unresolvedRows) {
    const key = `${row.ruleViolated}::${row.source}`;
    const existing = groupsByKey.get(key);

    if (existing) {
      existing.count += 1;
    } else {
      groupsByKey.set(key, { ruleViolated: row.ruleViolated, source: row.source, count: 1 });
    }
  }

  return { total: unresolvedRows.length, groups: Array.from(groupsByKey.values()) };
}

/**
 * The most recent `fx_rate` row per distinct `(baseCurrency, quoteCurrency)` pair by `rateDate`
 * (date string, lexicographically comparable YYYY-MM-DD). An empty table yields `[]` — never a
 * fabricated pair or date.
 */
export function aggregateFxFreshness(
  rows: readonly {
    baseCurrency: string;
    quoteCurrency: string;
    rateDate: string;
    ingestedAt: string;
  }[],
): FxFreshnessRow[] {
  const latestByPair = new Map<string, FxFreshnessRow>();

  for (const row of rows) {
    const pair = `${row.baseCurrency}/${row.quoteCurrency}`;
    const existing = latestByPair.get(pair);

    if (!existing || row.rateDate > existing.rateDate) {
      latestByPair.set(pair, { pair, rateDate: row.rateDate, ingestedAt: row.ingestedAt });
    }
  }

  return Array.from(latestByPair.values());
}
