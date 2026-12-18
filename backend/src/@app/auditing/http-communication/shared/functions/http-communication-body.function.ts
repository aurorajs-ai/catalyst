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

const TEXT_TYPE = /^(text\/|application\/(javascript|ecmascript)\b)|xml/;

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

function maskValue(value: unknown, fields: ReadonlySet<string>): unknown {
  if (Array.isArray(value)) return value.map((item) => maskValue(item, fields));
  if (value !== null && typeof value === 'object') {
    // `fromEntries` defines own properties, so a `__proto__` key from the wire stays data.
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        fields.has(key) ? HTTP_COMMUNICATION_MASK : maskValue(item, fields),
      ]),
    );
  }
  return value;
}

const BYTE_ORDER_MARK = '\uFEFF';

/** Masks the declared keys at any depth. Returns null for a body that does not parse. */
export function maskJsonBody(text: string, fields: readonly string[]): string | null {
  try {
    const json = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;
    return JSON.stringify(maskValue(JSON.parse(json), new Set(fields)));
  } catch {
    return null;
  }
}

/**
 * Masks the declared keys of a form body. Returns null when the text is not a well-formed form
 * (JSON or XML that a client labelled as a form would parse as one odd key and stay in clear), or
 * when an unmasked key or value still names a declared field, so the caller can fail closed.
 */
export function maskFormBody(text: string, fields: readonly string[]): string | null {
  const head = text.replace(/^\uFEFF/, '').trimStart();
  if (/^[{[<]/.test(head)) return null;

  const masked = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(text)) {
    if (fields.includes(key)) {
      masked.append(key, HTTP_COMMUNICATION_MASK);
    } else if (namesDeclaredField(key, fields) || namesDeclaredField(value, fields)) {
      return null;
    } else {
      masked.append(key, value);
    }
  }
  return masked.toString();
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

  let stored: string | null = text;
  if (kind === 'json') stored = maskJsonBody(text, maskedBodyFields);
  else if (kind === 'form') stored = maskFormBody(text, maskedBodyFields);
  else if (maskedBodyFields.length > 0) stored = null;

  if (stored === null) {
    // Not maskable by key: keep it only when it cannot hold the value of a declared field.
    if (namesDeclaredField(text, maskedBodyFields)) return { body: null, size, truncated: true };
    stored = text;
  }

  const cut = truncateUtf8(stored, BODY_STORED_MAX_BYTES);
  return { body: cut.text, size, truncated: cut.truncated };
}
