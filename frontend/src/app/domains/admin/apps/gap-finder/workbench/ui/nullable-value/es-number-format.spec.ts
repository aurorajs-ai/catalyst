/**
 * TDD spec for `formatEsNumber` — the workbench's locale-aware number formatter (Spanish product:
 * comma decimal separator, dot thousands separator). Extracted from `NullableValue` so the same
 * formatting rule is reusable by non-component consumers (e.g. the monotonicity chart's ECharts
 * label `formatter`, which runs on canvas and cannot use a component/pipe).
 */
import { formatEsNumber } from './es-number-format';

describe('formatEsNumber', () => {
  it('formats a decimal with a comma separator (12.3 -> "12,3")', () => {
    // If the raw `toFixed()` period-decimal were used instead, this would read "12.3" → FAILS.
    expect(formatEsNumber(12.3, 1)).toBe('12,3');
  });

  it('formats a thousands value with a dot separator and comma decimal (12345.6 -> "12.345,6")', () => {
    // es-ES (real CLDR data, verified via node's Intl) only groups from 5 integer digits onward —
    // a 4-digit value like 1234.5 renders "1234,5" WITHOUT a thousands separator, so a 5-digit
    // value is required to actually exercise grouping.
    expect(formatEsNumber(12345.6, 1)).toBe('12.345,6');
  });

  it('rounds to the requested digit count, forcing a fixed number of decimals (30 with 1 digit -> "30,0")', () => {
    // Mirrors the prior `toFixed(1)` behavior: a whole number still shows the trailing zero so
    // columns of values stay visually aligned.
    expect(formatEsNumber(30, 1)).toBe('30,0');
  });

  it('formats an integer with 0 digits and no decimal separator (0 -> "0")', () => {
    expect(formatEsNumber(0, 0)).toBe('0');
  });

  it('formats a negative value with the comma decimal separator (-5.2 -> "-5,2")', () => {
    expect(formatEsNumber(-5.2, 1)).toBe('-5,2');
  });
});
