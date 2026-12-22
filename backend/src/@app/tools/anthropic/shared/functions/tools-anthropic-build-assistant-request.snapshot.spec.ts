import { readFileSync } from 'node:fs';

import { toolsAnthropicBuildAssistantRequest } from './tools-anthropic-build-assistant-request.function.js';

// The fixtures outlive this code: the agents that replace it compare against the same files.
const FIXTURES = new URL('../../../agents/testing/assistant/', import.meta.url);
const CASES = ['text-minimal', 'text-full', 'voice-minimal', 'voice-full'];

const read = (file: string) => JSON.parse(readFileSync(new URL(file, FIXTURES), 'utf8'));

const toRequest = ({ model, input }) => toolsAnthropicBuildAssistantRequest(input, model);

describe('toolsAnthropicBuildAssistantRequest (snapshots)', () => {
  it.each(CASES)('builds the frozen request of %s, key order included', (name) => {
    const built = toRequest(read(`${name}.input.json`));

    // Serialized text, because toEqual ignores the key order the model answers in.
    expect(JSON.stringify(built, null, 2)).toBe(
      JSON.stringify(read(`${name}.request.json`), null, 2),
    );
  });
});
