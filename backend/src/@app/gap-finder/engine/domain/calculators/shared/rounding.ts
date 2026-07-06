/**
 * Rounds `value` to the number of decimals in `scale` (a `[precision, decimals]` tuple mirroring
 * the `study`/`market-share` Drizzle decimal columns, e.g. `[10, 4]`). Calculators work with
 * native `number` throughout; rounding happens ONLY at the final result boundary (design D4).
 */
export function roundToScale(value: number, scale: readonly [number, number]): number {
  const decimals = scale[1];
  const factor = Math.pow(10, decimals);

  return Math.round(value * factor) / factor;
}
