import { toolsSherpaNormalizeSpanishText } from '@app/tools/sherpa/shared/functions/tools-sherpa-normalize-spanish-text.function.js';
import { toolsAssistantSplitSentences } from './tools-assistant-split-sentences.function.js';

// The local voice normalizes the text of every `synthesize` call on its own, so the splitter must
// never hand it half a number or half a time. The tokens are the characters a Spanish voice reads.
const TOKENS: ReadonlySet<string> = new Set([...'abcdefghijklmnñopqrstuvwxyzáéíóúü .,;:?!¿¡']);

const sentencesOf = (answer: string, size: number): string[] => {
  const splitter = toolsAssistantSplitSentences();
  const chunks = answer.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? [];
  return [...chunks.flatMap((chunk) => splitter.push(chunk)), ...splitter.flush()];
};

const spoken = (text: string): string =>
  toolsSherpaNormalizeSpanishText(text, TOKENS).replace(/\s+/g, ' ').trim();

describe('the splitter and the local voice normalizer', () => {
  const answer =
    'La factura suma 1.210,50 € con un 21 % de IVA. Se cierra a las 10:30 y vence el lunes. ' +
    'Son 3.5 horas, p. ej. de revisión. Quedan 12 unidades.';

  it.each([1, 3, 7, answer.length])(
    'speaks the same text sentence by sentence as the whole answer (deltas of %i)',
    (size) => {
      const sentences = sentencesOf(answer, size);

      expect(sentences.length).toBeGreaterThan(1);
      expect(sentences.map(spoken).join(' ')).toBe(spoken(answer));
    },
  );

  it('keeps every number and time whole inside one sentence', () => {
    const sentences = sentencesOf(answer, 3);

    expect(sentences.find((sentence) => sentence.includes('1.210,50'))).toContain('21 %');
    expect(sentences.find((sentence) => sentence.includes('10:30'))).toBeDefined();
    expect(sentences.find((sentence) => sentence.includes('3.5'))).toContain('p. ej.');
  });
});
