// A period after one of these (and after any single letter, an initial) does not end a sentence.
const ABBREVIATIONS = new Set([
  'ej',
  'etc',
  'sr',
  'sra',
  'srta',
  'dr',
  'dra',
  'ud',
  'uds',
  'vs',
  'pág',
  'págs',
  'núm',
  'aprox',
  'máx',
  'mín',
  'tel',
  'cap',
  'art',
]);

const BOUNDARY = /[.!?…]/;
const SHORT_FIRST_SENTENCE_WORDS = 3;

export interface ToolsAssistantSentenceSplitter {
  /** Adds a delta of `answer` text and returns the sentences that became complete, in order. */
  push(delta: string): string[];
  /** Closes the answer: returns the remainder, if any. */
  flush(): string[];
}

/**
 * Cuts the streamed `answer` text into sentences for the speech. A boundary is a run of `.!?…`
 * followed by whitespace, so the decision always waits for the next character: a decimal (`3.5`),
 * a thousands separator (`1.000`) and a clock time (`10:30`) have no whitespace after their mark and
 * are never cut, whatever the deltas look like. A period after a known abbreviation or an initial is
 * not a boundary. A first sentence under three words is held and merged with the next one, so the
 * first speech request is not spent on «Sí.». Stateful: create one splitter per answer.
 */
export function toolsAssistantSplitSentences(): ToolsAssistantSentenceSplitter {
  let buffer = '';
  let held = '';
  let isFirst = true;

  const emit = (sentence: string, out: string[]): void => {
    const text = held ? `${held} ${sentence}` : sentence;
    held = '';

    if (isFirst && countWords(text) < SHORT_FIRST_SENTENCE_WORDS) {
      held = text;
      return;
    }

    isFirst = false;
    out.push(text);
  };

  const drain = (out: string[]): void => {
    let index = 0;

    while (index < buffer.length) {
      if (!BOUNDARY.test(buffer[index])) {
        index += 1;
        continue;
      }

      let end = index;
      while (end < buffer.length && BOUNDARY.test(buffer[end])) end += 1;

      // The run reaches the end of what has arrived: the next character decides.
      if (end === buffer.length) return;

      if (
        /\s/.test(buffer[end]) &&
        !isAbbreviation(buffer.slice(0, index), buffer[index], end - index)
      ) {
        emit(buffer.slice(0, end).trim(), out);
        buffer = buffer.slice(end).trimStart();
        index = 0;
        continue;
      }

      index = end;
    }
  };

  return {
    push(delta) {
      buffer += delta;
      const out: string[] = [];
      drain(out);
      return out;
    },
    flush() {
      const rest = buffer.trim();
      buffer = '';
      const text = held ? (rest ? `${held} ${rest}` : held) : rest;
      held = '';
      return text ? [text] : [];
    },
  };
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function isAbbreviation(before: string, mark: string, runLength: number): boolean {
  if (mark !== '.' || runLength !== 1) return false;

  const token =
    before
      .split(/\s/)
      .at(-1)
      ?.replace(/^[^\p{L}\p{N}]+/u, '') ?? '';
  return /^\p{L}$/u.test(token) || ABBREVIATIONS.has(token.toLowerCase());
}
