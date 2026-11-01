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
});
