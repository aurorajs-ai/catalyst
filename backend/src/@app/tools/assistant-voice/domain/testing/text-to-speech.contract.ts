import { describe, expect, it } from 'vitest';
import { ToolsAssistantVoiceError, type ToolsAssistantTextToSpeech } from '../index.js';
import {
  visibleErrorText,
  type ContractCase,
  type TextToSpeechScenario,
} from './contract.types.js';

export type TextToSpeechAdapterFactory = (
  scenario: TextToSpeechScenario,
) => ToolsAssistantTextToSpeech;

const PROVIDER_SECRET = 'sk-provider-secret provider said: quota exceeded for key sk-123';

async function collect(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array[]> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return chunks;
}

async function rejection(stream: AsyncIterable<Uint8Array>): Promise<unknown> {
  try {
    await collect(stream);
  } catch (error) {
    return error;
  }
  throw new Error('expected the stream to fail');
}

/** The cases as data, so a meta-spec can run them against a broken adapter without registering tests. */
export function textToSpeechContractCases(factory: TextToSpeechAdapterFactory): ContractCase[] {
  return [
    {
      name: 'yields only even-length chunks that keep every sample',
      run: async () => {
        // A transport splits the byte stream anywhere, so a 16-bit sample can straddle two chunks.
        const bytes = Uint8Array.from({ length: 10 }, (_, index) => index);
        const transportChunks = [bytes.slice(0, 3), bytes.slice(3, 8), bytes.slice(8)];
        const adapter = factory({ kind: 'chunks', chunks: transportChunks });

        const chunks = await collect(adapter.synthesize({ text: 'hello', lang: 'en' }));

        expect(chunks.length).toBeGreaterThan(0);
        for (const chunk of chunks) {
          expect(chunk.byteLength % 2).toBe(0);
        }
        expect(Array.from(Buffer.concat(chunks))).toEqual(Array.from(bytes));
      },
    },
    {
      name: 'yields no audio for an empty text',
      run: async () => {
        // The transport would answer audio if it were called: only an adapter that does not send
        // an empty text to the provider yields nothing.
        const adapter = factory({ kind: 'chunks', chunks: [Uint8Array.from([1, 2, 3, 4])] });

        expect(await collect(adapter.synthesize({ text: '', lang: 'en' }))).toEqual([]);
      },
    },
    {
      name: 'maps a provider failure without provider text',
      run: async () => {
        const adapter = factory({ kind: 'provider-failure', providerText: PROVIDER_SECRET });

        const error = await rejection(adapter.synthesize({ text: 'hello', lang: 'en' }));

        expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
        expect(visibleErrorText(error as Error)).not.toContain('sk-');
        expect(visibleErrorText(error as Error)).not.toContain('quota exceeded');
      },
    },
    {
      name: 'reports a missing configuration as a voice error',
      run: async () => {
        const adapter = factory({ kind: 'missing-configuration' });

        const error = await rejection(adapter.synthesize({ text: 'hello', lang: 'en' }));

        expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
      },
    },
  ];
}

export function describeTextToSpeechContract(factory: TextToSpeechAdapterFactory): void {
  describe('ToolsAssistantTextToSpeech contract', () => {
    for (const contractCase of textToSpeechContractCases(factory)) {
      it(contractCase.name, contractCase.run);
    }
  });
}
