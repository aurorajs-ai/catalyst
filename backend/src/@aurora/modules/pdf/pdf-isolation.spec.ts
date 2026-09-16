// Barrel-isolation invariant (design D2, `catalyst-provider-composition`): the PDF port's PUBLIC
// barrel must NEVER pull `pdfmake` into the module graph. Only the intra-module `pdfmake/`
// sub-barrel — and `@config/pdf`, the intentional composition seam — may reach the library. This
// test fails LOUDLY if a future edit re-exports the adapter from the port's own barrel, by making
// the library throw the instant anything requires it.
jest.mock('pdfmake', () => {
  throw new Error("pdfmake must not be reachable through the PDF port's public barrel");
});

describe('@aurora/modules/pdf stays pdfmake-free', () => {
  it('does not pull pdfmake when importing the port barrel', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@aurora/modules/pdf')).not.toThrow();
  });
});
