/**
 * One contract over every provider adapter. The HTTP boundary is faked, never the adapter or its
 * SDK.
 */
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import { ToolsOpenAiCompatibleAgentProviderService } from '@app/tools/openai-compatible/index.js';
import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import type {
  ToolsAgentProvider,
  ToolsAgentProviderRequest,
  ToolsAgentProviderStreamEvent,
} from './tools-agent-provider.port.js';

const ANSWER = '{"category":"BUG"}';
const USAGE = { inputTokens: 100, outputTokens: 20 };
type Stop = 'end' | 'refusal' | 'truncated';

const sse = (events: [string | null, unknown][], options: { open?: boolean } = {}): Response =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const [event, data] of events) {
          const name = event ? `event: ${event}\n` : '';
          const body = typeof data === 'string' ? data : JSON.stringify(data);
          controller.enqueue(new TextEncoder().encode(`${name}data: ${body}\n\n`));
        }
        if (!options.open) controller.close();
      },
    }),
    { headers: { 'content-type': 'text/event-stream' } },
  );

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    // The SDKs retry on their own; a test must not wait for it.
    headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
  });

const anthropicEvents = (stop: Stop, open = false): Response => {
  const message = {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'answered-model',
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 1 },
  };
  const events: [string, unknown][] = [
    ['message_start', { message }],
    ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }],
    ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: ANSWER.slice(0, 5) } }],
  ];
  if (!open) {
    events.push(
      ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: ANSWER.slice(5) } }],
      ['content_block_stop', { index: 0 }],
      [
        'message_delta',
        {
          delta: {
            stop_reason: { end: 'end_turn', refusal: 'refusal', truncated: 'max_tokens' }[stop],
            stop_sequence: null,
          },
          usage: { output_tokens: 20 },
        },
      ],
      ['message_stop', {}],
    );
  }

  return sse(
    events.map(([type, data]) => [type, { type, ...(data as object) }]),
    { open },
  );
};

const openAiFinish = (stop: Stop): string =>
  ({ end: 'stop', refusal: 'content_filter', truncated: 'length' })[stop];
const openAiUsage = { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 };

const openAiAnswer = (stop: Stop, usage: unknown = openAiUsage): Response =>
  json({
    id: 'c1',
    model: 'answered-model',
    choices: [{ index: 0, finish_reason: openAiFinish(stop), message: { content: ANSWER } }],
    usage,
  });

const openAiEvents = (stop: Stop, open = false): Response => {
  const chunk = (delta: object, finish: string | null = null) => ({
    id: 'c1',
    model: 'answered-model',
    choices: [{ index: 0, delta, finish_reason: finish }],
  });
  const events: [null, unknown][] = [[null, chunk({ content: ANSWER.slice(0, 5) })]];
  if (!open) {
    events.push(
      [null, chunk({ content: ANSWER.slice(5) }, openAiFinish(stop))],
      [null, { id: 'c1', model: 'answered-model', choices: [], usage: openAiUsage }],
      [null, '[DONE]'],
    );
  }

  return sse(events, { open });
};

const fetchMock = vi.fn<typeof fetch>();
const httpMonitor = { createFetch: vi.fn(() => fetchMock) };

const sentBody = (call = 0) => JSON.parse(fetchMock.mock.calls[call][1]!.body as string);

const request = (more: Partial<ToolsAgentProviderRequest> = {}): ToolsAgentProviderRequest => ({
  model: 'some-model',
  effort: 'none',
  maxTokens: 500,
  system: 'secret-system',
  history: [{ role: 'assistant', content: 'earlier' }],
  documents: [],
  text: 'secret-text',
  outputSchema: { type: 'object' },
  ...more,
});

const ADAPTERS = [
  {
    name: 'anthropic',
    make: (): ToolsAgentProvider => new ToolsAnthropicAgentProviderService(httpMonitor as never),
    variable: 'ANTHROPIC_API_KEY',
    value: 'sk-fictitious',
    effort: 'low',
    answer: (stop: Stop) => anthropicEvents(stop),
    events: (stop: Stop, open?: boolean) => anthropicEvents(stop, open),
    unsupported: [{ documents: [{ mediaType: 'text/csv', content: Buffer.from('a') }] }],
  },
  {
    name: 'openai-compatible',
    make: (): ToolsAgentProvider =>
      new ToolsOpenAiCompatibleAgentProviderService(httpMonitor as never),
    variable: 'TOOLS_ASSISTANT_LOCAL_MODEL_URL',
    value: 'http://local.invalid/v1',
    effort: 'none',
    answer: (stop: Stop) => openAiAnswer(stop),
    events: (stop: Stop, open?: boolean) => openAiEvents(stop, open),
    unsupported: [{ documents: [{ mediaType: 'application/pdf', content: Buffer.from('a') }] }],
  },
];

describe.each(ADAPTERS)('agent provider contract: $name', (adapter) => {
  const original = process.env[adapter.variable];
  let provider: ToolsAgentProvider;

  const call = (more: Partial<ToolsAgentProviderRequest> = {}) =>
    request({ effort: adapter.effort, ...more });

  const failureOf = async (promise: Promise<unknown>): Promise<ToolsAgentRunError> => {
    const error = await promise.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ToolsAgentRunError);

    return error as ToolsAgentRunError;
  };

  const collect = async (stream: AsyncIterable<ToolsAgentProviderStreamEvent>) => {
    const events: ToolsAgentProviderStreamEvent[] = [];
    for await (const event of stream) events.push(event);

    return events;
  };

  beforeEach(() => {
    process.env[adapter.variable] = adapter.value;
    fetchMock.mockReset();
    httpMonitor.createFetch.mockClear();
    provider = adapter.make();
  });

  afterAll(() => {
    if (original === undefined) delete process.env[adapter.variable];
    else process.env[adapter.variable] = original;
  });

  it('monitors the calls at the METADATA level under its name', () => {
    expect(provider.name).toBe(adapter.name);
    expect(httpMonitor.createFetch).toHaveBeenCalledWith({
      system: adapter.name,
      level: 'METADATA',
    });
  });

  it('answers with the text, the model that answered and the usage', async () => {
    fetchMock.mockResolvedValue(adapter.answer('end'));

    await expect(provider.generate(call())).resolves.toEqual({
      text: ANSWER,
      model: 'answered-model',
      usage: USAGE,
    });
    expect(sentBody()).toMatchObject({ model: 'some-model', max_tokens: 500 });
    expect(JSON.stringify(sentBody())).toContain('earlier');
  });

  it('streams the text and ends with the answer', async () => {
    fetchMock.mockResolvedValue(adapter.events('end'));

    const events = await collect(provider.stream(call()));

    expect(events.flatMap((e) => (e.type === 'text-delta' ? [e.text] : [])).join('')).toBe(ANSWER);
    expect(events.filter((e) => e.type === 'usage').at(-1)).toEqual({
      type: 'usage',
      usage: USAGE,
      model: 'answered-model',
    });
    expect(events.at(-1)).toEqual({
      type: 'answer',
      answer: { text: ANSWER, model: 'answered-model', usage: USAGE },
    });
  });

  it('ends with the answer when the consumer is slower than the provider', async () => {
    fetchMock.mockResolvedValue(adapter.events('end'));

    const events: ToolsAgentProviderStreamEvent[] = [];
    for await (const event of provider.stream(call())) {
      events.push(event);
      // The whole response arrives meanwhile.
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    expect(events.filter((e) => e.type === 'usage').at(-1)).toMatchObject({ usage: USAGE });
    expect(events.at(-1)).toMatchObject({ type: 'answer', answer: { text: ANSWER, usage: USAGE } });
  });

  it('cancels the request when the consumer stops the stream', async () => {
    fetchMock.mockResolvedValue(adapter.events('end', true));

    for await (const event of provider.stream(call())) {
      if (event.type === 'text-delta') break;
    }

    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true);
  });

  it.each([
    ['refusal', 'REFUSAL'],
    ['truncated', 'MAX_TOKENS'],
  ] as const)('fails on %s with the usage, not retryable', async (stop, code) => {
    fetchMock.mockResolvedValueOnce(adapter.answer(stop));
    const generated = await failureOf(provider.generate(call()));
    fetchMock.mockResolvedValueOnce(adapter.events(stop));
    const streamed = await failureOf(collect(provider.stream(call())));

    for (const error of [generated, streamed]) {
      expect(error).toMatchObject({
        code,
        isRetryable: false,
        usage: USAGE,
        model: 'answered-model',
      });
    }
  });

  it.each([
    [401, 'REJECTED_CREDENTIAL', false],
    [403, 'REJECTED_CREDENTIAL', false],
    [404, 'UNUSABLE_MODEL', false],
    [400, 'REQUEST_REJECTED', false],
    [429, 'PROVIDER_FAILED', true],
    [500, 'PROVIDER_FAILED', true],
  ])('classifies HTTP %i as %s without the text of the provider', async (status, code, retry) => {
    fetchMock.mockImplementation(async () =>
      json({ error: { type: 'x', message: 'echo secret-text' } }, status),
    );

    for (const failure of [provider.generate(call()), collect(provider.stream(call()))]) {
      const error = await failureOf(failure);
      expect(error).toMatchObject({ code, isRetryable: retry });
      expect(error.message).toContain(String(status));
      expect(error.message).not.toContain('secret');
    }
  });

  it('fails a call that gets no response as retryable', async () => {
    fetchMock.mockImplementation(async () => {
      throw new TypeError('secret-text');
    });

    const error = await failureOf(provider.generate(call()));

    expect(error).toMatchObject({ code: 'PROVIDER_FAILED', isRetryable: true });
    expect(error.message).not.toContain('secret');
  }, 30_000);

  it.each(adapter.unsupported)('refuses an input it cannot read, without a call', async (input) => {
    const error = await failureOf(provider.generate(call(input)));

    expect(error.code).toBe('UNSUPPORTED');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('constructs without its variable and names it on each call', async () => {
    delete process.env[adapter.variable];
    const unconfigured = adapter.make();

    expect(unconfigured.isConfigured()).toBe(false);
    for (const failure of [unconfigured.generate(call()), collect(unconfigured.stream(call()))]) {
      const error = await failureOf(failure);
      expect(error.code).toBe('MISSING_CONFIGURATION');
      expect(error.message).toContain(adapter.variable);
    }
    expect(fetchMock).not.toHaveBeenCalled();

    process.env[adapter.variable] = adapter.value;
    expect(unconfigured.isConfigured()).toBe(true);
  });
});

describe('agent provider anthropic: request and deferred calls', () => {
  const original = process.env['ANTHROPIC_API_KEY'];
  let provider: ToolsAnthropicAgentProviderService;

  const batch = (more: object) => ({
    id: 'batch_1',
    type: 'message_batch',
    processing_status: 'ended',
    results_url: 'https://api.anthropic.com/v1/messages/batches/batch_1/results',
    ...more,
  });

  const message = (stop_reason: string) => ({
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'answered-model',
    content: [{ type: 'text', text: ANSWER }],
    stop_reason,
    usage: { input_tokens: 100, output_tokens: 20 },
  });

  const results = (result: object): void => {
    fetchMock
      .mockResolvedValueOnce(json(batch({})))
      .mockResolvedValueOnce(json(batch({})))
      .mockResolvedValueOnce(new Response(`${JSON.stringify({ custom_id: 'run-1', result })}\n`));
  };

  beforeEach(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
    fetchMock.mockReset();
    provider = new ToolsAnthropicAgentProviderService(httpMonitor as never);
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it('declares documents, streaming, deferred calls and the efforts of the SDK', () => {
    expect(provider.capabilities).toEqual({
      documents: true,
      streaming: true,
      deferred: true,
      effortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
    });
  });

  it('writes documents before the text, as an image or a document block', async () => {
    fetchMock.mockResolvedValue(anthropicEvents('end'));

    await provider.generate(
      request({
        effort: 'high',
        history: [],
        documents: [
          { mediaType: 'application/pdf', content: Buffer.from('a') },
          { mediaType: 'image/png', content: Buffer.from('b') },
        ],
      }),
    );

    expect(sentBody()).toEqual({
      model: 'some-model',
      max_tokens: 500,
      system: 'secret-system',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: 'YQ==' },
            },
            { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'Yg==' } },
            { type: 'text', text: 'secret-text' },
          ],
        },
      ],
      output_config: {
        format: { type: 'json_schema', schema: { type: 'object' } },
        effort: 'high',
      },
      stream: true,
    });
  });

  it('submits a batch of one request labelled with the run', async () => {
    fetchMock.mockResolvedValue(json(batch({ processing_status: 'in_progress' })));

    await expect(provider.submit(request({ effort: 'low' }), 'run-1')).resolves.toEqual({
      reference: 'batch_1',
    });
    expect(sentBody().requests).toEqual([
      { custom_id: 'run-1', params: expect.objectContaining({ model: 'some-model' }) },
    ]);
  });

  it('reports a batch that has not ended as pending', async () => {
    fetchMock.mockResolvedValue(json(batch({ processing_status: 'in_progress' })));

    await expect(provider.collect('batch_1')).resolves.toEqual({ status: 'PENDING' });
  });

  it('collects the answer of an ended batch', async () => {
    results({ type: 'succeeded', message: message('end_turn') });

    await expect(provider.collect('batch_1')).resolves.toEqual({
      status: 'ANSWERED',
      answer: { text: ANSWER, model: 'answered-model', usage: USAGE },
    });
  });

  it.each(['errored', 'canceled', 'expired'])('ends a batch request that %s', async (type) => {
    results({ type, error: { type: 'error', error: { message: 'secret' } } });

    const result = await provider.collect('batch_1');

    expect(result).toMatchObject({ status: 'FAILED', error: { code: 'DEFERRED_ENDED' } });
    expect(result.status === 'FAILED' && result.error.message).toContain(type);
  });

  it('ends a batch the provider no longer has, without blaming the model', async () => {
    fetchMock.mockResolvedValue(json({ type: 'error', error: { type: 'not_found_error' } }, 404));

    await expect(provider.collect('batch_1')).resolves.toMatchObject({
      status: 'FAILED',
      error: { code: 'DEFERRED_ENDED' },
    });
  });

  it('ends a batch answer that was refused, with its usage', async () => {
    results({ type: 'succeeded', message: message('refusal') });

    await expect(provider.collect('batch_1')).resolves.toMatchObject({
      status: 'FAILED',
      error: { code: 'REFUSAL', usage: USAGE },
    });
  });

  it('throws when the batch cannot be asked', async () => {
    fetchMock.mockResolvedValue(json({}, 500));

    await expect(provider.collect('batch_1')).rejects.toMatchObject({ code: 'PROVIDER_FAILED' });
  });
});

describe('agent provider openai-compatible: request', () => {
  const original = process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'];
  let provider: ToolsOpenAiCompatibleAgentProviderService;

  beforeEach(() => {
    process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'] = 'http://local.invalid/v1';
    fetchMock.mockReset();
    provider = new ToolsOpenAiCompatibleAgentProviderService(httpMonitor as never);
  });

  afterAll(() => {
    if (original === undefined) delete process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'];
    else process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'] = original;
  });

  it('supports streaming only, without reasoning', () => {
    expect(provider.capabilities).toEqual({
      documents: false,
      streaming: true,
      deferred: false,
      effortLevels: ['none'],
    });
  });

  it('writes the chat completion the local server expects', async () => {
    fetchMock.mockResolvedValue(openAiAnswer('end'));

    await provider.generate(request());

    expect(sentBody()).toEqual({
      model: 'some-model',
      max_tokens: 500,
      messages: [
        { role: 'system', content: 'secret-system' },
        { role: 'assistant', content: 'earlier' },
        { role: 'user', content: 'secret-text' },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'agent_answer', strict: true, schema: { type: 'object' } },
      },
      reasoning_effort: 'none',
    });
  });

  it('fails an answer without usage', async () => {
    fetchMock.mockResolvedValue(openAiAnswer('end', null));

    await expect(provider.generate(request())).rejects.toMatchObject({ code: 'INVALID_ANSWER' });
  });

  it('has no deferred calls', async () => {
    await expect(provider.submit()).rejects.toMatchObject({ code: 'UNSUPPORTED' });
    await expect(provider.collect()).rejects.toMatchObject({ code: 'UNSUPPORTED' });
  });
});

const version = (more: object = {}) => ({
  model: 'some-model',
  effort: 'low',
  maxTokens: 500,
  takesDocuments: false,
  ...more,
});

/** A server that never answers: only the timeout of the adapter ends the call. */
const hang = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init!.signal!.addEventListener('abort', () => reject(new DOMException('', 'AbortError')));
  });

const calledUrls = () => fetchMock.mock.calls.map(([url]) => String(url as string | URL));

describe('agent provider anthropic: check', () => {
  const original = process.env['ANTHROPIC_API_KEY'];
  let provider: ToolsAnthropicAgentProviderService;

  const supported = { supported: true };
  const model = (more: object = {}) => ({
    id: 'some-model',
    type: 'model',
    max_tokens: 1000,
    capabilities: {
      structured_outputs: supported,
      effort: { supported: true, low: supported, xhigh: null, max: { supported: false } },
    },
    lifecycle: 'active',
    deprecated_at: null,
    retires_at: null,
    ...more,
  });

  beforeEach(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
    fetchMock.mockReset();
    provider = new ToolsAnthropicAgentProviderService(httpMonitor as never);
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it('asks only for the model, which generates nothing', async () => {
    fetchMock.mockResolvedValue(json(model()));

    await expect(provider.check(version())).resolves.toEqual({
      ok: true,
      modelRetiresAt: null,
      modelWarning: null,
    });
    expect(calledUrls()).toEqual(['https://api.anthropic.com/v1/models/some-model']);
    expect(fetchMock.mock.calls[0][1]!.method?.toUpperCase()).toBe('GET');
  });

  it('names the variable when it has no value, without a call', async () => {
    delete process.env['ANTHROPIC_API_KEY'];

    const result = await provider.check(version());

    expect(result.ok).toBe(false);
    expect(result.message).toContain('ANTHROPIC_API_KEY');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a rejected credential',
      401,
      'authentication_error',
      'echo sk-fictitious',
      'ANTHROPIC_API_KEY',
    ],
    [
      'an account without credit',
      400,
      'invalid_request_error',
      'Your credit balance is too low',
      'credit',
    ],
    ['a billing error', 402, 'billing_error', 'echo secret', 'credit'],
    ['an unknown model', 404, 'not_found_error', 'echo secret', 'some-model'],
    ['a failure of the provider', 529, 'overloaded_error', 'echo secret', '529'],
  ])('reports %s', async (_case, status, type, text, expected) => {
    fetchMock.mockResolvedValue(json({ type: 'error', error: { type, message: text } }, status));

    const result = await provider.check(version());

    expect(result.ok).toBe(false);
    expect(result.message).toContain(expected);
    expect(result.message).not.toContain(text);
    expect(result.message).not.toContain('sk-fictitious');
  });

  it('gives up on a provider that does not answer, without a second try', async () => {
    fetchMock.mockImplementation(hang);
    vi.useFakeTimers();

    const checking = provider.check(version());
    await vi.advanceTimersByTimeAsync(10_000);
    const result = await checking;
    vi.useRealTimers();

    expect(result).toMatchObject({ ok: false });
    expect(result.message).toContain('did not answer');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['more tokens than the model writes', { maxTokens: 1001 }, {}, '1001'],
    ['an effort the model lacks', { effort: 'max' }, {}, 'max'],
    ['an effort the adapter lacks', { effort: 'none' }, {}, 'none'],
    [
      'structured outputs the model lacks',
      {},
      { capabilities: { structured_outputs: { supported: false } } },
      'structured',
    ],
    [
      'a model without any effort',
      {},
      { capabilities: { effort: { supported: false } } },
      'effort',
    ],
  ])('refuses %s', async (_case, asked, reported, expected) => {
    fetchMock.mockResolvedValue(json(model(reported)));

    const result = await provider.check(version(asked));

    expect(result.ok).toBe(false);
    expect(result.message).toContain(expected);
    expect(result.message).toContain('some-model');
  });

  it('refuses an agent with documents on a model that reads no PDF', async () => {
    const answer = () =>
      Response.json({
        id: 'some-model',
        type: 'model',
        capabilities: { pdf_input: { supported: false } },
      });

    fetchMock.mockImplementation(async () => answer());
    const refused = await provider.check(version({ takesDocuments: true }));
    const withoutDocuments = await provider.check(version());

    expect(refused.ok).toBe(false);
    expect(refused.message).toContain('PDF');
    expect(refused.message).toContain('some-model');
    expect(withoutDocuments.ok).toBe(true);
  });

  it('takes a field the API does not report as no problem', async () => {
    fetchMock.mockResolvedValue(json({ id: 'some-model', type: 'model', capabilities: null }));

    await expect(
      provider.check(version({ maxTokens: 9999, effort: 'xhigh', takesDocuments: true })),
    ).resolves.toEqual({
      ok: true,
      modelRetiresAt: null,
      modelWarning: null,
    });
  });

  it('warns of a deprecated model with its retirement day, and stays ready', async () => {
    fetchMock.mockResolvedValue(
      json(
        model({
          lifecycle: 'deprecated',
          deprecated_at: '2026-10-01T00:00:00Z',
          retires_at: '2027-04-01T00:00:00Z',
        }),
      ),
    );

    const result = await provider.check(version());

    expect(result).toMatchObject({ ok: true, modelRetiresAt: '2027-04-01' });
    expect(result.modelWarning).toContain('deprecated');
    expect(result.modelWarning).toContain('2026-10-01');
  });

  it('refuses a retired model', async () => {
    fetchMock.mockResolvedValue(
      json(model({ lifecycle: 'retired', retires_at: '2026-01-05T00:00:00Z' })),
    );

    const result = await provider.check(version());

    expect(result).toMatchObject({ ok: false, modelRetiresAt: '2026-01-05' });
    expect(result.message).toContain('retired');
  });
});

describe('agent provider openai-compatible: check', () => {
  const original = process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'];
  let provider: ToolsOpenAiCompatibleAgentProviderService;

  const list = (...ids: string[]) =>
    json({ object: 'list', data: ids.map((id) => ({ id, object: 'model' })) });
  const local = (more: object = {}) => version({ effort: 'none', ...more });

  beforeEach(() => {
    process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'] = 'http://local.invalid/v1';
    fetchMock.mockReset();
    provider = new ToolsOpenAiCompatibleAgentProviderService(httpMonitor as never);
  });

  afterAll(() => {
    if (original === undefined) delete process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'];
    else process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'] = original;
  });

  it('asks only for the model list of the server', async () => {
    fetchMock.mockResolvedValue(list('other', 'some-model'));

    await expect(provider.check(local())).resolves.toEqual({ ok: true });
    expect(calledUrls()).toEqual(['http://local.invalid/v1/models']);
    expect(fetchMock.mock.calls[0][1]!.method?.toUpperCase()).toBe('GET');
  });

  it('names a model the server does not list', async () => {
    fetchMock.mockResolvedValue(list('other'));

    const result = await provider.check(local());

    expect(result.ok).toBe(false);
    expect(result.message).toContain('some-model');
  });

  it('names the variable when it has no value, without a call', async () => {
    delete process.env['TOOLS_ASSISTANT_LOCAL_MODEL_URL'];

    const result = await provider.check(local());

    expect(result.ok).toBe(false);
    expect(result.message).toContain('TOOLS_ASSISTANT_LOCAL_MODEL_URL');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an agent with documents, which it cannot read, without a call', async () => {
    const result = await provider.check(local({ takesDocuments: true }));

    expect(result.ok).toBe(false);
    expect(result.message).toContain('documents');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an effort the adapter lacks', async () => {
    const result = await provider.check(local({ effort: 'high' }));

    expect(result.ok).toBe(false);
    expect(result.message).toContain('high');
  });

  it.each([
    ['a rejected request', 401, '401'],
    ['a server without that route', 404, '404'],
  ])('reports %s without its text', async (_case, status, expected) => {
    fetchMock.mockResolvedValue(json({ error: { message: 'echo secret' } }, status));

    const result = await provider.check(local());

    expect(result.ok).toBe(false);
    expect(result.message).toContain(expected);
    expect(result.message).not.toContain('secret');
  });

  it('gives up on a server that does not answer, without a second try', async () => {
    fetchMock.mockImplementation(hang);
    vi.useFakeTimers();

    const checking = provider.check(local());
    await vi.advanceTimersByTimeAsync(10_000);
    const result = await checking;
    vi.useRealTimers();

    expect(result.ok).toBe(false);
    expect(result.message).toContain('did not answer');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('agent provider failure: account problems', () => {
  const original = process.env['ANTHROPIC_API_KEY'];

  beforeEach(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
    fetchMock.mockReset();
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it.each([
    [400, 'invalid_request_error', 'Your credit balance is too low to access the API: secret-text'],
    [402, 'billing_error', 'secret-text'],
  ])('reads HTTP %i %s as a rejected account, without the text', async (status, type, text) => {
    fetchMock.mockResolvedValue(json({ type: 'error', error: { type, message: text } }, status));
    const provider = new ToolsAnthropicAgentProviderService(httpMonitor as never);

    const error = await provider.generate(request({ effort: 'low' })).catch((reason) => reason);

    expect(error).toMatchObject({ code: 'REJECTED_CREDENTIAL', isRetryable: false });
    expect(error.message).toContain('credit');
    expect(error.message).not.toContain('secret');
  });

  it.each([
    ['authentication_error', 'REJECTED_CREDENTIAL'],
    ['billing_error', 'REJECTED_CREDENTIAL'],
    ['permission_error', 'REJECTED_CREDENTIAL'],
    ['not_found_error', 'UNUSABLE_MODEL'],
    ['api_error', 'DEFERRED_ENDED'],
  ])('ends a batch request errored with %s as %s', async (type, code) => {
    const batch = {
      id: 'batch_1',
      type: 'message_batch',
      processing_status: 'ended',
      results_url: 'https://api.anthropic.com/v1/messages/batches/batch_1/results',
    };
    const result = {
      type: 'errored',
      error: { type: 'error', error: { type, message: 'secret' } },
    };
    fetchMock
      .mockResolvedValueOnce(json(batch))
      .mockResolvedValueOnce(json(batch))
      .mockResolvedValueOnce(new Response(`${JSON.stringify({ custom_id: 'run-1', result })}\n`));
    const provider = new ToolsAnthropicAgentProviderService(httpMonitor as never);

    const collected = await provider.collect('batch_1');

    expect(collected).toMatchObject({ status: 'FAILED', error: { code } });
    expect(collected.status === 'FAILED' && collected.error.message).not.toContain('secret');
  });
});
