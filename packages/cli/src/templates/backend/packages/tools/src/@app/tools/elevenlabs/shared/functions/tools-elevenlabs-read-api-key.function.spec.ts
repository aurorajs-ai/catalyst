import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { toolsElevenLabsReadApiKey } from './tools-elevenlabs-read-api-key.function.js';

const ENV = 'ELEVENLABS_API_KEY';

describe('toolsElevenLabsReadApiKey', () => {
  const original = process.env[ENV];

  afterEach(() => {
    if (original === undefined) delete process.env[ENV];
    else process.env[ENV] = original;
  });

  it('reads the variable at call time, not at import time', () => {
    process.env[ENV] = 'key-one';
    expect(toolsElevenLabsReadApiKey()).toBe('key-one');

    process.env[ENV] = 'key-two';
    expect(toolsElevenLabsReadApiKey()).toBe('key-two');
  });

  it.each([undefined, '', '   '])('rejects %j naming the variable', (value) => {
    if (value === undefined) delete process.env[ENV];
    else process.env[ENV] = value;

    expect(() => toolsElevenLabsReadApiKey()).toThrowError(ToolsAssistantVoiceError);
    expect(() => toolsElevenLabsReadApiKey()).toThrowError(ENV);
  });
});
