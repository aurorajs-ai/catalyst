import type { FilterTree } from '../types';

export const MAX_FILTER_PARAM_LENGTH = 2000;

const BASE64URL_ALPHABET = /^[A-Za-z0-9_-]+$/;

export type DecodeFilterResult = { ok: true; json: unknown } | { ok: false; reason: string };

export function encodeFilterTree(tree: FilterTree): string {
  const bytes = new TextEncoder().encode(JSON.stringify(tree));
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes the `filter` URL param to untrusted JSON. It only guards the transport (size, alphabet,
 * UTF-8, JSON syntax); the tree is interpreted by `parseWorkingState`.
 */
export function decodeFilterParam(raw: string): DecodeFilterResult {
  // The size cap runs first so that an oversized param never reaches the decoder.
  if (raw.length > MAX_FILTER_PARAM_LENGTH) {
    return { ok: false, reason: `filter exceeds ${MAX_FILTER_PARAM_LENGTH} characters` };
  }
  if (!BASE64URL_ALPHABET.test(raw)) {
    return { ok: false, reason: 'filter is not base64url' };
  }
  if (raw.length % 4 === 1) {
    return { ok: false, reason: 'filter has an impossible base64url length' };
  }

  let text: string;
  try {
    const base64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: 'filter is not valid UTF-8' };
  }

  try {
    return { ok: true, json: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: 'filter is not valid JSON' };
  }
}
