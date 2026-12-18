import { HTTP_COMMUNICATION_MASK } from './http-communication-text.function.js';

export const BODY_STORED_MAX_BYTES = 65_536;
/** Above this a text body is only counted: it is too large to parse and mask safely. */
export const BODY_CAPTURE_CEILING_BYTES = 8 * 1024 * 1024;

export type HttpBodyKind = 'json' | 'form' | 'text' | 'binary';

export interface ProcessBodyInput {
  contentType: string | null | undefined;
  /** Undefined when the body was not retained (binary, or above the ceiling). */
  text: string | undefined;
  /** Byte length of the body before masking. */
  byteLength: number;
}

export interface ProcessedBody {
  body: string | null;
  size: number;
  truncated: boolean;
}

const TEXT_TYPE = /^(text\/|application\/(javascript|ecmascript|xml)$)|\+xml$/;

function looksLikeJsonContainer(text: string): boolean {
  const first = text.trimStart()[0];
  if (first !== '{' && first !== '[') return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

export function classifyBody(contentType: string | null | undefined, text?: string): HttpBodyKind {
  const type = (contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (type === '') return text !== undefined && looksLikeJsonContainer(text) ? 'json' : 'text';
  if (type === 'application/json' || type.endsWith('+json')) return 'json';
  if (type === 'application/x-www-form-urlencoded') return 'form';
  if (TEXT_TYPE.test(type)) return 'text';
  return 'binary';
}

export type JsonMaskResult =
  { verdict: 'masked'; body: string } | { verdict: 'omit' } | { verdict: 'unparseable' };

const BYTE_ORDER_MARK = '\uFEFF';

/**
 * Masks the declared keys at any depth. The verdict is `omit` when an unmasked string value still
 * names a declared field (a note, or JSON stringified inside a value), and `unparseable` for a body
 * that does not parse. The name check is literal on the decoded text.
 */
export function maskJsonBody(text: string, fields: readonly string[]): JsonMaskResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text);
  } catch {
    return { verdict: 'unparseable' };
  }

  const declared = new Set(fields);
  let leaks = false;
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') {
      if (namesDeclaredField(value, fields)) leaks = true;
      return value;
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value !== null && typeof value === 'object') {
      // `fromEntries` defines own properties, so a `__proto__` key from the wire stays data.
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          declared.has(key) ? HTTP_COMMUNICATION_MASK : walk(item),
        ]),
      );
    }
    return value;
  };

  try {
    const body = JSON.stringify(walk(parsed));
    return leaks ? { verdict: 'omit' } : { verdict: 'masked', body };
  } catch {
    // Too deeply nested to walk: the row is still written, without the body it could not mask.
    return { verdict: 'omit' };
  }
}

export type FormMaskResult =
  { verdict: 'masked'; body: string } | { verdict: 'omit' } | { verdict: 'not-form' };

/**
 * Masks the declared keys of a form body. The verdict is `not-form` for JSON or XML that a client
 * labelled as a form (it would parse as one odd key and stay in clear), and `omit` when a decoded,
 * unmasked key or value still names a declared field. `omit` is final: the caller must not fall
 * back to checking the raw text, whose percent-encoding hides the name the decoded text shows.
 */
export function maskFormBody(text: string, fields: readonly string[]): FormMaskResult {
  const head = text.replace(/^\uFEFF/, '').trimStart();
  if (/^[{[<]/.test(head)) return { verdict: 'not-form' };

  const masked = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(text)) {
    if (fields.includes(key)) {
      masked.append(key, HTTP_COMMUNICATION_MASK);
    } else if (namesDeclaredField(key, fields) || namesDeclaredField(value, fields)) {
      return { verdict: 'omit' };
    } else {
      masked.append(key, value);
    }
  }
  return { verdict: 'masked', body: masked.toString() };
}

/** Cuts to `maxBytes` of UTF-8, stepping back so the last character is whole. */
export function truncateUtf8(text: string, maxBytes: number): { text: string; truncated: boolean } {
  const buffer = Buffer.from(text, 'utf8');
  if (buffer.length <= maxBytes) return { text, truncated: false };

  let cut = maxBytes;
  while (cut > 0 && (buffer[cut]! & 0b1100_0000) === 0b1000_0000) cut--;
  return { text: buffer.subarray(0, cut).toString('utf8'), truncated: true };
}

/** Whether the text names a declared field, so storing it unmasked could leak the field's value. */
function namesDeclaredField(text: string, fields: readonly string[]): boolean {
  return fields.some((field) => text.includes(field));
}

/**
 * The raw text and its percent-decoded form: encoding must not hide a declared name. Text that
 * cannot be decoded cannot be checked, so with declared fields it counts as naming one.
 */
function namesDeclaredFieldEncoded(text: string, fields: readonly string[]): boolean {
  if (fields.length === 0) return false;
  if (namesDeclaredField(text, fields)) return true;
  try {
    return namesDeclaredField(decodeURIComponent(text), fields);
  } catch {
    return true;
  }
}

type KindMasking = { verdict: 'omit' } | { verdict: 'stored'; body: string | null };

/**
 * The masking verdict of one body kind. `stored` with a null body means it cannot be masked by key
 * and the caller must decide whether it can be kept as is.
 */
function maskByKind(kind: string, text: string, fields: readonly string[]): KindMasking {
  const asJson = (): KindMasking => {
    const json = maskJsonBody(text, fields);
    if (json.verdict === 'omit') return { verdict: 'omit' };
    return { verdict: 'stored', body: json.verdict === 'masked' ? json.body : null };
  };

  if (kind === 'json') return asJson();
  if (kind === 'form') {
    const form = maskFormBody(text, fields);
    if (form.verdict === 'omit') return { verdict: 'omit' };
    if (form.verdict === 'masked') return { verdict: 'stored', body: form.body };
    // JSON or XML labelled as a form: JSON still masks by key, and `JSON.parse` decodes \u escapes.
    return asJson();
  }
  return { verdict: 'stored', body: fields.length > 0 ? null : text };
}

/**
 * Classify, then mask, then truncate: masking first so a secret never survives the cut. Fails
 * closed: a body that cannot be masked by key (not JSON or form, or JSON that does not parse) and
 * names a declared field is not stored; the size is kept and `truncated` is true, like a body above
 * the ceiling. Without declared fields there is nothing to protect and the body is stored as is.
 */
export function processBody(
  input: ProcessBodyInput,
  maskedBodyFields: readonly string[],
): ProcessedBody {
  const { contentType, text, byteLength } = input;
  const size = byteLength;
  if (text === undefined && byteLength === 0) return { body: null, size: 0, truncated: false };

  const kind = classifyBody(contentType, text);
  if (kind === 'binary') return { body: null, size, truncated: false };
  if (text === undefined || byteLength > BODY_CAPTURE_CEILING_BYTES) {
    return { body: null, size, truncated: true };
  }

  const masking = maskByKind(kind, text, maskedBodyFields);
  if (masking.verdict === 'omit') return { body: null, size, truncated: true };
  let stored = masking.body;

  if (stored === null) {
    // Not maskable by key: keep it only when it cannot hold the value of a declared field.
    if (namesDeclaredFieldEncoded(text, maskedBodyFields)) {
      return { body: null, size, truncated: true };
    }
    stored = text;
  }

  const cut = truncateUtf8(stored, BODY_STORED_MAX_BYTES);
  return { body: cut.text, size, truncated: cut.truncated };
}
