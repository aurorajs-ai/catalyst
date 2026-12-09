vi.mock('@elevenlabs/elevenlabs-js', () => {
  throw new Error('@elevenlabs/elevenlabs-js must not be reachable through the tools core barrels');
});

// Only `@config/tools-assistant/` may load the ElevenLabs SDK, because it binds the adapters. Every
// core barrel must stay SDK-free, so a project that binds other speech adapters never loads it.
describe('tools core barrels stay ElevenLabs-SDK-free', () => {
  it.each([
    '@app/tools/index.js',
    '@app/tools/assistant-voice/domain/index.js',
    '@app/tools/assistant-voice/application/index.js',
    '@app/tools/assistant-usage/domain/index.js',
  ])('does not pull the ElevenLabs SDK when importing %s', async (barrel) => {
    await expect(import(barrel)).resolves.toBeDefined();
  });
});
