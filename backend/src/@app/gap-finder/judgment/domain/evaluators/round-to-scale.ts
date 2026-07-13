/**
 * Rounds `value` to `scale` decimal digits BEFORE persisting a derived decimal (project gotcha —
 * see `computeRealizedPnl`): the FieldSchema decimal type handler validates the digit count of
 * `toString()` without rounding, so an unrounded float (e.g. `100 / 3`) throws "exceeds precision".
 * `toFixed` performs the rounding as a string operation (avoids the classic `Math.round(x * 10**n)`
 * floating-point drift) and `Number(...)` parses it back to a clean float.
 */
export function roundToScale(value: number, scale: number): number {
  return Number(value.toFixed(scale));
}
