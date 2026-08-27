import { Pipe, type PipeTransform } from '@angular/core';

export type DecimalSeparator = '.' | ',';

/**
 * Formats a grams integer as a kilograms string.
 *
 * - `decimals`: max digits after the separator (default 3, gram precision).
 * - `decimalSeparator`: ',' (default, es-ES) or '.' (en/US).
 * - `stripTrailingZeros`: default true — removes trailing zeros (and the
 *   orphan separator) after truncation. `"1,500"` -> `"1,5"`, `"1,000"` -> `"1"`.
 *   Pass `false` to keep fixed-width decimals (e.g. for alignment in tables).
 */
export function formatGramsAsKilograms(
  grams: number | null | undefined,
  decimals = 3,
  decimalSeparator: DecimalSeparator = ',',
  stripTrailingZeros = true,
): string {
  if (grams == null || Number.isNaN(grams)) return '';

  const fixed = (grams / 1000).toFixed(decimals);
  const formatted = decimalSeparator === '.' ? fixed : fixed.replace('.', ',');

  if (!stripTrailingZeros || !formatted.includes(decimalSeparator)) {
    return formatted;
  }

  // drop trailing zeros and, if the separator is left dangling, drop it too.
  const escapedSeparator = decimalSeparator === '.' ? '\\.' : ',';
  return formatted.replace(/0+$/, '').replace(new RegExp(`${escapedSeparator}$`), '');
}

/**
 * Formats a grams integer as a `"<kg> Kg"` label — the single source of truth for every
 * grams-to-kilograms label in the module (table cells, results blocks, form summaries). Callers
 * differ only in the empty-value marker: table cells pass `''` (default), read-only result blocks
 * pass an em dash. The unit renders as `Kg` — explicit product preference, matching the form
 * input addons.
 */
export function kilogramsLabel(
  grams: number | null | undefined,
  options?: { empty?: string },
): string {
  const { empty = '' } = options ?? {};
  const kg = formatGramsAsKilograms(grams);
  return kg ? `${kg} Kg` : empty;
}

/**
 * @rule BR-PROD (domain unit convention) — weights are persisted in grams
 * (int) end to end; kilograms only exist in the presentation layer.
 */
@Pipe({
  name: 'gramsToKg',
  pure: true,
})
export class GramsToKgPipe implements PipeTransform {
  transform(
    grams: number | null | undefined,
    decimals = 3,
    decimalSeparator: DecimalSeparator = ',',
    stripTrailingZeros = true,
  ): string {
    return formatGramsAsKilograms(grams, decimals, decimalSeparator, stripTrailingZeros);
  }
}
