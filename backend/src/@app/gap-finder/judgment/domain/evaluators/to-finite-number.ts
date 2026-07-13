/**
 * Read-boundary numeric normalization (design D3 support): Drizzle returns Postgres `numeric`
 * columns as STRINGS at runtime (precision-preserving), even though the generated entity types
 * say `number`. Every judgment read model (snapshot handler, surveillance cron, evaluators over
 * study metrics) normalizes through THIS single function so a numeric string evaluates honestly
 * and anything non-numeric degrades to `null` (sin-dato) — never a coerced fake number
 * (`Number('') === 0`, `Number(null) === 0` are the traps this guards against).
 */
export function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}
