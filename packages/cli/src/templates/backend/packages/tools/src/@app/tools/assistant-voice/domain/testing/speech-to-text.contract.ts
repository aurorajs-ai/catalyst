import { describe, expect, it } from 'vitest';
import { ToolsAssistantVoiceError, type ToolsAssistantSpeechToText } from '../index.js';
import {
  visibleErrorText,
  type ContractCase,
  type SpeechToTextScenario,
} from './contract.types.js';

export type SpeechToTextAdapterFactory = (
  scenario: SpeechToTextScenario,
) => ToolsAssistantSpeechToText;

/** One second of PCM16 mono 16 kHz silence: the port's input format. */
const PHRASE = new Uint8Array(16_000 * 2);
const PROVIDER_SECRET = 'sk-provider-secret provider said: quota exceeded for key sk-123';

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to reject');
}

/** The cases as data, so a meta-spec can run them against a broken adapter without registering tests. */
export function speechToTextContractCases(factory: SpeechToTextAdapterFactory): ContractCase[] {
  return [
    {
      name: 'returns the transcript of a PCM16 16 kHz phrase',
      run: async () => {
        const adapter = factory({ kind: 'transcript', text: 'how do I create an order' });

        const result = await adapter.transcribe({ audio: PHRASE, lang: 'en' });

        expect(result).toEqual({ text: 'how do I create an order' });
      },
    },
    {
      name: 'returns an empty transcript when nothing was understood',
      run: async () => {
        const adapter = factory({ kind: 'transcript', text: '' });

        expect(await adapter.transcribe({ audio: PHRASE, lang: 'en' })).toEqual({ text: '' });
      },
    },
    {
      name: 'returns an empty transcript for an empty phrase',
      run: async () => {
        // The transport would answer text if it were called: only an adapter that does not send
        // an empty phrase to the provider returns ''.
        const adapter = factory({ kind: 'transcript', text: 'hallucinated words' });

        expect(await adapter.transcribe({ audio: new Uint8Array(0), lang: 'en' })).toEqual({
          text: '',
        });
      },
    },
    {
      name: 'maps a provider failure without provider text',
      run: async () => {
        const adapter = factory({ kind: 'provider-failure', providerText: PROVIDER_SECRET });

        const error = await rejection(adapter.transcribe({ audio: PHRASE, lang: 'en' }));

        expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
        expect(visibleErrorText(error as Error)).not.toContain('sk-');
        expect(visibleErrorText(error as Error)).not.toContain('quota exceeded');
      },
    },
    {
      name: 'reports a missing configuration as a voice error',
      run: async () => {
        const adapter = factory({ kind: 'missing-configuration' });

        const error = await rejection(adapter.transcribe({ audio: PHRASE, lang: 'en' }));

        expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
      },
    },
  ];
}

export function describeSpeechToTextContract(factory: SpeechToTextAdapterFactory): void {
  describe('ToolsAssistantSpeechToText contract', () => {
    for (const contractCase of speechToTextContractCases(factory)) {
      it(contractCase.name, contractCase.run);
    }
  });
}
