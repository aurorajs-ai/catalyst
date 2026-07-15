import { LlmDownError } from './llm-down.error';

describe('LlmDownError', () => {
  it('is an Error discriminated by name, carrying the provider id and an optional cause', () => {
    const cause = new Error('socket hang up');
    const error = new LlmDownError('anthropic', cause);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LlmDownError');
    expect(error.providerId).toBe('anthropic');
    expect(error.cause).toBe(cause);
    expect(error.message).toContain('anthropic');
  });

  it('allows omitting the cause (e.g. missing API key => inert transport)', () => {
    const error = new LlmDownError('openai');

    expect(error.cause).toBeUndefined();
  });
});
