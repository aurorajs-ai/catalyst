import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { toolsSherpaReadModelDir } from './tools-sherpa-read-model-dir.function.js';

const VARIABLE = 'TOOLS_ASSISTANT_LOCAL_TEST_MODEL_DIR';

describe('toolsSherpaReadModelDir', () => {
  afterEach(() => {
    delete process.env[VARIABLE];
  });

  it('returns the configured directory', () => {
    process.env[VARIABLE] = '/models/x';

    expect(toolsSherpaReadModelDir(VARIABLE)).toBe('/models/x');
  });

  it.each([[undefined], ['   ']])('names the variable when its value is %j', (value) => {
    if (value === undefined) delete process.env[VARIABLE];
    else process.env[VARIABLE] = value;

    expect(() => toolsSherpaReadModelDir(VARIABLE)).toThrow(ToolsAssistantVoiceError);
    expect(() => toolsSherpaReadModelDir(VARIABLE)).toThrow(VARIABLE);
  });
});
