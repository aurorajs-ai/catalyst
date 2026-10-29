// Regression net for HR-PORTS-001: the manual core (port, handlers, resolvers, module) must never
// reach the search engine. `@orama/orama` throws the instant it is imported, so any import chain
// from these barrels to it fails the spec.
vi.mock('@orama/orama', () => {
  throw new Error('@orama/orama must not be reachable through the manual core barrels');
});
vi.mock('@orama/stemmers/spanish', () => {
  throw new Error('@orama/stemmers must not be reachable through the manual core barrels');
});

describe('manual core stays search-engine-free', () => {
  it.each([
    './domain/index.js',
    './application/index.js',
    './resolvers/index.js',
    './infrastructure/index.js',
  ])('imports %s without loading Orama', async (barrel) => {
    await expect(import(barrel)).resolves.toBeDefined();
  });
});
