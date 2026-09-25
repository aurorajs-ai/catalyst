/**
 * Shared execution plumbing for the three report widgets (design D9, tasks.md 4.4-4.9).
 *
 * Every widget resolves its configured relative periods into `within` filters
 * on EVERY run/refresh (D8: a period is never stored resolved) and narrows its
 * `unknown` config input to its own typed shape via the SAME structural
 * validator the editor uses (group 3) — no widget writes its own ad-hoc
 * shape check. This is the one seam tasks 4.10/4.11 (out of this run) extend
 * with the classified failure states, without touching how a widget resolves
 * its periods or reads its config.
 *
 * No Angular imports — pure functions, unit-tested indirectly through each
 * widget's component spec (a broken mapping breaks the filters a mocked
 * `mutate` call receives).
 */
import type { ReportFilter, WidgetConfigValidation } from '@aurora';
import { resolvePreviousPeriod, resolveRelativePeriod } from './relative-period';
import type { ReportWidgetFilters } from './report-widget-config.types';

/**
 * Narrows `config` to `T` when the widget's own structural validator accepts it
 * (D7 phase 1, no context — the columns/filter-descriptor phases run after
 * execution or in the editor only). Returns `null` on ANY structural failure —
 * task 4.11 is what turns that into the visible "configuration out of date"
 * state; this run only needs the seam.
 */
export function parseWidgetConfig<T>(
  config: unknown,
  validate: (config: unknown) => WidgetConfigValidation,
): T | null {
  return validate(config).valid ? (config as T) : null;
}

/** Resolves every configured filter into a `within` filter for the PRIMARY execution. */
export function resolvePrimaryFilters(filters: ReportWidgetFilters, now: Date): ReportFilter[] {
  return Object.entries(filters).map(([id, period]) => {
    const { from, to } = resolveRelativePeriod(period, now);
    return { id, operator: 'within', value: { from, to } };
  });
}

/**
 * Resolves every configured filter into a `within` filter for the Value widget's
 * COMPARISON execution — each period shifted one step further back (D8: rolling
 * re-anchors at the primary window's own `from`; calendar decrements `offset`).
 */
export function resolveComparisonFilters(filters: ReportWidgetFilters, now: Date): ReportFilter[] {
  return Object.entries(filters).map(([id, period]) => {
    const { from, to } = resolvePreviousPeriod(period, now);
    return { id, operator: 'within', value: { from, to } };
  });
}
