import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
} from '@app/tools/assistant-usage/domain/index.js';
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

const usage = { inputTokens: 100, outputTokens: 10 };

const modelAnswer = (
  overrides: Partial<ToolsAssistantModelOutput> = {},
): ToolsAssistantModelOutput => ({
  answer: 'Press New.',
  coverage: 'ANSWERED',
  citedSectionIds: ['s1'],
  chosenActions: [],
  formWrites: [],
  focusFields: [],
  usage,
  model: 'contract-fake-model',
  agentVersion: '1.0',
  ...overrides,
});

const fakeModel = (
  ask: (input: ToolsAssistantModelInput) => Promise<ToolsAssistantModelOutput>,
) => {
  const spy = vi.fn(ask);
  return {
    // The harness asks with `ask` only; streaming is covered by the adapters' own specs.
    model: {
      ask: spy,
      askStream: () => {
        throw new Error('The contract harness does not stream.');
      },
    } satisfies ToolsAssistantModel,
    ask: spy,
  };
};

describe('runQuestions', () => {
  it('survives an API error and an unparseable answer and still scores the valid question', async () => {
    // The port's contract: a failure before the provider answered carries no usage, one after it does.
    const { model } = fakeModel(async ({ question: asked }) => {
      if (asked === 'question-api') {
        throw new ToolsAssistantModelError('429: question-api leaked in the message');
      }
      if (asked === 'question-parse') {
        throw new ToolsAssistantModelError('The answer is not valid JSON.', usage);
      }
      return modelAnswer();
    });

    const run = await runQuestions({
      model,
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
    expect(run.errors).toEqual([{ id: 'api', errorName: 'ToolsAssistantModelError' }]);
  });

  it('carries the usage and the declared answer of a failed question into its record', async () => {
    const { model } = fakeModel(async () =>
      modelAnswer({ answer: 'Nothing here.', coverage: 'NOT_FOUND', citedSectionIds: [] }),
    );

    const run = await runQuestions({
      model,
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

    // The only candidate sent is the first hit, so the prompt shows which section ranked first.
    const sentPrompt = async (route?: string): Promise<string> => {
      const { model, ask } = fakeModel(async () => modelAnswer({ citedSectionIds: [] }));
      await runQuestions({
        model,
        lang: 'es',
        search: {
          search: async () => [{ id: 's1' }, { id: 's2' }],
        } as unknown as ManualSearchEngine,
        language: screens,
        questions: [{ ...question('q'), ...(route ? { route } : {}) }],
        candidates: 1,
      });
      return JSON.stringify(ask.mock.calls[0]?.[0]);
    };

    it('ranks the sections of that route first, as the chat does', async () => {
      const prompt = await sentPrompt('/open/screen');

      expect(prompt).toContain('Title-s2');
      expect(prompt).not.toContain('Title-s1');
    });

    const sentOpenScreen = async (route?: string): Promise<unknown> => {
      const { model, ask } = fakeModel(async () => modelAnswer({ citedSectionIds: [] }));
      await runQuestions({
        model,
        lang: 'es',
        search: {
          search: async () => [{ id: 's1' }, { id: 's2' }],
        } as unknown as ManualSearchEngine,
        language: screens,
        questions: [{ ...question('q'), ...(route ? { route } : {}) }],
        candidates: 2,
      });
      return ask.mock.calls[0]?.[0].openScreen;
    };

    it('tells the model which screen is open, resolved as the chat does', async () => {
      expect(await sentOpenScreen('/open/screen/edit/1')).toMatchObject({ route: '/open/screen' });
    });

    it('tells the model no open screen for a question without a route', async () => {
      expect(await sentOpenScreen()).toBeNull();
    });

    it('keeps the order of relevance for a question without a route', async () => {
      const prompt = await sentPrompt();

      expect(prompt).toContain('Title-s1');
      expect(prompt).not.toContain('Title-s2');
    });
  });
});
