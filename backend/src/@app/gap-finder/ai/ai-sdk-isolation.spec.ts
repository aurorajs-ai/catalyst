/**
 * Regression net for design D2's SDK-isolation invariant: importing the `ai/` core barrels must
 * NEVER pull `@anthropic-ai/sdk` or `openai` into the module graph, even though both SDKs ARE
 * imported by the module (`gap-finder.module.ts` wires both transports, like FMP/FRED). Calques
 * `storage-account-azure-sdk-isolation.spec.ts` (`catalyst-provider-composition` skill).
 *
 * This test was verified to actually FAIL: temporarily adding `export * from
 * './infrastructure/adapters/anthropic'` to `ai/domain/index.ts` made this suite throw as
 * expected, then the offending line was reverted — see task 7.1 for the audit trail.
 */
jest.mock('@anthropic-ai/sdk', () => {
  throw new Error(
    '@anthropic-ai/sdk must not be reachable through the gap-finder ai/ core barrels',
  );
});
jest.mock('openai', () => {
  throw new Error('openai must not be reachable through the gap-finder ai/ core barrels');
});

describe('gap-finder ai/ SDK isolation', () => {
  it('does not pull @anthropic-ai/sdk or openai when importing the ai/ core barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@app/gap-finder/ai')).not.toThrow();
  });

  it('does not pull @anthropic-ai/sdk or openai when importing the ai/domain barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@app/gap-finder/ai/domain')).not.toThrow();
  });
});
