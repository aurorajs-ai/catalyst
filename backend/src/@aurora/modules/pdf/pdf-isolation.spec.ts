// Barrel-isolation invariant (design D2, `catalyst-provider-composition`): the PDF port's PUBLIC
// barrel must NEVER pull `pdfmake` into the module graph. Only the intra-module `pdfmake/`
// sub-barrel — and `@config/pdf`, the intentional composition seam — may reach the library. This
// test fails LOUDLY if a future edit re-exports the adapter from the port's own barrel, by making
// the library throw the instant anything requires it.
vi.mock('pdfmake', () => {
  throw new Error("pdfmake must not be reachable through the PDF port's public barrel");
});

describe('@aurora/modules/pdf stays pdfmake-free', () => {
  // Dynamic import, not require(): Vitest's require shim only resolves the Node CJS
  // extensions (.js/.json/.node) and does not know the `@aurora` path alias — that is a
  // vite-tsconfig-paths/esbuild concern that only a real `import()` goes through.
  it('does not pull pdfmake when importing the port barrel', async () => {
    await expect(import('@aurora/modules/pdf/index.js')).resolves.toBeDefined();
  });
});
