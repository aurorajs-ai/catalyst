import { Test } from '@nestjs/testing';
import { LlmDownError, LlmRateLimitedError } from '../../../domain/errors';
import { ANTHROPIC_CLIENT } from './anthropic-client.provider';
import { AnthropicLlmTransport } from './anthropic-llm.transport';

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

describe('AnthropicLlmTransport', () => {
  let transport: AnthropicLlmTransport;
  const client = { messages: { create: jest.fn() } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [AnthropicLlmTransport, { provide: ANTHROPIC_CLIENT, useValue: client }],
    }).compile();

    transport = moduleRef.get(AnthropicLlmTransport);
  });

  it('exposes providerId "anthropic" and jsonMode capability', () => {
    expect(transport.providerId).toBe('anthropic');
    expect(transport.capabilities.jsonMode).toBe(true);
  });

  it('maps a successful SDK response to {text, usage, model, stopReason}', async () => {
    client.messages.create.mockResolvedValue({
      content: [{ type: 'text', text: 'hello world' }],
      model: 'claude-sonnet-4-5',
      stop_reason: 'end_turn',
      usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 5 },
    });

    const result = await transport.invoke({
      model: 'claude-sonnet-4-5',
      messages: [{ role: 'user', content: 'hi' }],
      jsonMode: false,
    });

    expect(result).toEqual({
      text: 'hello world',
      usage: { inputTokens: 10, outputTokens: 20, cachedTokens: 5 },
      model: 'claude-sonnet-4-5',
      stopReason: 'end_turn',
    });
  });

  it('maps a 429 rate-limit SDK error to LlmRateLimitedError', async () => {
    client.messages.create.mockRejectedValue(new FakeRateLimitError());

    await expect(
      transport.invoke({
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'hi' }],
        jsonMode: false,
      }),
    ).rejects.toThrow(LlmRateLimitedError);
  });

  it('maps a 5xx/network SDK error to LlmDownError', async () => {
    client.messages.create.mockRejectedValue(new FakeInternalServerError());

    await expect(
      transport.invoke({
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'hi' }],
        jsonMode: false,
      }),
    ).rejects.toThrow(LlmDownError);
  });
});
