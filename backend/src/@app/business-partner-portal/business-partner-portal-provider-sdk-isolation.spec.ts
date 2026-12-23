// The bounded context imports no provider SDK: it reaches every model through the agent port of
// `tools`. The mock makes the SDK throw the instant anything imports it.
vi.mock('@anthropic-ai/sdk', () => {
  throw new Error('@anthropic-ai/sdk must not be reachable through business-partner-portal');
});
vi.mock('openai', () => {
  throw new Error('openai must not be reachable through business-partner-portal');
});

// The first import transforms the whole BC graph (Mailer and i18n included): ~2 s alone, over
// the 5 s default when the suite runs in parallel. This spec asserts graph purity, not speed.
describe('business-partner-portal stays provider-SDK-free', { timeout: 30_000 }, () => {
  // Dynamic import, not require(): only a real `import()` goes through the `@app` path alias.
  it.each([
    ['the BC root barrel', () => import('@app/business-partner-portal/index.js')],
    ['the shared barrel', () => import('@app/business-partner-portal/shared/index.js')],
    [
      'the step 2 port barrel with its empty adapter',
      () => import('@app/business-partner-portal/shared/extraction-step-two/index.js'),
    ],
    [
      'the agent adapters',
      () => import('@app/business-partner-portal/agents/infrastructure/index.js'),
    ],
  ])('does not pull the SDK when importing %s', async (_label, load) => {
    await expect(load()).resolves.toBeDefined();
  });
});
