import { ToolsAssistantModelError } from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
  toolsAssistantBuildModelMessages,
} from '@app/tools/assistant-usage/shared/index.js';
import { ToolsOpenAiCompatibleAssistantModelService } from './tools-openai-compatible-assistant-model.service.js';

// The SDK is mocked at its boundary only: the client constructor and the call the adapter makes.
// No network is reached.
const sdk = vi.hoisted(() => ({ client: vi.fn(), create: vi.fn() }));

vi.mock('openai', () => ({ default: sdk.client }));

const URL_ENV = 'TOOLS_ASSISTANT_LOCAL_MODEL_URL';
const MODEL_KEY = 'tools.assistant.model';
const FICTITIOUS_MODEL = 'local-fictitious-model';
const FICTITIOUS_URL = 'http://localhost:1234/v1';

const ANSWER = {
  answer: 'Press New.',
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
  formWrites: [{ field: 'isUrgent', value: 'true' }],
  focusFields: ['isUrgent'],
};

const completion = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'chatcmpl-fictitious',
  object: 'chat.completion',
  choices: [
    {
      index: 0,
      finish_reason: 'stop',
      message: { role: 'assistant', content: JSON.stringify(ANSWER) },
    },
  ],
  usage: { prompt_tokens: 120, completion_tokens: 30, total_tokens: 150 },
  model: 'local-returned-by-server',
  ...overrides,
});

const input = {
  question: 'How do I create an invoice?',
  lang: 'en',
  sections: [
    {
      id: 'sec-1',
      title: 'Invoices',
      text: 'Press New.',
      screen: 'Invoice list',
      route: '/billing/invoice',
      navPath: ['Platform', 'Billing', 'Invoices'],
      linkedFrom: null,
    },
  ],
  actions: [
    {
      id: 'act-1',
      label: 'Create invoice',
      kind: 'create' as const,
      prefill: [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }],
    },
  ],
  form: null,
  screen: null,
  previousTurns: [{ question: 'Hello?', answer: 'Hi.' }],
};

describe('ToolsOpenAiCompatibleAssistantModelService', () => {
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
  };

  const service = () => new ToolsOpenAiCompatibleAssistantModelService(keyValueConfig as never);

  const rejection = async (promise: Promise<unknown>): Promise<ToolsAssistantModelError> => {
    try {
      await promise;
    } catch (error) {
      return error as ToolsAssistantModelError;
    }
    throw new Error('Expected the call to reject');
  };

  const originalUrl = process.env[URL_ENV];

  afterEach(() => {
    if (originalUrl === undefined) delete process.env[URL_ENV];
    else process.env[URL_ENV] = originalUrl;
  });

  beforeEach(() => {
    process.env[URL_ENV] = FICTITIOUS_URL;
    values = { [MODEL_KEY]: FICTITIOUS_MODEL };
    sdk.client.mockReset();
    sdk.create.mockReset();
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockImplementation(function () {
      return { chat: { completions: { create: sdk.create } } };
    });
    sdk.create.mockResolvedValue(completion());
  });

  it('returns the parsed answer with the tokens the provider reported', async () => {
    await expect(service().ask(input)).resolves.toEqual({
      ...ANSWER,
      usage: { inputTokens: 120, outputTokens: 30 },
      model: 'local-returned-by-server',
    });
  });

  it('reports the model the server answered with, not the configured one', async () => {
    sdk.create.mockResolvedValue(completion({ model: 'google/gemma-4-e4b' }));

    const output = await service().ask(input);

    expect(output.model).toBe('google/gemma-4-e4b');
    expect(output.model).not.toBe(FICTITIOUS_MODEL);
  });

  it('reads the URL from the environment on every call', async () => {
    const adapter = service();

    await adapter.ask(input);
    process.env[URL_ENV] = 'http://localhost:9999/v1';
    await adapter.ask(input);

    expect(sdk.client.mock.calls[0][0].baseURL).toBe(FICTITIOUS_URL);
    expect(sdk.client.mock.calls[1][0].baseURL).toBe('http://localhost:9999/v1');
  });

  it('reads the model from key-value on every call', async () => {
    const adapter = service();

    await adapter.ask(input);
    values[MODEL_KEY] = 'local-fictitious-rotated';
    await adapter.ask(input);

    expect(sdk.create.mock.calls[0][0].model).toBe(FICTITIOUS_MODEL);
    expect(sdk.create.mock.calls[1][0].model).toBe('local-fictitious-rotated');
  });

  it('sends the system prompt, the previous turns and the question as chat messages', async () => {
    await service().ask(input);

    const { messages } = sdk.create.mock.calls[0][0];
    expect(messages[0]).toEqual({
      role: 'system',
      content: toolsAssistantBuildModelMessages(input).system,
    });
    expect(messages.slice(1, 3)).toEqual([
      { role: 'user', content: 'Hello?' },
      { role: 'assistant', content: 'Hi.' },
    ]);
    const last = messages[messages.length - 1];
    expect(last.role).toBe('user');
    expect(last.content).toContain('How do I create an invoice?');
    expect(last.content).toContain('sec-1');
    expect(last.content).toContain('act-1');
  });

  it('requests the shared schema strictly, with reasoning off and no streaming', async () => {
    await service().ask(input);

    const params = sdk.create.mock.calls[0][0];
    expect(params.response_format).toEqual({
      type: 'json_schema',
      json_schema: {
        name: 'assistant_answer',
        strict: true,
        schema: TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
      },
    });
    expect(params.reasoning_effort).toBe('none');
    expect(params.stream).toBeFalsy();
  });

  it.each([undefined, null, '', '   '])(
    'fails without calling the provider when the URL variable is %j',
    async (value) => {
      if (value === undefined || value === null) delete process.env[URL_ENV];
      else process.env[URL_ENV] = value;

      const error = await rejection(service().ask(input));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).toContain(URL_ENV);
      expect(sdk.create).not.toHaveBeenCalled();
      expect(sdk.client).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, null, '', '   ', 42])(
    'fails without calling the provider when the model is %j',
    async (value) => {
      values[MODEL_KEY] = value;

      const error = await rejection(service().ask(input));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).toContain(MODEL_KEY);
      expect(sdk.create).not.toHaveBeenCalled();
    },
  );

  it('maps a failure of the SDK to an error without usage and without provider text', async () => {
    sdk.create.mockRejectedValue(new Error('connect ECONNREFUSED secret provider text'));

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toBeUndefined();
    expect(error.message).not.toContain('secret provider text');
    expect(String(error.cause)).not.toContain('secret provider text');
  });

  it('maps an empty answer text to an error that still carries the usage', async () => {
    sdk.create.mockResolvedValue(
      completion({
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: JSON.stringify({ ...ANSWER, answer: '' }),
            },
          },
        ],
      }),
    );

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it('does not read the answer from reasoning_content', async () => {
    sdk.create.mockResolvedValue(
      completion({
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: { role: 'assistant', content: '', reasoning_content: JSON.stringify(ANSWER) },
          },
        ],
      }),
    );

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it.each([
    ['text that is not JSON', { message: { role: 'assistant', content: 'oops' } }],
    ['a null content', { message: { role: 'assistant', content: null } }],
    ['a cut-off answer', { finish_reason: 'length' }],
    ['a filtered answer', { finish_reason: 'content_filter' }],
  ])('maps %s to an error that carries the usage', async (_name, choiceOverrides) => {
    sdk.create.mockResolvedValue(
      completion({
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: { role: 'assistant', content: JSON.stringify(ANSWER) },
            ...choiceOverrides,
          },
        ],
      }),
    );

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it('maps an answer without choices to an error that carries the usage', async () => {
    sdk.create.mockResolvedValue(completion({ choices: [] }));

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it('maps an answer without usage to an error that names the missing usage', async () => {
    sdk.create.mockResolvedValue(completion({ usage: undefined }));

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toBeUndefined();
    expect(error.message).toContain('usage');
  });

  it('never puts the question or the answer text in the error message', async () => {
    sdk.create.mockResolvedValue(
      completion({
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: { role: 'assistant', content: 'secret answer text, not json' },
          },
        ],
      }),
    );

    const error = await rejection(service().ask(input));

    expect(error.message).not.toContain('secret answer text');
    expect(error.message).not.toContain('How do I create an invoice?');
  });
});
