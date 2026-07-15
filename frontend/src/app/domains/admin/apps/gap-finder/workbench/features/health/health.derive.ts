/**
 * Pure presentational derives for the V8 "Salud del sistema" page (design D8). The page owns
 * these (design D5/D8: pages own strings/derives, children are dumb renderers) — mirrors
 * `postmortem.derive.ts`'s pairing with its page.
 */
import { GapFinderSourceRegistryHealthEnum } from '@src/src/app/aurora.types';
import type { FxFreshness, PipelineHealth } from '../../data-access/system-health.graphql';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import type { WorkbenchState } from '../../ui/workbench-page-shell/workbench-page-shell.component';

// ─── Source badge (task 10.1) ───────────────────────────────────────────────

export type SourceHealthTone = 'success' | 'warning' | 'destructive' | 'muted';

/**
 * Tone for the source-health badge (design D8 mockup: Éxito/Degradado/Caído + punto de color). An
 * inactive source is administratively switched off (D2) — its `health` reading is stale by
 * definition, so it renders muted/sin-dato regardless of the last measured value.
 */
export function deriveSourceHealthTone(
  health: GapFinderSourceRegistryHealthEnum,
  isActive: boolean,
): SourceHealthTone {
  if (!isActive) return 'muted';
  if (health === GapFinderSourceRegistryHealthEnum.HEALTHY) return 'success';
  if (health === GapFinderSourceRegistryHealthEnum.DEGRADED) return 'warning';
  if (health === GapFinderSourceRegistryHealthEnum.DOWN) return 'destructive';
  return 'muted'; // UNKNOWN — never checked, honest sin-dato (design D1/D8)
}

export const SOURCE_HEALTH_LABEL_KEY = {
  HEALTHY: 'StatusHealthy',
  DEGRADED: 'StatusDegraded',
  DOWN: 'StatusDown',
  UNKNOWN: 'StatusUnknown',
} as const;

export type SourceHealthLabelKey =
  (typeof SOURCE_HEALTH_LABEL_KEY)[keyof typeof SOURCE_HEALTH_LABEL_KEY];

/** i18n key suffix for the badge label — the page resolves `gap-finder.health.<key>` (design D8). */
export function deriveSourceHealthLabelKey(
  health: GapFinderSourceRegistryHealthEnum,
  isActive: boolean,
): SourceHealthLabelKey {
  if (!isActive) return SOURCE_HEALTH_LABEL_KEY.UNKNOWN;
  if (health === GapFinderSourceRegistryHealthEnum.HEALTHY) return SOURCE_HEALTH_LABEL_KEY.HEALTHY;
  if (health === GapFinderSourceRegistryHealthEnum.DEGRADED) {
    return SOURCE_HEALTH_LABEL_KEY.DEGRADED;
  }
  if (health === GapFinderSourceRegistryHealthEnum.DOWN) return SOURCE_HEALTH_LABEL_KEY.DOWN;
  return SOURCE_HEALTH_LABEL_KEY.UNKNOWN;
}

// ─── Latency cell ───────────────────────────────────────────────────────────

/**
 * Latency display for a source row: `null` (never checked / no real round-trip), `DOWN` (no
 * healthy round-trip to measure, design D1), or an INACTIVE source (administratively switched
 * off, D2 — its last measured latency is stale by definition, same rationale as
 * `deriveSourceHealthTone`) all render "—"; otherwise the es-ES formatted ms.
 */
export function deriveLatencyLabel(
  lastLatencyMs: number | null,
  health: GapFinderSourceRegistryHealthEnum,
  isActive: boolean,
): string {
  if (lastLatencyMs === null || health === GapFinderSourceRegistryHealthEnum.DOWN || !isActive) {
    return '—';
  }
  return `${formatEsNumber(lastLatencyMs, 0)} ms`;
}

// ─── Source type from capabilities ──────────────────────────────────────────

export const SOURCE_TYPE = {
  FUNDAMENTALS: 'FUNDAMENTALS',
  FX: 'FX',
} as const;

export type SourceTypeKind = (typeof SOURCE_TYPE)[keyof typeof SOURCE_TYPE];

const FUNDAMENTALS_CAPABILITIES: ReadonlySet<string> = new Set([
  'fundamentals',
  'estimates',
  'peers',
  'profile',
]);

/**
 * Derives a coarse "type" label for a source from its declared `capabilities` (design D8 mockup
 * column "nombre + tipo"). Returns a known kind key the page translates
 * (`SOURCE_TYPE.FUNDAMENTALS`/`SOURCE_TYPE.FX`), the raw first capability when it matches no known
 * kind (future adapters, e.g. `marketaux`), or `'—'` when the source declares none.
 */
export function deriveSourceType(capabilities: readonly string[]): string {
  if (capabilities.length === 0) return '—';
  if (capabilities.some((capability) => FUNDAMENTALS_CAPABILITIES.has(capability))) {
    return SOURCE_TYPE.FUNDAMENTALS;
  }
  if (capabilities.includes('macro-series')) return SOURCE_TYPE.FX;
  return capabilities[0];
}

// ─── Cron badge ──────────────────────────────────────────────────────────────

export type CronStatusTone = 'success' | 'destructive' | 'muted';

/** Tone for the cron badge, from `lastStatus` ('ok'|'error'|'unknown', design D5). */
export function deriveCronStatusTone(lastStatus: string): CronStatusTone {
  if (lastStatus === 'ok') return 'success';
  if (lastStatus === 'error') return 'destructive';
  return 'muted';
}

export const CRON_STATUS_LABEL_KEY = {
  OK: 'CronStatusOk',
  ERROR: 'CronStatusError',
  UNKNOWN: 'CronStatusUnknown',
} as const;

export type CronStatusLabelKey = (typeof CRON_STATUS_LABEL_KEY)[keyof typeof CRON_STATUS_LABEL_KEY];

export function deriveCronStatusLabelKey(lastStatus: string): CronStatusLabelKey {
  if (lastStatus === 'ok') return CRON_STATUS_LABEL_KEY.OK;
  if (lastStatus === 'error') return CRON_STATUS_LABEL_KEY.ERROR;
  return CRON_STATUS_LABEL_KEY.UNKNOWN;
}

// ─── Shell state ─────────────────────────────────────────────────────────────

/**
 * `loading` while fetching; `error` after a failed fetch; `normal` otherwise. No `empty` state:
 * `sources[]` is always populated from boot seeding (the fmp/fred source-registry seeders,
 * design.md Context) and `crons[]` is always populated from the in-code catalogue joined with
 * key-value stamps (design D5 — a cron that never ran still appears, `lastStatus: 'unknown'`) — an
 * empty payload here would signal a real fetch/backend defect, not a legitimate "no data yet", so
 * surfacing it as `error` (via the caught exception path) is more honest than a soft empty state
 * that would invite a no-op retry loop.
 */
export function deriveHealthShellState(args: { loading: boolean; error: boolean }): WorkbenchState {
  if (args.loading) return 'loading';
  if (args.error) return 'error';
  return 'normal';
}

// ─── Pipeline row (task 10.3b) ───────────────────────────────────────────────

/**
 * Relative age in Spanish (e.g. "hace 45 min") for a stuck study-run's `updatedAt` (design D8).
 * `nowMs` is injected (never `Date.now()`/`new Date()` inside a template or a hidden call) so the
 * function stays pure and testable — the project rule against hidden globals in templates.
 * Fixed es-ES phrasing regardless of UI language, same convention as `formatEsNumber`.
 */
export function deriveRelativeAgeEs(updatedAt: string, nowMs: number): string {
  const updatedMs = new Date(updatedAt).getTime();
  const diffMinutes = Math.max(0, Math.round((nowMs - updatedMs) / 60_000));
  if (diffMinutes < 1) return 'hace instantes';
  if (diffMinutes < 60) return `hace ${diffMinutes} min`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `hace ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  return `hace ${diffDays} d`;
}

/** Truncates a long `error` string for compact display (`recentFailures.lastError`, design D8). */
export function truncateError(error: string | null, maxLength = 80): string | null {
  if (error === null) return null;
  if (error.length <= maxLength) return error;
  return `${error.slice(0, maxLength - 1)}…`;
}

/** Stable alphabetic ordering of FX pairs for the freshness card (design D8, "orden de pares"). */
export function sortFxFreshnessByPair(rows: readonly FxFreshness[]): FxFreshness[] {
  return [...rows].sort((a, b) => a.pair.localeCompare(b.pair));
}

export type QuarantineTone = 'success' | 'warning';

/**
 * Positive-vs-attention tone for the quarantine total: `0` is a REAL positive reading (design D5
 * — the tray exists and is empty), any pending count reads as attention-worthy.
 */
export function deriveQuarantineTone(total: number): QuarantineTone {
  return total === 0 ? 'success' : 'warning';
}

/**
 * The pipeline row shows an explicit positive state ("pipeline limpio") when there is nothing to
 * report, instead of falling through to a sin-dato/empty look (design D8: "estado positivo
 * explícito").
 */
export function derivePipelineIsClean(
  pipeline: Pick<PipelineHealth, 'stuckRuns' | 'recentFailures'>,
): boolean {
  return pipeline.stuckRuns.length === 0 && pipeline.recentFailures.count === 0;
}
