import { describe, expect, it } from 'vitest';
import { ToolsAssistantVoiceError } from './index.js';

describe('ToolsAssistantVoiceError', () => {
  it('is an Error named after itself, so a catch can tell it from a provider failure', () => {
    const error = new ToolsAssistantVoiceError('speech provider failed');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ToolsAssistantVoiceError');
    expect(error.message).toBe('speech provider failed');
  });
});
