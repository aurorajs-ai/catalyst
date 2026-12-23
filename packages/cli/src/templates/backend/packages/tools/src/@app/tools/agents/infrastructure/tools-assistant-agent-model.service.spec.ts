import type {
  ToolsAgentProvider,
  ToolsAgentProviderStreamEvent,
} from '@app/tools/agent/domain/index.js';
import { toolsAssistantAgentRunnerFixture } from '@app/tools/agents/testing/tools-assistant-agent-runner.fixture.js';
import {
  ToolsAssistantModelError,
  ToolsAssistantModelLimitError,
  type ToolsAssistantModelInput,
} from '@app/tools/assistant-usage/domain/index.js';
import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { ToolsAssistantAgentModelService } from './tools-assistant-agent-model.service.js';

const ANSWER = {
  answer: 'ANSWER-TEXT press "New".',
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1', prefill: [] }],
  formWrites: [],
  focusFields: [],
};
const RAW = JSON.stringify(ANSWER);
const USAGE = { inputTokens: 120, outputTokens: 30 };
const MODEL = 'model-that-answered';

const input: ToolsAssistantModelInput = {
  question: 'QUESTION-TEXT',
  lang: 'en',
  channel: 'text',
  sections: [
    {
      id: 'sec-1',
      title: 'SECTION-TITLE',
      text: 'SECTION-TEXT',
      screen: null,
      route: null,
      navPath: [],
      linkedFrom: null,
    },
  ],
  actions: [{ id: 'act-1', label: 'New order', kind: 'create', prefill: [] }],
  form: {
    formId: 'sales.order',
    mode: 'new',
    fields: [
      {
        name: 'reference',
        label: 'FORM-LABEL',
        kind: 'text',
        options: [],
        value: 'FORM-VALUE',
        isMasked: false,
        isDisabled: false,
        isRequired: true,
        isEmpty: false,
        errors: [],
      },
    ],
  },
  screen: { screenId: 'sales.order', facts: [{ label: 'Total', value: 'SCREEN-VALUE' }] },
  openScreen: { route: '/SCREEN-ROUTE', title: null },
  previousTurns: [{ question: 'OLD-QUESTION', answer: 'OLD-ANSWER' }],
};

const CONVERSATION = /QUESTION-TEXT|ANSWER-TEXT|SECTION-|FORM-|SCREEN-|OLD-QUESTION|OLD-ANSWER/;

function setup(options: Partial<Parameters<typeof toolsAssistantAgentRunnerFixture>[0]> = {}) {
  const provider = {
    name: 'anthropic',
    capabilities: { documents: true, streaming: true, deferred: true, effortLevels: ['low'] },
    generate: vi.fn(async () => ({ text: RAW, model: MODEL, usage: USAGE })),
    stream: vi.fn(async function* (): AsyncGenerator<ToolsAgentProviderStreamEvent> {
      for (const text of [RAW.slice(0, 20), RAW.slice(20)]) yield { type: 'text-delta', text };
      yield { type: 'answer', answer: { text: RAW, model: MODEL, usage: USAGE } };
    }),
  };
  const { runner, runs } = toolsAssistantAgentRunnerFixture({
    providers: [provider as unknown as ToolsAgentProvider],
    ...options,
  });

  return { service: new ToolsAssistantAgentModelService(runner), provider, runs };
}

const streamAll = async (service: ToolsAssistantAgentModelService) => {
  const events = [];
  for await (const event of service.askStream(input)) events.push(event);

  return events;
};

const rejection = async (promise: Promise<unknown>): Promise<ToolsAssistantModelError> =>
  promise.then(
    () => {
      throw new Error('Expected the call to reject');
    },
    (error: ToolsAssistantModelError) => error,
  );

const OUTPUT = { ...ANSWER, usage: USAGE, model: MODEL, agentVersion: '1.0' };

describe('ToolsAssistantAgentModelService', () => {
  it('returns the answer with its usage, its model and the version that answered', async () => {
    await expect(setup().service.ask(input)).resolves.toEqual(OUTPUT);
  });

  it('streams the answer text as it arrives and completes with the same result', async () => {
    const events = await streamAll(setup().service);

    const deltas = events.flatMap((event) => (event.type === 'answer-delta' ? [event.text] : []));
    expect(deltas.length).toBeGreaterThan(1);
    expect(deltas.join('')).toBe(ANSWER.answer);
    expect(events.at(-1)).toEqual({ type: 'complete', output: OUTPUT });
  });

  it('runs the model the active version names', async () => {
    const { service, provider } = setup({ content: { model: 'model-of-the-version' } });

    await service.ask(input);

    expect(provider.generate).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'model-of-the-version' }),
    );
  });

  it.each([
    ['an unknown coverage', { coverage: 'MAYBE' }],
    ['an empty answer', { answer: '' }],
  ])('raises an error with the usage for %s', async (_name, override) => {
    const { service, provider } = setup();
    provider.generate.mockResolvedValue({
      text: JSON.stringify({ ...ANSWER, ...override }),
      model: MODEL,
      usage: USAGE,
    });

    const error = await rejection(service.ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual(USAGE);
    expect(error.message).not.toMatch(CONVERSATION);
  });

  it('raises an error with the usage already reported when the stream breaks', async () => {
    const { service, provider } = setup();
    provider.stream.mockImplementation(async function* () {
      yield { type: 'usage' as const, usage: USAGE, model: MODEL };
      throw new ToolsAgentRunError('PROVIDER_FAILED', 'The request failed (APIError)');
    });

    const error = await rejection(streamAll(service));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual(USAGE);
  });

  it('raises an error without usage when the provider spent nothing', async () => {
    const { service, provider } = setup();
    provider.generate.mockRejectedValue(
      new ToolsAgentRunError('MISSING_CONFIGURATION', 'ANTHROPIC_API_KEY has no value'),
    );

    const error = await rejection(service.ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toBeUndefined();
    expect(error.message).toContain('ANTHROPIC_API_KEY');
  });

  it.each([
    ['ask', (service: ToolsAssistantAgentModelService) => service.ask(input)],
    ['askStream', streamAll],
  ])('raises the limit error from %s without calling the provider', async (_name, call) => {
    const { service, provider } = setup({ monthlyTokenLimit: 100, spentTokens: 100 });

    const error = await rejection(call(service));

    expect(error).toBeInstanceOf(ToolsAssistantModelLimitError);
    expect(error.usage).toBeUndefined();
    expect(provider.generate).not.toHaveBeenCalled();
    expect(provider.stream).not.toHaveBeenCalled();
  });

  /** @rule BR-TOOLS-ASSISTANT-USAGE-006 */
  it.each([
    ['ask', (service: ToolsAssistantAgentModelService) => service.ask(input)],
    ['askStream', streamAll],
  ])('writes no text of the conversation in the run of %s', async (_name, call) => {
    const { service, runs } = setup();

    await call(service);

    expect(runs).toHaveLength(1);
    expect(JSON.stringify(runs[0])).not.toMatch(CONVERSATION);
    expect(runs[0]).toMatchObject({
      ...USAGE,
      output: { coverage: 'ANSWERED', citedSectionIds: ['sec-1'] },
    });
    expect(runs[0].durationMs).toEqual(expect.any(Number));
  });
});
