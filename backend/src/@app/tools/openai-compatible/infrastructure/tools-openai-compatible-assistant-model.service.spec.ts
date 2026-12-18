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
  channel: 'text' as const,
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
  openScreen: null,
  previousTurns: [{ question: 'Hello?', answer: 'Hi.' }],
};

describe('ToolsOpenAiCompatibleAssistantModelService', () => {
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
  };

  const monitoredFetch = vi.fn();
  const httpMonitor = { createFetch: vi.fn(() => monitoredFetch) };

  const service = () =>
    new ToolsOpenAiCompatibleAssistantModelService(keyValueConfig as never, httpMonitor as never);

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
    expect(sdk.client.mock.calls[0][0].fetch).toBe(monitoredFetch);
    expect(sdk.client.mock.calls[1][0].fetch).toBe(monitoredFetch);
    expect(httpMonitor.createFetch).toHaveBeenCalledWith({
      system: 'openai-compatible',
      level: 'METADATA',
    });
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

  describe('askStream', () => {
    const json = JSON.stringify(ANSWER);

    const chunk = (
      content: string | null,
      finishReason: string | null = null,
    ): Record<string, unknown> => ({
      id: 'chatcmpl-fictitious',
      object: 'chat.completion.chunk',
      model: 'local-returned-by-server',
      choices: [
        {
          index: 0,
          delta: content === null ? {} : { content },
          finish_reason: finishReason,
        },
      ],
    });

    const usageChunk = (usage: unknown = { prompt_tokens: 120, completion_tokens: 30 }) => ({
      id: 'chatcmpl-fictitious',
      object: 'chat.completion.chunk',
      model: 'local-returned-by-server',
      choices: [],
      usage,
    });

    const streamOf = (chunks: unknown[], failAfter?: Error) => ({
      async *[Symbol.asyncIterator]() {
        for (const item of chunks) yield item;
        if (failAfter) throw failAfter;
      },
    });

    const contentChunks = (text: string, finishReason = 'stop'): unknown[] => {
      const pieces = Array.from({ length: Math.ceil(text.length / 5) }, (_, i) =>
        text.slice(i * 5, (i + 1) * 5),
      );
      return [
        {
          ...chunk(''),
          choices: [{ index: 0, delta: { role: 'assistant' }, finish_reason: null }],
        },
        ...pieces.map((piece) => chunk(piece)),
        chunk(null, finishReason),
      ];
    };

    const collect = async (iterable: AsyncIterable<unknown>): Promise<{ type: string }[]> => {
      const events: { type: string }[] = [];
      for await (const event of iterable) events.push(event as { type: string });
      return events;
    };

    const textOf = (events: { type: string }[]): string =>
      events
        .filter((event) => event.type === 'answer-delta')
        .map((event) => (event as unknown as { text: string }).text)
        .join('');

    it('yields the answer pieces, whose join equals the final answer, then completes with the final usage chunk', async () => {
      sdk.create.mockResolvedValue(streamOf([...contentChunks(json), usageChunk()]));

      const events = await collect(service().askStream(input));
      const last = events.at(-1) as unknown as {
        type: string;
        output: { answer: string; usage: unknown };
      };

      expect(last.type).toBe('complete');
      expect(last.output).toMatchObject({
        ...ANSWER,
        usage: { inputTokens: 120, outputTokens: 30 },
      });
      expect(textOf(events)).toBe(last.output.answer);
      expect(events.filter((event) => event.type === 'answer-delta').length).toBeGreaterThan(0);
    });

    it('reports the model the server answered with, read from the chunks, not the configured one', async () => {
      sdk.create.mockResolvedValue(
        streamOf([
          ...contentChunks(json).map((item) => ({
            ...(item as object),
            model: 'google/gemma-4-e4b',
          })),
          { ...usageChunk(), model: 'google/gemma-4-e4b' },
        ]),
      );

      const events = await collect(service().askStream(input));

      const last = events.at(-1) as unknown as { output: { model: string } };
      expect(last.output.model).toBe('google/gemma-4-e4b');
      expect(last.output.model).not.toBe(FICTITIOUS_MODEL);
    });

    it('keeps the model an earlier chunk named when a later chunk names none', async () => {
      sdk.create.mockResolvedValue(
        streamOf([
          ...contentChunks(json).map((item) => ({
            ...(item as object),
            model: 'google/gemma-4-e4b',
          })),
          { ...usageChunk(), model: '' },
        ]),
      );

      const events = await collect(service().askStream(input));

      const last = events.at(-1) as unknown as { output: { model: string } };
      expect(last.output.model).toBe('google/gemma-4-e4b');
    });

    it('asks for a stream with usage, the same schema and no reasoning', async () => {
      sdk.create.mockResolvedValue(streamOf([...contentChunks(json), usageChunk()]));

      await collect(service().askStream(input));

      const params = sdk.create.mock.calls[0][0];
      expect(params.stream).toBe(true);
      expect(params.stream_options).toEqual({ include_usage: true });
      expect(params.model).toBe(FICTITIOUS_MODEL);
      expect(params.reasoning_effort).toBe('none');
      expect(params.response_format.json_schema.strict).toBe(true);
      expect(sdk.client.mock.calls[0][0].baseURL).toBe(FICTITIOUS_URL);
    });

    it('accepts a usage chunk that arrives before the finish chunk', async () => {
      const chunks = contentChunks(json);
      chunks.splice(-1, 0, usageChunk());
      sdk.create.mockResolvedValue(streamOf(chunks));

      const events = await collect(service().askStream(input));

      expect(events.at(-1)?.type).toBe('complete');
    });

    it.each(['length', 'content_filter'])(
      'raises a provider error with the usage when the finish reason is %s',
      async (reason) => {
        sdk.create.mockResolvedValue(streamOf([...contentChunks(json, reason), usageChunk()]));

        const error = await rejection(collect(service().askStream(input)));

        expect(error).toBeInstanceOf(ToolsAssistantModelError);
        expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
      },
    );

    it('raises a provider error with the usage for an unparsable JSON', async () => {
      sdk.create.mockResolvedValue(streamOf([...contentChunks('oops, not json'), usageChunk()]));

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
    });

    it('raises a provider error with the usage when the stream carries no text', async () => {
      sdk.create.mockResolvedValue(streamOf([chunk(null, 'stop'), usageChunk()]));

      const error = await rejection(collect(service().askStream(input)));

      expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
    });

    it.each([undefined, { prompt_tokens: 5 }, { prompt_tokens: 'x', completion_tokens: 1 }])(
      'raises a provider error without usage when the server reports %j',
      async (usage) => {
        sdk.create.mockResolvedValue(
          streamOf(
            usage === undefined ? contentChunks(json) : [...contentChunks(json), usageChunk(usage)],
          ),
        );

        const error = await rejection(collect(service().askStream(input)));

        expect(error).toBeInstanceOf(ToolsAssistantModelError);
        expect(error.usage).toBeUndefined();
      },
    );

    it('raises a provider error without usage and without SDK text when the request fails', async () => {
      sdk.create.mockRejectedValue(new Error('connect ECONNREFUSED secret-host'));

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).not.toContain('secret-host');
      expect(String(error.cause)).not.toContain('secret-host');
    });

    it('raises a provider error without usage when the stream breaks midway', async () => {
      sdk.create.mockResolvedValue(
        streamOf(contentChunks(json).slice(0, 3), new Error('socket hang up secret-host')),
      );

      const error = await rejection(collect(service().askStream(input)));

      expect(error.usage).toBeUndefined();
      expect(error.message).not.toContain('secret-host');
    });

    it('fails without calling the server when the URL variable is missing', async () => {
      delete process.env[URL_ENV];

      const error = await rejection(collect(service().askStream(input)));

      expect(error.message).toContain(URL_ENV);
      expect(sdk.create).not.toHaveBeenCalled();
      expect(sdk.client).not.toHaveBeenCalled();
    });
  });
});
