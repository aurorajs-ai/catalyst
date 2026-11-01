/**
 * Parity between today's imperative installers and the composition generators, per package set.
 * Tasks 3.2-3.8 add one call per set as each manifest gains its composition.
 */

import { expect } from 'chai';

import { DEVELOPER_COMPOSITION_SPREADS, formatReport, runParity } from './parity-harness.js';

describe('composition parity — imperative installers vs generators', function () {
  this.timeout(120_000);

  it('the empty set matches the bare scaffold, but for the developer-owned spreads', async () => {
    const report = await runParity({ exceptions: DEVELOPER_COMPOSITION_SPREADS, packages: [] });

    expect(report.isParity, formatReport(report)).to.equal(true);
  });

  it('tools: the manifest composition reproduces what the installers wire', async () => {
    const report = await runParity({ exceptions: DEVELOPER_COMPOSITION_SPREADS, packages: ['tools'] });

    expect(report.isParity, formatReport(report)).to.equal(true);
  });

  // The harness has no extractor for the authentication files `identity` rewrites
  // (`auth.decorator.ts`, `authentication.module.ts`): tasks 5.1-5.2 add them, with their exceptions.
  it('{tools, identity}: reproduces what the installers wire, authentication files aside', async () => {
    const report = await runParity({
      exceptions: [
        ...DEVELOPER_COMPOSITION_SPREADS,
        {
          category: 'dependencies',
          entry: 'drizzle-orm@1.0.0-rc.4',
          file: 'backend/package.json',
          presentIn: 'imperative',
          reason:
            'installer pins a stale version; the scaffold ships rc.5 (single source); removed with the installer in 5.10',
        },
      ],
      packages: ['identity', 'tools'],
    });

    expect(report.isParity, formatReport(report)).to.equal(true);
  });
});
