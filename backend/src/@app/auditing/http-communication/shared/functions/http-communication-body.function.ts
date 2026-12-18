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

/** Masks the declared keys at any depth. A body that does not parse is returned as received. */
export function maskJsonBody(text: string, fields: readonly string[]): string {
  try {
    return JSON.stringify(maskValue(JSON.parse(text), new Set(fields)));
  } catch {
    return text;
  }
}

export function maskFormBody(text: string, fields: readonly string[]): string {
  const masked = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(text)) {
    masked.append(key, fields.includes(key) ? HTTP_COMMUNICATION_MASK : value);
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

/** Classify, then mask, then truncate: masking first so a secret never survives the cut. */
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

  let stored = text;
  if (kind === 'json') stored = maskJsonBody(text, maskedBodyFields);
  else if (kind === 'form') stored = maskFormBody(text, maskedBodyFields);

  const cut = truncateUtf8(stored, BODY_STORED_MAX_BYTES);
  return { body: cut.text, size, truncated: cut.truncated };
}
