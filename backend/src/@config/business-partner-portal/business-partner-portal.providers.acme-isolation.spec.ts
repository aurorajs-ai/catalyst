// Reference-app only: `acme` exists in this repository, not in the product the CLI ships, so the
// packager leaves this file out.
import './business-partner-portal.providers.js';

// The installation-only `acme` BC must stay out of the product graph: if anything the composition
// point imports reaches it, its factory runs and flips the flag. Mocking `@app/acme/btp` alone also
// catches the `@bridges/acme` adapter and bindings, which both import it; mocking the bridge barrel
// here is an import outside a composition root (HR-BARRELS-002-B).
const acme = vi.hoisted(() => ({ loaded: false }));
vi.mock('@app/acme/btp/index.js', () => {
  acme.loaded = true;
  return {};
});

describe('businessPartnerPortalProviderBindings isolation', () => {
  it('does not load any acme module by importing the composition point', () => {
    expect(acme.loaded).toBe(false);
  });
});
