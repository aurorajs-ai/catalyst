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
  group: 'tune',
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
          chosenActions: [],
          formWrites: [],
          focusFields: [],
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

  it('carries the usage and the declared answer of a failed question into its record', async () => {
    const create = vi.fn(async () =>
      textMessage(
        JSON.stringify({
          answer: 'Nothing here.',
          coverage: 'NOT_FOUND',
          citedSectionIds: [],
          chosenActions: [],
          formWrites: [],
          focusFields: [],
        }),
      ),
    );

    const run = await runQuestions({
      client: { messages: { create } } as unknown as Anthropic,
      model: 'test-model',
      lang: 'es',
      search: { search: async () => [{ id: 's1' }] } as unknown as ManualSearchEngine,
      language,
      questions: [question('refused')],
      candidates: 5,
    });

    expect(run.scored[0]).toMatchObject({
      outputTokens: 10,
      failure: {
        id: 'refused',
        declaredCoverage: 'NOT_FOUND',
        citedSectionIds: [],
        isEverySectionSent: true,
        reasons: ['coverage-mismatch', 'expected-section-not-cited'],
      },
    });
    expect(JSON.stringify(run.scored[0])).not.toContain('question-refused');
    expect(JSON.stringify(run.scored[0])).not.toContain('Nothing here.');
  });

  describe('route of the screen the user asks from', () => {
    const screens = {
      index: [],
      sections: ['s1', 's2'].map((id) => ({
        id,
        chapterId: `c-${id}`,
        route: id === 's2' ? '/open/screen' : null,
        permission: null,
        title: `Title-${id}`,
        text: `Text-${id}`,
        actions: [],
        links: [],
      })),
    } as unknown as ManualLanguage;
    const answer = textMessage(
      JSON.stringify({
        answer: 'x',
        coverage: 'ANSWERED',
        citedSectionIds: [],
        chosenActions: [],
        formWrites: [],
        focusFields: [],
      }),
    );

    // The only candidate sent is the first hit, so the prompt shows which section ranked first.
    const sentPrompt = async (route?: string): Promise<string> => {
      const create = vi.fn(async () => answer);
      await runQuestions({
        client: { messages: { create } } as unknown as Anthropic,
        model: 'test-model',
        lang: 'es',
        search: {
          search: async () => [{ id: 's1' }, { id: 's2' }],
        } as unknown as ManualSearchEngine,
        language: screens,
        questions: [{ ...question('q'), ...(route ? { route } : {}) }],
        candidates: 1,
      });
      return JSON.stringify(create.mock.calls[0]);
    };

    it('ranks the sections of that route first, as the chat does', async () => {
      const prompt = await sentPrompt('/open/screen');

      expect(prompt).toContain('Title-s2');
      expect(prompt).not.toContain('Title-s1');
    });

    it('keeps the order of relevance for a question without a route', async () => {
      const prompt = await sentPrompt();

      expect(prompt).toContain('Title-s1');
      expect(prompt).not.toContain('Title-s2');
    });
  });
});
