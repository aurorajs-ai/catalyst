import { Test } from '@nestjs/testing';
import { LlmDownError, LlmRateLimitedError } from '../../../domain/errors';
import { OPENAI_CLIENT } from './openai-client.provider';
import { OpenAiLlmTransport } from './openai-llm.transport';

class FakeRateLimitError extends Error {
  status = 429;
  constructor() {
    super('rate limited');
    this.name = 'RateLimitError';
  }
}

class FakeInternalServerError extends Error {
  status = 500;
  constructor() {
    super('internal server error');
    this.name = 'InternalServerError';
  }
}

describe('OpenAiLlmTransport', () => {
  let transport: OpenAiLlmTransport;
  const client = { chat: { completions: { create: jest.fn() } } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [OpenAiLlmTransport, { provide: OPENAI_CLIENT, useValue: client }],
    }).compile();

    transport = moduleRef.get(OpenAiLlmTransport);
  });

  it('exposes providerId "openai" and jsonMode capability', () => {
    expect(transport.providerId).toBe('openai');
    expect(transport.capabilities.jsonMode).toBe(true);
  });

  it('maps a successful SDK response to {text, usage, model, stopReason}', async () => {
    client.chat.completions.create.mockResolvedValue({
      choices: [{ message: { content: 'hello world' }, finish_reason: 'stop' }],
      model: 'gpt-5',
      usage: { prompt_tokens: 10, completion_tokens: 20 },
    });

    const result = await transport.invoke({
      model: 'gpt-5',
      messages: [{ role: 'user', content: 'hi' }],
      jsonMode: false,
    });

    expect(result).toEqual({
      text: 'hello world',
      usage: { inputTokens: 10, outputTokens: 20, cachedTokens: undefined },
      model: 'gpt-5',
      stopReason: 'stop',
    });
  });

  it('requests response_format json_object when jsonMode is true', async () => {
    client.chat.completions.create.mockResolvedValue({
      choices: [{ message: { content: '[]' }, finish_reason: 'stop' }],
      model: 'gpt-5',
      usage: { prompt_tokens: 1, completion_tokens: 1 },
    });

    await transport.invoke({
      model: 'gpt-5',
      messages: [{ role: 'user', content: 'hi' }],
      jsonMode: true,
    });

    expect(client.chat.completions.create).toHaveBeenCalledWith(
      expect.objectContaining({ response_format: { type: 'json_object' } }),
    );
  });

  it('maps a 429 rate-limit SDK error to LlmRateLimitedError', async () => {
    client.chat.completions.create.mockRejectedValue(new FakeRateLimitError());

    await expect(
      transport.invoke({
        model: 'gpt-5',
        messages: [{ role: 'user', content: 'hi' }],
        jsonMode: false,
      }),
    ).rejects.toThrow(LlmRateLimitedError);
  });

  it('F4 fix: normalizes inputTokens by SUBTRACTING cached tokens (OpenAI prompt_tokens INCLUDES cache reads, unlike Anthropic)', async () => {
    client.chat.completions.create.mockResolvedValue({
      choices: [{ message: { content: 'hello' }, finish_reason: 'stop' }],
      model: 'gpt-5',
      usage: {
        prompt_tokens: 1000,
        completion_tokens: 20,
        prompt_tokens_details: { cached_tokens: 400 },
      },
    });

    const result = await transport.invoke({
      model: 'gpt-5',
      messages: [{ role: 'user', content: 'hi' }],
      jsonMode: false,
    });

    expect(result.usage).toEqual({ inputTokens: 600, outputTokens: 20, cachedTokens: 400 });
  });

  it('F4 fix: floors inputTokens at 0 (never negative) if cached somehow exceeds prompt_tokens', async () => {
    client.chat.completions.create.mockResolvedValue({
      choices: [{ message: { content: 'hello' }, finish_reason: 'stop' }],
      model: 'gpt-5',
      usage: {
        prompt_tokens: 100,
        completion_tokens: 5,
        prompt_tokens_details: { cached_tokens: 400 },
      },
    });

    const result = await transport.invoke({
      model: 'gpt-5',
      messages: [{ role: 'user', content: 'hi' }],
      jsonMode: false,
    });

    expect(result.usage.inputTokens).toBe(0);
  });

  it('maps a 5xx/network SDK error to LlmDownError', async () => {
    client.chat.completions.create.mockRejectedValue(new FakeInternalServerError());

    await expect(
      transport.invoke({
        model: 'gpt-5',
        messages: [{ role: 'user', content: 'hi' }],
        jsonMode: false,
      }),
    ).rejects.toThrow(LlmDownError);
  });
});
