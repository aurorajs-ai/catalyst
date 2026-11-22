import {
  ToolsAssistantVoiceError,
  type ToolsAssistantSpeechToText,
  type ToolsAssistantTextToSpeech,
} from '../index.js';
import type { SpeechToTextScenario, TextToSpeechScenario } from './contract.types.js';

export type InMemorySpeechToTextDefect = 'leaks-provider-text' | 'raw-error' | 'sends-empty-audio';
export type InMemoryTextToSpeechDefect =
  'odd-chunks' | 'leaks-provider-text' | 'raw-error' | 'sends-empty-text';

/**
 * A compliant adapter over a scenario-driven fake transport, and, with a `defect`, a broken one. It
 * proves the batteries pass for a correct adapter and fail for each defect; it is not a provider.
 */
export function createInMemorySpeechToText(
  scenario: SpeechToTextScenario,
  defect?: InMemorySpeechToTextDefect,
): ToolsAssistantSpeechToText {
  return {
    async transcribe({ audio }) {
      if (scenario.kind === 'missing-configuration') {
        throw defect === 'raw-error'
          ? new Error('API key missing')
          : new ToolsAssistantVoiceError('speech to text is not configured');
      }
      if (scenario.kind === 'provider-failure') {
        if (defect === 'leaks-provider-text') {
          throw new ToolsAssistantVoiceError(`provider failed: ${scenario.providerText}`);
        }
        throw defect === 'raw-error'
          ? new Error(scenario.providerText)
          : new ToolsAssistantVoiceError('speech to text failed');
      }
      if (audio.byteLength === 0 && defect !== 'sends-empty-audio') {
        return { text: '' };
      }
      return { text: scenario.text };
    },
  };
}

export function createInMemoryTextToSpeech(
  scenario: TextToSpeechScenario,
  defect?: InMemoryTextToSpeechDefect,
): ToolsAssistantTextToSpeech {
  return {
    async *synthesize({ text }) {
      if (text === '' && defect !== 'sends-empty-text') {
        return;
      }
      if (scenario.kind === 'missing-configuration') {
        throw defect === 'raw-error'
          ? new Error('API key missing')
          : new ToolsAssistantVoiceError('text to speech is not configured');
      }
      if (scenario.kind === 'provider-failure') {
        if (defect === 'leaks-provider-text') {
          throw new ToolsAssistantVoiceError(`provider failed: ${scenario.providerText}`);
        }
        throw new ToolsAssistantVoiceError('text to speech failed');
      }
      if (defect === 'odd-chunks') {
        yield* scenario.chunks;
        return;
      }
      // Carry the odd trailing byte of a chunk over to the next one so a sample is never split.
      let carry: Uint8Array = new Uint8Array(0);
      for (const chunk of scenario.chunks) {
        const joined = new Uint8Array(carry.byteLength + chunk.byteLength);
        joined.set(carry);
        joined.set(chunk, carry.byteLength);
        const even = joined.byteLength - (joined.byteLength % 2);
        carry = joined.slice(even);
        if (even > 0) {
          yield joined.slice(0, even);
        }
      }
    },
  };
}
