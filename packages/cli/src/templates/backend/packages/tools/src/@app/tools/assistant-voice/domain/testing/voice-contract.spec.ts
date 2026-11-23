import { describe, expect, it } from 'vitest';
import {
  createInMemorySpeechToText,
  createInMemoryTextToSpeech,
  describeSpeechToTextContract,
  describeTextToSpeechContract,
  speechToTextContractCases,
  textToSpeechContractCases,
  type InMemorySpeechToTextDefect,
  type InMemoryTextToSpeechDefect,
} from './index.js';

async function failingCaseNames(
  cases: { name: string; run: () => Promise<void> }[],
): Promise<string[]> {
  const failed: string[] = [];
  for (const contractCase of cases) {
    try {
      await contractCase.run();
    } catch {
      failed.push(contractCase.name);
    }
  }
  return failed;
}

describe('in-memory fake adapters', () => {
  describeSpeechToTextContract((scenario) => createInMemorySpeechToText(scenario));
  describeTextToSpeechContract((scenario) => createInMemoryTextToSpeech(scenario));
});

// A battery that cannot fail proves nothing: each defect below is a real way an adapter breaks the
// port, and the battery must name the case that catches it.
describe('the contract batteries catch a broken adapter', () => {
  it.each<[InMemorySpeechToTextDefect, string]>([
    ['leaks-provider-text', 'maps a provider failure without provider text'],
    ['raw-error', 'maps a provider failure without provider text'],
    ['raw-error', 'reports a missing configuration as a voice error'],
    ['sends-empty-audio', 'returns an empty transcript for an empty phrase'],
  ])('speech to text with %s fails «%s»', async (defect, caseName) => {
    const cases = speechToTextContractCases((scenario) =>
      createInMemorySpeechToText(scenario, defect),
    );

    expect(await failingCaseNames(cases)).toContain(caseName);
  });

  it.each<[InMemoryTextToSpeechDefect, string]>([
    ['odd-chunks', 'yields only even-length chunks that keep every sample'],
    ['leaks-provider-text', 'maps a provider failure without provider text'],
    ['raw-error', 'reports a missing configuration as a voice error'],
    ['sends-empty-text', 'yields no audio for an empty text'],
  ])('text to speech with %s fails «%s»', async (defect, caseName) => {
    const cases = textToSpeechContractCases((scenario) =>
      createInMemoryTextToSpeech(scenario, defect),
    );

    expect(await failingCaseNames(cases)).toContain(caseName);
  });

  it('passes every case for a compliant adapter', async () => {
    expect(
      await failingCaseNames(
        speechToTextContractCases((scenario) => createInMemorySpeechToText(scenario)),
      ),
    ).toEqual([]);
    expect(
      await failingCaseNames(
        textToSpeechContractCases((scenario) => createInMemoryTextToSpeech(scenario)),
      ),
    ).toEqual([]);
  });
});
