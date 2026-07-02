/**
 * Pure filter and color helpers for the report catalog component.
 *
 * Extracted so they can be unit-tested in a plain Vitest environment without
 * Angular TestBed (no injection context required). Same pattern as
 * execute-report.mappers.ts and report-catalog.mappers.ts.
 *
 * Used by ReportCatalogComponent and its spec.
 */

import type { ReportDefinition } from '@aurora';
import { CATEGORY_COLORS } from '@aurora';

/** Fallback color used when a report has no category (should not happen post-reseed). */
const FALLBACK_COLOR = '#71717a';

/**
 * Filters a list of reports by a search query string.
 *
 * Matches against:
 *   - report.name (case-insensitive)
 *   - report.category.name (case-insensitive)
 *
 * Returns the full list when the query is empty or whitespace-only.
 *
 * Pure function — no signals, no side effects.
 */
export function filterReports(reports: ReportDefinition[], query: string): ReportDefinition[] {
  const q = query.toLowerCase().trim();
  if (!q) return reports;
  return reports.filter(
    (r) => r.name.toLowerCase().includes(q) || r.category?.name.toLowerCase().includes(q),
  );
}

/**
 * Resolves the display color for a report from the wire (D4).
 *
 * Priority:
 *   1. `report.category.color` — the authoritative color from the backend relation.
 *   2. `CATEGORY_COLORS[report.category.name]` — fallback if color is somehow empty.
 *   3. `FALLBACK_COLOR` (`#71717a`) — last resort for a missing/null category.
 *
 * The icon background tint is `categoryColorFromReport(report) + '21'` (13% alpha).
 *
 * Pure function — no signals, no side effects.
 */
export function categoryColorFromReport(report: ReportDefinition): string {
  const cat = report.category;
  if (!cat) return FALLBACK_COLOR;
  if (cat.color) return cat.color;
  return CATEGORY_COLORS[cat.name] ?? FALLBACK_COLOR;
}
