import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';

/**
 * Read when an engine is first needed, never at boot: `tools` ships to every project with the
 * assistant off, so a project that never opens a voice session boots without the variable.
 */
export function toolsSherpaReadModelDir(variable: string): string {
  const value = process.env[variable];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ToolsAssistantVoiceError(
      `The environment variable ${variable} has no value; set it in backend/.env.`,
    );
  }

  return value;
}
