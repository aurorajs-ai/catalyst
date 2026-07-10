// Extraction invariant (design.md, risk "A barrel accidentally re-exports the
// Azure submodule"): the `storage-account` BC core public barrels must NEVER
// pull `@azure/storage-blob` into the module graph. Only the intra-BC
// `azure/` submodule (and the `@config` composition point that imports it)
// may reach the SDK. The `@config/index.ts` barrel is intentionally
// SDK-reaching and is NOT guarded here. This test fails LOUDLY if a future barrel edit
// re-introduces an Azure re-export in `file-manager`, `shared-access-signature`,
// or `shared` — by making the SDK module throw the instant anything requires it.
jest.mock('@azure/storage-blob', () => {
  throw new Error(
    '@azure/storage-blob must not be reachable through the storage-account BC core barrels',
  );
});

describe('storage-account core barrels stay Azure-SDK-free', () => {
  it('does not pull @azure/storage-blob when importing the file-manager barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@app/storage-account/file-manager')).not.toThrow();
  });

  it('does not pull @azure/storage-blob when importing the shared-access-signature barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@app/storage-account/shared-access-signature')).not.toThrow();
  });

  it('does not pull @azure/storage-blob when importing the shared barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@app/storage-account/shared')).not.toThrow();
  });
});
