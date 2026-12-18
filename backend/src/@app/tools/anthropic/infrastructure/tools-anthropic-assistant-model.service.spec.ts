import { ToolsAssistantModelError } from '@app/tools/assistant-usage/domain/index.js';
import { ToolsAnthropicAssistantModelService } from './tools-anthropic-assistant-model.service.js';

// The SDK is mocked at its boundary only: the client constructor and the call the adapter makes.
// No network is reached.
const sdk = vi.hoisted(() => ({ client: vi.fn(), create: vi.fn(), stream: vi.fn() }));

vi.mock('@anthropic-ai/sdk', () => ({ default: sdk.client }));

const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const MODEL_KEY = 'tools.assistant.model';
const FICTITIOUS_MODEL = 'claude-fictitious-model';
const FICTITIOUS_API_KEY = 'sk-ant-fictitious-0000';

const ANSWER = {
  answer: 'Press New.',
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
  formWrites: [{ field: 'isUrgent', value: 'true' }],
  focusFields: ['isUrgent'],
};

const message = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'msg_fictitious',
  type: 'message',
  role: 'assistant',
  content: [{ type: 'text', text: JSON.stringify(ANSWER) }],
  stop_reason: 'end_turn',
  usage: { input_tokens: 120, output_tokens: 30 },
  model: 'claude-returned-by-provider',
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
  previousTurns: [],
};

describe('ToolsAnthropicAssistantModelService', () => {
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
  };

  const monitoredFetch = vi.fn();
  const httpMonitor = { createFetch: vi.fn(() => monitoredFetch) };

  const service = () =>
    new ToolsAnthropicAssistantModelService(keyValueConfig as never, httpMonitor as never);

  const rejection = async (promise: Promise<unknown>): Promise<ToolsAssistantModelError> => {
    try {
      await promise;
    } catch (error) {
      return error as ToolsAssistantModelError;
    }
    throw new Error('Expected the call to reject');
  };

  const originalApiKey = process.env[API_KEY_ENV];

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env[API_KEY_ENV];
    else process.env[API_KEY_ENV] = originalApiKey;
  });

  beforeEach(() => {
    process.env[API_KEY_ENV] = FICTITIOUS_API_KEY;
    values = { [MODEL_KEY]: FICTITIOUS_MODEL };
    sdk.client.mockReset();
    sdk.create.mockReset();
    sdk.stream.mockReset();
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockImplementation(function () {
      return { messages: { create: sdk.create, stream: sdk.stream } };
    });
    sdk.create.mockResolvedValue(message());
  });

  it('returns the parsed answer with the tokens the provider reported', async () => {
    await expect(service().ask(input)).resolves.toEqual({
      answer: 'Press New.',
      coverage: 'ANSWERED',
      citedSectionIds: ['sec-1'],
      chosenActions: [{ actionId: 'act-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
      formWrites: [{ field: 'isUrgent', value: 'true' }],
      focusFields: ['isUrgent'],
      usage: { inputTokens: 120, outputTokens: 30 },
      model: 'claude-returned-by-provider',
    });
  });

  it('reports the model the provider answered with, not the configured one', async () => {
    sdk.create.mockResolvedValue(message({ model: 'another-model-served' }));

    const output = await service().ask(input);

    expect(output.model).toBe('another-model-served');
  });

  it('reports the tokens also when the answer declines the question', async () => {
    sdk.create.mockResolvedValue(
      message({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              ...ANSWER,
              coverage: 'NOT_FOUND',
              citedSectionIds: [],
              chosenActions: [],
              formWrites: [],
              focusFields: [],
            }),
          },
        ],
      }),
    );

    const output = await service().ask(input);

    expect(output.coverage).toBe('NOT_FOUND');
    expect(output.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it('reads the API key from the environment on every call', async () => {
    const adapter = service();

    await adapter.ask(input);
    process.env[API_KEY_ENV] = 'sk-ant-fictitious-rotated';
    await adapter.ask(input);

    expect(sdk.client).toHaveBeenNthCalledWith(1, {
      apiKey: FICTITIOUS_API_KEY,
      fetch: monitoredFetch,
    });
    expect(sdk.client).toHaveBeenNthCalledWith(2, {
      apiKey: 'sk-ant-fictitious-rotated',
      fetch: monitoredFetch,
    });
  });

  it('monitors its calls as system anthropic at METADATA level, with one fetch for every client', async () => {
    const adapter = service();
    await adapter.ask(input);
    await adapter.ask(input);

    expect(httpMonitor.createFetch).toHaveBeenCalledTimes(1);
    expect(httpMonitor.createFetch).toHaveBeenCalledWith({
      system: 'anthropic',
      level: 'METADATA',
    });
  });

  it('sends the question, the sections and the actions to the SDK', async () => {
    await service().ask(input);

    const params = sdk.create.mock.calls[0][0];
    expect(params.model).toBe(FICTITIOUS_MODEL);
    expect(JSON.stringify(params.messages)).toContain('How do I create an invoice?');
    expect(JSON.stringify(params.messages)).toContain('sec-1');
    expect(JSON.stringify(params.messages)).toContain('act-1');
  });

  it('reads the model from key-value on every call', async () => {
    const adapter = service();

    await adapter.ask(input);
    values[MODEL_KEY] = 'claude-fictitious-rotated';
    await adapter.ask(input);

    expect(sdk.create.mock.calls[0][0].model).toBe(FICTITIOUS_MODEL);
    expect(sdk.create.mock.calls[1][0].model).toBe('claude-fictitious-rotated');
  });

  it.each([undefined, null, '', '   ', 42])(
    'fails without calling the provider when the model is %j',
    async (value) => {
      values[MODEL_KEY] = value;

      const error = await rejection(service().ask(input));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).toContain(MODEL_KEY);
      expect(sdk.create).not.toHaveBeenCalled();
      expect(sdk.client).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, '', '   '])(
    'fails without calling the provider when the API key variable is %j',
    async (value) => {
      if (value === undefined) delete process.env[API_KEY_ENV];
      else process.env[API_KEY_ENV] = value;

      const error = await rejection(service().ask(input));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).toContain(API_KEY_ENV);
      expect(sdk.create).not.toHaveBeenCalled();
      expect(sdk.client).not.toHaveBeenCalled();
    },
  );

  it('never reads the API key from key-value', async () => {
    await service().ask(input);

    expect(keyValueConfig.getKeyValue.mock.calls.map(([key]) => key)).toEqual([MODEL_KEY]);
  });

  it('maps a failure of the SDK to an error without usage and without the key', async () => {
    sdk.create.mockRejectedValue(new Error(`401 invalid x-api-key ${FICTITIOUS_API_KEY}`));

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toBeUndefined();
    expect(error.message).not.toContain(FICTITIOUS_API_KEY);
    expect(String(error.cause)).not.toContain(FICTITIOUS_API_KEY);
  });

  it('maps an unknown coverage to an error that still carries the usage', async () => {
    sdk.create.mockResolvedValue(
      message({
        content: [{ type: 'text', text: JSON.stringify({ ...ANSWER, coverage: 'MAYBE' }) }],
      }),
    );

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it.each([
    ['text that is not JSON', { content: [{ type: 'text', text: 'oops' }] }],
    ['an answer without a text block', { content: [] }],
    ['a refusal', { stop_reason: 'refusal' }],
    ['a cut-off answer', { stop_reason: 'max_tokens' }],
  ])('maps %s to an error that carries the usage', async (_name, overrides) => {
    sdk.create.mockResolvedValue(message(overrides));

    const error = await rejection(service().ask(input));

    expect(error).toBeInstanceOf(ToolsAssistantModelError);
    expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
  });

  it('never puts the question or the answer text in the error message', async () => {
    sdk.create.mockResolvedValue(
      message({ content: [{ type: 'text', text: 'secret answer text, not json' }] }),
    );

    const error = await rejection(service().ask(input));

    expect(error.message).not.toContain('secret answer text');
    expect(error.message).not.toContain('How do I create an invoice?');
  });

  describe('askStream', () => {
    const textDelta = (text: string) => ({
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'text_delta', text },
    });

    /** The slice of the SDK stream the adapter uses: its events and the final message. */
    const fakeStream = (
      events: unknown[],
      final: Record<string, unknown> | Error = message(),
      failAfterEvents?: Error,
      /** What the SDK stream accumulated so far: set once `message_start` arrived. */
      currentMessage?: unknown,
    ) => ({
      currentMessage,
      async *[Symbol.asyncIterator]() {
        for (const event of events) yield event;
        if (failAfterEvents) throw failAfterEvents;
      },
      finalMessage: () => (final instanceof Error ? Promise.reject(final) : Promise.resolve(final)),
    });

    const chunksOf = (text: string, size: number): string[] =>
      Array.from({ length: Math.ceil(text.length / size) }, (_, i) =>
        text.slice(i * size, (i + 1) * size),
      );

    const collect = async (iterable: AsyncIterable<unknown>): Promise<unknown[]> => {
      const events: unknown[] = [];
      for await (const event of iterable) events.push(event);
      return events;
    };

    const answerJson = JSON.stringify(ANSWER);
    const deltasOf = (json: string) => chunksOf(json, 7).map((chunk) => textDelta(chunk));

    it('yields the answer pieces, whose join equals the final answer, then completes with usage', async () => {
      sdk.stream.mockReturnValue(
        fakeStream([{ type: 'message_start' }, ...deltasOf(answerJson), { type: 'message_stop' }]),
      );

      const events = await collect(service().askStream(input));
      const last = events.at(-1);
      const pieces = events.slice(0, -1);

      expect(pieces.every((event) => (event as { type: string }).type === 'answer-delta')).toBe(
        true,
      );
      expect(pieces.length).toBeGreaterThan(0);
      expect(last).toMatchObject({
        type: 'complete',
        output: {
          answer: 'Press New.',
          coverage: 'ANSWERED',
          usage: { inputTokens: 120, outputTokens: 30 },
        },
      });
      expect(pieces.map((event) => (event as { text: string }).text).join('')).toBe(
        (last as { output: { answer: string } }).output.answer,
      );
    });

    it('sends the same request as the single call, read from key-value and the environment', async () => {
      sdk.stream.mockReturnValue(fakeStream(deltasOf(answerJson)));

      await collect(service().askStream(input));

      expect(sdk.client).toHaveBeenCalledWith({
        apiKey: FICTITIOUS_API_KEY,
        fetch: monitoredFetch,
      });
      const params = sdk.stream.mock.calls[0][0];
      expect(params.model).toBe(FICTITIOUS_MODEL);
      expect(params.output_config.format.type).toBe('json_schema');
      expect(JSON.stringify(params.messages)).toContain('How do I create an invoice?');
    });

    it('ignores events that are not text deltas', async () => {
      sdk.stream.mockReturnValue(
        fakeStream([
          { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
          {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'thinking_delta', thinking: 'x' },
          },
          ...deltasOf(answerJson),
        ]),
      );

      const events = await collect(service().askStream(input));

      const spokenText = events
        .filter((event) => (event as { type: string }).type === 'answer-delta')
        .map((event) => (event as { text: string }).text)
        .join('');
      expect(spokenText).toBe('Press New.');
      expect(events.at(-1)).toMatchObject({ type: 'complete' });
    });

    it.each([
      ['a refusal', message({ stop_reason: 'refusal' })],
      ['a cut-off answer', message({ stop_reason: 'max_tokens' })],
      ['an unparsable JSON', message({ content: [{ type: 'text', text: 'oops' }] })],
      [
        'an unknown coverage',
        message({
          content: [{ type: 'text', text: JSON.stringify({ ...ANSWER, coverage: 'MAYBE' }) }],
        }),
      ],
      ['no text block', message({ content: [] })],
    ])('raises a provider error with the usage for %s', async (_name, final) => {
      sdk.stream.mockReturnValue(fakeStream(deltasOf(answerJson), final));

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 30 });
    });

    it('raises a provider error without usage and without SDK text when the request fails', async () => {
      sdk.stream.mockReturnValue(
        fakeStream([], message(), new Error(`401 invalid x-api-key ${FICTITIOUS_API_KEY}`)),
      );

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
      expect(error.message).not.toContain(FICTITIOUS_API_KEY);
      expect(String(error.cause)).not.toContain(FICTITIOUS_API_KEY);
    });

    it('carries the usage the provider already reported when the stream breaks mid-way', async () => {
      sdk.stream.mockReturnValue(
        fakeStream(
          deltasOf(answerJson).slice(0, 2),
          message(),
          new Error(`connection reset ${FICTITIOUS_API_KEY}`),
          { usage: { input_tokens: 120, output_tokens: 7 } },
        ),
      );

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toEqual({ inputTokens: 120, outputTokens: 7 });
      expect(error.message).not.toContain(FICTITIOUS_API_KEY);
      expect(String(error.cause)).not.toContain(FICTITIOUS_API_KEY);
    });

    it.each([
      ['no snapshot yet (the request failed before message_start)', undefined],
      ['a snapshot with no usable counts', { usage: { input_tokens: 'x' } }],
    ])('reports no usage for a break with %s', async (_label, snapshot) => {
      sdk.stream.mockReturnValue(
        fakeStream([], message(), new Error('connection reset'), snapshot),
      );

      const error = await rejection(collect(service().askStream(input)));

      expect(error.usage).toBeUndefined();
    });

    it('raises a provider error without usage when the final message cannot be read', async () => {
      sdk.stream.mockReturnValue(fakeStream(deltasOf(answerJson), new Error('stream aborted')));

      const error = await rejection(collect(service().askStream(input)));

      expect(error).toBeInstanceOf(ToolsAssistantModelError);
      expect(error.usage).toBeUndefined();
    });

    it('fails without calling the provider when the API key or the model is missing', async () => {
      delete process.env[API_KEY_ENV];
      expect((await rejection(collect(service().askStream(input)))).message).toContain(API_KEY_ENV);

      process.env[API_KEY_ENV] = FICTITIOUS_API_KEY;
      values[MODEL_KEY] = '';
      expect((await rejection(collect(service().askStream(input)))).message).toContain(MODEL_KEY);

      expect(sdk.stream).not.toHaveBeenCalled();
    });
  });
});
