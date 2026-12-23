import { toolsAnswerOrder, toolsEmitFrozenRequest } from './tools-agent-provider-parity.fixture.js';

const original = process.env['ANTHROPIC_API_KEY'];

describe('agent provider parity: assistant', () => {
  beforeAll(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it.each(['text-full', 'text-minimal', 'voice-full', 'voice-minimal'])(
    'emits the frozen request of %s',
    async (name) => {
      const { frozen, sent } = await toolsEmitFrozenRequest(
        new URL(`./assistant/${name}.request.json`, import.meta.url),
      );

      expect(sent).toEqual(frozen);
      expect(toolsAnswerOrder(sent)).toEqual(toolsAnswerOrder(frozen));
    },
  );
});
