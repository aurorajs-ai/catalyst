// Reference-app only: `iag7` exists in this repository, not in the product the CLI ships, so the
// packager leaves this file out.
import './business-partner-portal.providers.js';

// The installation-only `iag7` BC must stay out of the product graph: if anything the composition
// point imports reaches it, its factory runs and flips the flag. Mocking `@app/iag7/btp` alone also
// catches the `@bridges/iag7` adapter and bindings, which both import it; mocking the bridge barrel
// here is an import outside a composition root (HR-BARRELS-002-B).
const iag7 = vi.hoisted(() => ({ loaded: false }));
vi.mock('@app/iag7/btp/index.js', () => {
  iag7.loaded = true;
  return {};
});

describe('businessPartnerPortalProviderBindings isolation', () => {
  it('does not load any iag7 module by importing the composition point', () => {
    expect(iag7.loaded).toBe(false);
  });
});
