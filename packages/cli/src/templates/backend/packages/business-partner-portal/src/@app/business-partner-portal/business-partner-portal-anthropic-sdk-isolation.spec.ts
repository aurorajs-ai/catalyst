// The `business-partner-portal` core barrels must NEVER pull the Anthropic SDK into the module
// graph: only `anthropic/` and the `@config` composition point (which wires it, so it is
// deliberately not imported here) may reach it. The mock makes the SDK throw the instant anything
// imports it.
vi.mock('@anthropic-ai/sdk', () => {
  throw new Error(
    '@anthropic-ai/sdk must not be reachable through the business-partner-portal BC core barrels',
  );
});

// The first import transforms the whole BC graph (Mailer and i18n included): ~2 s alone, over
// the 5 s default when the suite runs in parallel. This spec asserts graph purity, not speed.
describe(
  'business-partner-portal core barrels stay Anthropic-SDK-free',
  { timeout: 30_000 },
  () => {
    // Dynamic import, not require(): only a real `import()` goes through the `@app` path alias.
    it('does not pull the SDK when importing the BC root barrel', async () => {
      await expect(import('@app/business-partner-portal/index.js')).resolves.toBeDefined();
    });

    it('does not pull the SDK when importing the shared barrel', async () => {
      await expect(import('@app/business-partner-portal/shared/index.js')).resolves.toBeDefined();
    });

    it('does not pull the SDK when importing the step 2 port barrel with its empty adapter', async () => {
      await expect(
        import('@app/business-partner-portal/shared/extraction-step-two/index.js'),
      ).resolves.toBeDefined();
    });
  },
);
