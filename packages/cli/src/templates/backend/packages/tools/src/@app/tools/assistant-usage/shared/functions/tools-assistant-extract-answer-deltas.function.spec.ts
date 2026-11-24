import { toolsAssistantExtractAnswerDeltas } from './tools-assistant-extract-answer-deltas.function.js';

/** Feeds the deltas through one extractor and returns what each one yielded. */
const run = (deltas: string[]): string[] => {
  const extract = toolsAssistantExtractAnswerDeltas();
  return deltas.map((delta) => extract(delta));
};

/** The concatenation of everything yielded, the text the speech would receive. */
const spoken = (deltas: string[]): string => run(deltas).join('');

/** Splits a text into one-character deltas, the worst case for the scanner. */
const chars = (text: string): string[] => [...text];

describe('toolsAssistantExtractAnswerDeltas', () => {
  it('yields the answer text across deltas and ignores the properties around it', () => {
    expect(spoken(['{"answer":"Hola ', 'mundo","coverage":"ANSWERED"}'])).toBe('Hola mundo');
  });

  it('finds the answer when the opening of the JSON is split across deltas', () => {
    expect(spoken(['{"ans', 'wer"', ': ', '"Hi', '"}'])).toBe('Hi');
  });

  it('decodes \\" \\\\ \\n \\t and \\/ escapes', () => {
    const json = '{"answer":"say \\"hi\\" a\\\\b\\nline\\tTab \\/ end"}';

    expect(spoken([json])).toBe('say "hi" a\\b\nline\tTab / end');
  });

  it('decodes \\uXXXX escapes', () => {
    expect(spoken(['{"answer":"ma\\u00f1ana \\u00BF s\\u00ed?"}'])).toBe('mañana ¿ sí?');
  });

  it('yields the same text however the JSON is split, even one character at a time', () => {
    const json = '{"answer":"a\\"b\\\\c\\nd \\u00f1 \\ud83d\\ude00 fin","coverage":"ANSWERED"}';

    expect(spoken(chars(json))).toBe('a"b\\c\nd ñ \u{1f600} fin');
  });

  it('never yields a half escape: a backslash waits for the next delta', () => {
    expect(run(['{"answer":"a\\', 'nb"}'])).toEqual(['a', '\nb']);
  });

  it('never yields a half \\u escape', () => {
    expect(run(['{"answer":"x\\u00', 'f1y"}'])).toEqual(['x', 'ñy']);
  });

  it('yields a surrogate pair split across two deltas whole, never half', () => {
    const parts = run(['{"answer":"a\\ud83d', '\\ude00b"}']);

    expect(parts).toEqual(['a', '\u{1f600}b']);
    expect(parts[0]).not.toMatch(/[\ud800-\udbff]/);
  });

  it('holds a literal high surrogate at the end of a delta until its low half arrives', () => {
    const emoji = '\u{1f600}';
    const parts = run([`{"answer":"a${emoji[0]}`, `${emoji[1]}b"}`]);

    expect(parts).toEqual(['a', `${emoji}b`]);
  });

  it('stops at the closing quote in the middle of a delta', () => {
    expect(run(['{"answer":"Fin","coverage":"ANSWERED","citedSectionIds":[]}'])).toEqual(['Fin']);
  });

  it('yields nothing for an empty answer', () => {
    expect(spoken(['{"answer":"","coverage":"NOT_FOUND"}'])).toBe('');
  });

  it('yields nothing from the deltas that arrive after the answer closed', () => {
    const extract = toolsAssistantExtractAnswerDeltas();

    expect(extract('{"answer":"Hola"')).toBe('Hola');
    expect(extract(',"coverage":"ANSWERED","focusFields":["answer"]}')).toBe('');
    expect(extract('"quoted text"')).toBe('');
  });

  it('treats an escaped quote as text, not as the end of the answer', () => {
    expect(spoken(['{"answer":"a\\"', 'b","coverage":"X"}'])).toBe('a"b');
  });

  it('keeps independent state per extractor', () => {
    const first = toolsAssistantExtractAnswerDeltas();
    const second = toolsAssistantExtractAnswerDeltas();

    first('{"answer":"one');
    expect(second('{"answer":"two')).toBe('two');
  });
});
