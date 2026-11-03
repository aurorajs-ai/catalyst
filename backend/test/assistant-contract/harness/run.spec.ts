import type Anthropic from '@anthropic-ai/sdk';
import type { ManualLanguage, ManualSearchEngine } from '@aurora/modules/manual/domain/index.js';
import { runQuestions } from './run.js';
import type { ContractQuestion } from './scoring.js';

const language = {
  index: [],
  sections: [
    {
      id: 's1',
      chapterId: 'c1',
      route: null,
      permission: null,
      title: 'Keys',
      text: 'Press New.',
      actions: [],
      links: [],
    },
  ],
} as unknown as ManualLanguage;
const question = (id: string): ContractQuestion => ({
  id,
  question: `question-${id}`,
  expectedCoverage: 'ANSWERED',
  expectedSectionIds: ['s1'],
  expectedActionIds: [],
});

const textMessage = (text: string) => ({
  content: [{ type: 'text', text }],
  usage: { input_tokens: 100, output_tokens: 10 },
});

describe('runQuestions', () => {
  it('survives an API error and an unparseable answer and still scores the valid question', async () => {
    const apiError = new Error('429: question-api leaked in the message');
    apiError.name = 'RateLimitError';
    const create = vi.fn(async ({ messages }: { messages: { content: string }[] }) => {
      const prompt = JSON.stringify(messages);
      if (prompt.includes('question-api')) throw apiError;
      if (prompt.includes('question-parse')) return textMessage('not json');
      return textMessage(
        JSON.stringify({
          answer: 'Press New.',
          coverage: 'ANSWERED',
          citedSectionIds: ['s1'],
          chosenActionIds: [],
        }),
      );
    });

    const run = await runQuestions({
      client: { messages: { create } } as unknown as Anthropic,
      model: 'test-model',
      lang: 'es',
      search: { search: async () => [{ id: 's1' }] } as unknown as ManualSearchEngine,
      language,
      questions: [question('api'), question('parse'), question('ok')],
      candidates: 5,
    });

    expect(run.scored.map(({ id, isPass }) => [id, isPass])).toEqual([
      ['parse', false],
      ['ok', true],
    ]);
    expect(run.scored[0]).toMatchObject({ layer: 'harness', isParseFailure: true });
    expect(run.errors).toEqual([{ id: 'api', errorName: 'RateLimitError' }]);
  });
});
