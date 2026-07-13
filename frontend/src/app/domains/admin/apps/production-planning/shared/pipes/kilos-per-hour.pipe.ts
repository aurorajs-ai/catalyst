import { Pipe, type PipeTransform } from '@angular/core';
import type { DecimalSeparator } from './grams-to-kg.pipe';

/**
 * Computes and formats a throughput in kilograms per hour from a weight in
 * grams and a duration in seconds:
 *
 *   kg/h = (grams / 1000) / (seconds / 3600) = grams * 3.6 / seconds
 *
 * - `decimals`: max digits after the separator (default 2).
 * - `decimalSeparator`: ',' (default, es-ES) or '.' (en/US).
 * - `stripTrailingZeros`: default true — removes trailing zeros (and the
 *   orphan separator) after truncation. `"12,50"` -> `"12,5"`, `"12,00"` -> `"12"`.
 *
 * Returns '' when the value cannot be computed (missing weight/duration or a
 * non-positive duration, which would divide by zero).
 */
export function formatKilosPerHour(
  grams: number | null | undefined,
  seconds: number | null | undefined,
  decimals = 2,
  decimalSeparator: DecimalSeparator = ',',
  stripTrailingZeros = true,
): string {
  if (grams == null || Number.isNaN(grams)) return '';
  if (seconds == null || Number.isNaN(seconds) || seconds <= 0) return '';

  const kilosPerHour = (grams * 3.6) / seconds;

  const fixed = kilosPerHour.toFixed(decimals);
  const formatted = decimalSeparator === '.' ? fixed : fixed.replace('.', ',');

  if (!stripTrailingZeros || !formatted.includes(decimalSeparator)) {
    return formatted;
  }

  // drop trailing zeros and, if the separator is left dangling, drop it too.
  const escapedSeparator = decimalSeparator === '.' ? '\\.' : ',';
  return formatted.replace(/0+$/, '').replace(new RegExp(`${escapedSeparator}$`), '');
}

@Pipe({
  name: 'kilosPerHour',
  pure: true,
})
export class KilosPerHourPipe implements PipeTransform {
  transform(
    grams: number | null | undefined,
    seconds: number | null | undefined,
    decimals = 2,
    decimalSeparator: DecimalSeparator = ',',
    stripTrailingZeros = true,
  ): string {
    return formatKilosPerHour(grams, seconds, decimals, decimalSeparator, stripTrailingZeros);
  }
}
