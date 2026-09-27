/**
 * Shared execution plumbing for the three report widgets (design D9, tasks.md 4.4-4.11).
 *
 * Every widget resolves its configured relative periods into `within` filters
 * on EVERY run/refresh (D8: a period is never stored resolved) and narrows its
 * `unknown` config input to its own typed shape via the SAME structural
 * validator the editor uses (group 3) — no widget writes its own ad-hoc
 * shape check.
 *
 * `classifyReportExecutionError` and `extractReportId` are the classification
 * seam tasks 4.10/4.11 add: every widget calls the FIRST on its execution
 * subscription's `error` callback (never on message text — D9 "Alternatives
 * rejected") and the SECOND to build its catalog link regardless of the
 * config's overall structural validity.
 *
 * No Angular imports — pure functions (plus the `@apollo/client/errors` peer,
 * a library, not a framework dependency), unit-tested indirectly through each
 * widget's component spec (a broken mapping breaks the filters a mocked
 * `mutate` call receives, and a broken classification breaks the failure
 * state a mocked rejection produces).
 */
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import type { GraphQLFormattedError } from 'graphql';

import type { ReportFilter, WidgetConfigValidation } from '@aurora';
import { resolvePreviousPeriod, resolveRelativePeriod } from './relative-period';
import type { ReportWidgetFilters } from './report-widget-config.types';

/**
 * The three execution-rejection failure states a report widget can show,
 * distinct from "configuration out of date" (D9). `'error'` is the generic
 * state — used for anything that is NOT a typed not-found/forbidden rejection,
 * including the report engine's own selection-validation error: it extends
 * plain `Error`, so on the wire it carries no `originalError` extension at
 * all (D9 "Alternatives rejected").
 */
export type ReportExecutionErrorKind = 'not-found' | 'forbidden' | 'error';

/** Reads `extensions.originalError.statusCode` off one formatted GraphQL error. */
function originalErrorStatusCode(error: GraphQLFormattedError): number | undefined {
  const extensions = error.extensions as Record<string, unknown> | undefined;
  if (!extensions) return undefined;
  const originalError = extensions['originalError'] as Record<string, unknown> | undefined;
  if (!originalError) return undefined;
  const statusCode = originalError['statusCode'];
  return typeof statusCode === 'number' ? statusCode : undefined;
}

/**
 * Classifies an execution rejection reaching a widget's `subscribe({ error })`
 * callback. A NestJS `NotFoundException` (BR-REPORT-007) or `ForbiddenException`
 * (missing cube permission) is formatted by Apollo Server with a typed
 * `extensions.originalError.statusCode` of 404/403 respectively — those two
 * map to their named states. Everything else, including a rejected
 * `CombinedGraphQLErrors` with no such extension (the engine's selection
 * validation, BR-REPORT-006) and any non-GraphQL rejection, maps to the
 * generic `'error'` state. Message text is never inspected.
 */
export function classifyReportExecutionError(err: unknown): ReportExecutionErrorKind {
  if (CombinedGraphQLErrors.is(err)) {
    for (const graphqlError of err.errors) {
      const statusCode = originalErrorStatusCode(graphqlError);
      if (statusCode === 404) return 'not-found';
      if (statusCode === 403) return 'forbidden';
    }
  }
  return 'error';
}

/**
 * Reads `reportId` straight off an unknown config value, with NO validation —
 * used only to build the widget's catalog link (D9), which must keep working
 * even while the configuration is otherwise "out of date" (e.g. a stale
 * `version`), as long as `reportId` itself is still a string. Returns `null`
 * when the value is not an object or `reportId` is not a string — there is
 * nothing to link to.
 */
export function extractReportId(config: unknown): string | null {
  if (typeof config !== 'object' || config === null) return null;
  const reportId = (config as Record<string, unknown>)['reportId'];
  return typeof reportId === 'string' ? reportId : null;
}

/**
 * Narrows `config` to `T` when the widget's own structural validator accepts it
 * (D7 phase 1, no context — the columns/filter-descriptor phases run after
 * execution or in the editor only). Returns `null` on ANY structural failure,
 * which every widget turns into the visible "configuration out of date" state
 * with no execution call (D7 phase 1: "A failure here MUST prevent the
 * execution").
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
