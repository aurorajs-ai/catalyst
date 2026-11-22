import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';

const API_KEY_ENV = 'ELEVENLABS_API_KEY';

/**
 * Read on every call, never at boot: `tools` ships to every project with the assistant off, so a
 * project that never opens a voice session boots without the variable. The value never leaves
 * the caller: it is not logged and no error carries it.
 */
export function toolsElevenLabsReadApiKey(): string {
  const value = process.env[API_KEY_ENV];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ToolsAssistantVoiceError(
      `The environment variable ${API_KEY_ENV} has no value; set it in backend/.env.`,
    );
  }

  return value;
}
