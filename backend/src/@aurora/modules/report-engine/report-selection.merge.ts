import type { ExecuteReportParams, ReportSelection } from './report-cube.types.js';

/**
 * Merges stored defaults with runtime execution params into the effective
 * selection (design D2). Generic — used by any consumer executing a stored
 * instance, not just the reporting BC.
 *
 * - filters: stored filters whose id is NOT in the runtime list, then every
 *   runtime filter (a runtime filter REPLACES the stored one with the same id;
 *   it can never remove a stored default it does not name).
 * - sort: a non-empty runtime sort replaces the stored sort entirely; an absent
 *   or empty runtime sort keeps the stored sort.
 * - dimensions / measures: untouched — the stored selection decides them.
 *
 * Validation of the RESULT runs on the caller side (the merged/effective
 * selection), so a bad stored default and a bad runtime value fail identically.
 */
export function mergeRuntimeIntoSelection(
  stored: ReportSelection,
  runtime: ExecuteReportParams,
): ReportSelection {
  const runtimeFilterIds = new Set((runtime.filters ?? []).map((f) => f.id));
  const keptStoredFilters = (stored.filters ?? []).filter((f) => !runtimeFilterIds.has(f.id));
  const mergedFilters = [...keptStoredFilters, ...(runtime.filters ?? [])];

  const sort = runtime.sort && runtime.sort.length > 0 ? runtime.sort : (stored.sort ?? []);

  return {
    dimensions: stored.dimensions,
    measures: stored.measures,
    filters: mergedFilters.length > 0 ? mergedFilters : undefined,
    sort: sort.length > 0 ? sort : undefined,
  };
}
