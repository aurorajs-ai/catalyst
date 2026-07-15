import { LlmInvalidJsonError } from './llm-invalid-json.error';

describe('LlmInvalidJsonError', () => {
  it('is an Error discriminated by name, carrying the task and an optional cause', () => {
    const cause = new Error('zod validation failed');
    const error = new LlmInvalidJsonError('peer-curation', cause);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LlmInvalidJsonError');
    expect(error.task).toBe('peer-curation');
    expect(error.cause).toBe(cause);
    expect(error.message).toContain('peer-curation');
  });
});
