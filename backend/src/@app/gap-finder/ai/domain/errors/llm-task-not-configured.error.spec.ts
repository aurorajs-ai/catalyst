import { LlmDownError } from './llm-down.error';
import { LlmProviderUnavailableError } from './llm-provider-unavailable.error';
import { LlmTaskNotConfiguredError } from './llm-task-not-configured.error';

describe('LlmTaskNotConfiguredError', () => {
  it('is an Error discriminated by name, carrying the TASK (never mislabeled as a providerId)', () => {
    const error = new LlmTaskNotConfiguredError('peer-curation');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LlmTaskNotConfiguredError');
    expect(error.task).toBe('peer-curation');
    expect(error.message).toContain('peer-curation');
  });

  it('is a sibling of LlmDownError under LlmProviderUnavailableError, NOT a subclass of it (F6 fix)', () => {
    const error = new LlmTaskNotConfiguredError('peer-curation');

    expect(error).toBeInstanceOf(LlmProviderUnavailableError);
    expect(error).not.toBeInstanceOf(LlmDownError);
  });
});
