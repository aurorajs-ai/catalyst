vi.mock('sherpa-onnx-node', () => {
  throw new Error('sherpa-onnx-node must not be reachable through the tools core barrels');
});

vi.mock('openai', () => {
  throw new Error('openai must not be reachable through the tools core barrels');
});

// Only `@config/tools-assistant/` may load the local adapters, because it binds them. Every core
// barrel must stay free of the native binding and the SDK, so a project that binds other adapters
// never loads them.
describe('tools core barrels stay local-adapter-free', () => {
  it.each([
    '@app/tools/index.js',
    '@app/tools/assistant-voice/domain/index.js',
    '@app/tools/assistant-voice/application/index.js',
    '@app/tools/assistant-usage/domain/index.js',
  ])('does not pull sherpa-onnx-node or openai when importing %s', async (barrel) => {
    await expect(import(barrel)).resolves.toBeDefined();
  });

  it('the mocks are live: the provider barrel does fail to load', async () => {
    await expect(import('@app/tools/sherpa/index.js')).rejects.toThrow();
  });
});
