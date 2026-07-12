/**
 * es-ES number formatting for the gap-finder workbench (Spanish product: comma decimal separator,
 * dot thousands separator — e.g. `1234.5` -> `"1.234,5"`). Extracted as a pure, DOM-free function
 * (not a component/pipe) so it is reusable by `NullableValue` AND by non-component consumers such
 * as the monotonicity chart's ECharts label `formatter`, which runs on canvas and therefore cannot
 * use a component or an Angular pipe. Mirrors the `Intl.NumberFormat('es-ES', ...)` pattern already
 * established by `formatStatValue` (`@aurora/modules/widget`) and `buildReportColumns`
 * (`@aurora/modules/report-viewer`) — no `LOCALE_ID`/`registerLocaleData` is registered in this
 * app, so `Intl.NumberFormat` is the project's convention for locale-aware numbers, not
 * `DecimalPipe`.
 */
/**
 * One cached `Intl.NumberFormat` per `digits` value — building a formatter is comparatively
 * expensive and these are called once per rendered cell/bar/label. Same module-scope caching
 * intent as `report-catalog-item.component.ts` / `build-report-columns.ts`, generalized to a
 * `Map` because this helper is parameterized by `digits` (those two use a single fixed formatter).
 */
const formatterByDigits = new Map<number, Intl.NumberFormat>();

function getFormatter(digits: number): Intl.NumberFormat {
  const cached = formatterByDigits.get(digits);
  if (cached !== undefined) return cached;

  const formatter = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  formatterByDigits.set(digits, formatter);
  return formatter;
}

export function formatEsNumber(value: number, digits: number): string {
  return getFormatter(digits).format(value);
}
