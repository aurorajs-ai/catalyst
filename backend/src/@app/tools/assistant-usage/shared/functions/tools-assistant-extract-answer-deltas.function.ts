const ANSWER_OPENING = /^\s*\{\s*"answer"\s*:\s*"/;
const SIMPLE_ESCAPES: Record<string, string> = {
  '"': '"',
  '\\': '\\',
  '/': '/',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
};
const HEX_UNIT = /^[0-9a-fA-F]{4}$/;

const isHighSurrogate = (code: number): boolean => code >= 0xd800 && code <= 0xdbff;
const isLowSurrogate = (code: number): boolean => code >= 0xdc00 && code <= 0xdfff;

/**
 * Decodes the JSON string escape that starts at `pending[index]` (a backslash). `null` means the
 * escape, or the surrogate pair it opens, is not complete yet: wait for more input.
 */
function decodeJsonEscape(pending: string, index: number): { text: string; next: number } | null {
  const next = pending[index + 1];
  if (next === undefined) return null;

  if (next !== 'u') return { text: SIMPLE_ESCAPES[next] ?? next, next: index + 2 };

  const hex = pending.slice(index + 2, index + 6);
  if (hex.length < 4) return null;
  if (!HEX_UNIT.test(hex)) return { text: hex, next: index + 6 };

  const code = parseInt(hex, 16);
  if (!isHighSurrogate(code)) return { text: String.fromCharCode(code), next: index + 6 };

  return decodeEscapedPair(code, pending, index);
}

/** The high half `high` of an escaped pair at `index`: needs the whole `\uXXXX` that follows. */
function decodeEscapedPair(
  high: number,
  pending: string,
  index: number,
): { text: string; next: number } | null {
  const following = pending.slice(index + 6, index + 12);
  if (following.length < 6 && '\\u'.startsWith(following.slice(0, 2))) return null;

  const low = following.startsWith('\\u') ? parseInt(following.slice(2), 16) : NaN;
  if (isLowSurrogate(low) && HEX_UNIT.test(following.slice(2))) {
    return { text: String.fromCharCode(high, low), next: index + 12 };
  }
  return { text: String.fromCharCode(high), next: index + 6 };
}

/**
 * Turns the raw JSON text deltas of a model answer into the decoded text of its `answer` property.
 * It relies on `answer` being the first property of the schema: once the string closes, every later
 * delta yields nothing (the full text is parsed at the end by `toolsAssistantParseModelAnswer`).
 * Stateful per call: create one extractor for each answer. An escape or a surrogate pair split
 * across deltas is held back until it is complete, so a yielded piece is never half a character.
 */
export function toolsAssistantExtractAnswerDeltas(): (delta: string) => string {
  let phase: 'opening' | 'answer' | 'done' = 'opening';
  let pending = '';

  return (delta: string): string => {
    if (phase === 'done') return '';

    pending += delta;

    if (phase === 'opening') {
      const match = ANSWER_OPENING.exec(pending);
      if (!match) return '';
      pending = pending.slice(match[0].length);
      phase = 'answer';
    }

    let output = '';
    let index = 0;

    while (index < pending.length) {
      const char = pending[index];

      if (char === '"') {
        phase = 'done';
        pending = '';
        return output;
      }

      if (char !== '\\') {
        // A literal high surrogate waits for its low half.
        if (isHighSurrogate(char.charCodeAt(0)) && index === pending.length - 1) break;
        output += char;
        index += 1;
        continue;
      }

      const escape = decodeJsonEscape(pending, index);
      if (!escape) break;
      output += escape.text;
      index = escape.next;
    }

    pending = pending.slice(index);
    return output;
  };
}
