/**
 * i18n completeness for the report widgets' failure-state strings (tasks.md 4.13).
 *
 * `reporting.widgetState.*` — the "configuration out of date" / "Reconfigure" /
 * "report unavailable" / "not allowed" / "result too large" / generic-error /
 * catalog-link strings the three report widgets render (task 4.11). Same
 * "duck-typed dynamic node:fs import" pattern `dashboard-i18n.spec.ts` uses for
 * its own i18n-completeness blocks (this bundle has no `@types/node`, so a
 * literal `'node:fs'` specifier fails compile-time module resolution). Fails if
 * a key is missing from EITHER file — the failure class this test exists to
 * catch is a key present in only one language, which silently falls back to
 * the raw key string in the missing one.
 */
import { describe, expect, it } from 'vitest';

interface MinimalNodeFs {
  readFileSync(path: string, encoding: string): string;
}

async function readNodeFs(): Promise<MinimalNodeFs> {
  const specifier = ['node', 'fs'].join(':');
  return (await import(specifier)) as unknown as MinimalNodeFs;
}

// Relative to the Vitest process cwd (the `frontend/` project root, per `ng test`).
const REPORTING_I18N_FOLDER = 'public/i18n/reporting/';

/** Reads a dot-path (e.g. `'widgetState.OutOfDate'`) out of a parsed JSON translation tree. */
function hasKey(tree: Record<string, unknown>, dotPath: string): boolean {
  let node: unknown = tree;
  for (const segment of dotPath.split('.')) {
    if (typeof node !== 'object' || node === null || !(segment in node)) {
      return false;
    }
    node = (node as Record<string, unknown>)[segment];
  }
  return typeof node === 'string';
}

describe('Reporting i18n — report widget failure-state keys exist in en AND es (4.13)', () => {
  const WIDGET_STATE_KEYS = [
    'widgetState.OutOfDate',
    'widgetState.Reconfigure',
    'widgetState.ReportUnavailable',
    'widgetState.NotAllowed',
    'widgetState.ResultTooLarge',
    'widgetState.Error',
    'widgetState.OpenReport',
    'widgetState.ComparisonUnavailable',
  ];

  it.each(WIDGET_STATE_KEYS)(
    '%s exists as a string in both en.json and es.json',
    async (dotPath) => {
      const fs = await readNodeFs();
      const en = JSON.parse(fs.readFileSync(`${REPORTING_I18N_FOLDER}en.json`, 'utf-8')) as Record<
        string,
        unknown
      >;
      const es = JSON.parse(fs.readFileSync(`${REPORTING_I18N_FOLDER}es.json`, 'utf-8')) as Record<
        string,
        unknown
      >;

      expect(hasKey(en, dotPath), `en.json is missing "${dotPath}"`).toBe(true);
      expect(hasKey(es, dotPath), `es.json is missing "${dotPath}"`).toBe(true);
    },
  );
});
