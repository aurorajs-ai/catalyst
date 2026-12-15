/** Largest value the `quantity` column of the server holds. */
export const MAX_QUANTITY = 2_147_483_647;

export type QuantityProblem = 'required' | 'integer' | 'min' | 'max';

export type QuantityResult = { ok: true; value: number } | { ok: false; kind: QuantityProblem };

/**
 * The quantity as typed. It stays text in the form: an input of `type="number"` accepts `1e3` and
 * hides a decimal point, and the server accepts only a positive whole number.
 */
export function parseQuantity(text: string): QuantityResult {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, kind: 'required' };
  if (!/^[0-9]+$/.test(trimmed)) return { ok: false, kind: 'integer' };
  const value = Number(trimmed);
  if (value < 1) return { ok: false, kind: 'min' };
  if (value > MAX_QUANTITY) return { ok: false, kind: 'max' };
  return { ok: true, value };
}
