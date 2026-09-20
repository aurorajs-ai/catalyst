// Extraction invariant (design.md, risk "A barrel accidentally re-exports the
// Azure submodule"): the `storage-account` BC core public barrels must NEVER
// pull `@azure/storage-blob` into the module graph. Only the intra-BC
// `azure/` submodule may reach the SDK — including the `@config` composition
// point (D2): it now hand-wires the Local classes only, so `@config` MUST be
// as SDK-free as the core barrels. This test fails LOUDLY if a future barrel
// or composition-point edit re-introduces an Azure import — by making the SDK
// module throw the instant anything requires it.
vi.mock('@azure/storage-blob', () => {
  throw new Error(
    '@azure/storage-blob must not be reachable through the storage-account BC core barrels',
  );
});

describe('storage-account core barrels stay Azure-SDK-free', () => {
  // Dynamic import, not require(): Vitest's require shim only resolves the Node CJS
  // extensions (.js/.json/.node) and does not know the `@app`/`@config` path aliases —
  // both are vite-tsconfig-paths/esbuild concerns that only a real `import()` goes through.
  it('does not pull @azure/storage-blob when importing the file-manager barrel', async () => {
    await expect(import('@app/storage-account/file-manager/index.js')).resolves.toBeDefined();
  });

  it('does not pull @azure/storage-blob when importing the shared-access-signature barrel', async () => {
    await expect(
      import('@app/storage-account/shared-access-signature/index.js'),
    ).resolves.toBeDefined();
  });

  it('does not pull @azure/storage-blob when importing the shared barrel', async () => {
    await expect(import('@app/storage-account/shared/index.js')).resolves.toBeDefined();
  });

  it('does not pull @azure/storage-blob when importing the @config composition point', async () => {
    await expect(import('@config/storage-account/index.js')).resolves.toBeDefined();
  });
});
