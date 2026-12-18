export const HTTP_COMMUNICATION_URL_MAX_LENGTH = 2046;
export const HTTP_COMMUNICATION_MASK = '[masked]';

const ALWAYS_MASKED_HEADERS: ReadonlySet<string> = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
]);

function headerEntries(headers: unknown): Iterable<[string, unknown]> {
  if (headers === null || typeof headers !== 'object') return [];
  // `Headers` and `AxiosHeaders` are iterable; a plain object is not.
  if (Symbol.iterator in headers) return headers as Iterable<[string, unknown]>;
  return Object.entries(headers);
}

/**
 * Lower-cases the names, joins repeated or array values with `, ` and masks the fixed list of
 * sensitive headers whatever their case. Values are `unknown`: a caller can hand us anything.
 */
export function normalizeHeaders(headers: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [rawName, rawValue] of headerEntries(headers)) {
    if (rawValue === undefined || rawValue === null) continue;
    const name = replaceNul(rawName.toLowerCase());
    const value = ALWAYS_MASKED_HEADERS.has(name)
      ? HTTP_COMMUNICATION_MASK
      : Array.isArray(rawValue)
        ? replaceNul(rawValue.join(', '))
        : replaceNul(String(rawValue));
    out[name] = name in out && !ALWAYS_MASKED_HEADERS.has(name) ? `${out[name]}, ${value}` : value;
  }
  return out;
}

/** Postgres `text` and `jsonb` reject U+0000: one such record would fail its whole chunk insert. */
export function replaceNul(value: string): string {
  return value.includes('\u0000') ? value.replaceAll('\u0000', '\uFFFD') : value;
}

/** Cuts to a column length without leaving half a surrogate pair at the end. */
export function cutToLength(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
}

/** Error messages go into a `text` column, but one runaway message must not bloat a batch insert. */
export const HTTP_COMMUNICATION_ERROR_MAX_LENGTH = 2046;
