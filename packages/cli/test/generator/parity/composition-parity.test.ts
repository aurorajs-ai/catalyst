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

  // `tools` has no composition in its manifest yet (task 3.2), so the generators register nothing
  // for it while the installer wires it. This test pins that the harness SEES that gap: it is the
  // proof that a parity call can fail. Task 3.2 replaces it with a parity call.
  it('detects the tools wiring the generators do not produce yet', async () => {
    const report = await runParity({ exceptions: DEVELOPER_COMPOSITION_SPREADS, packages: ['tools'] });

    expect(report.isParity).to.equal(false);

    const missingFromGenerated = report.unexpected
      .filter((difference) => difference.presentIn === 'imperative')
      .map((difference) => `${difference.file} [${difference.category}] ${difference.entry}`);

    expect(missingFromGenerated).to.include(
      'backend/src/@bridges/bridges.module.ts [imports] ToolsModule',
    );
    expect(report.stale, 'the developer-spread exceptions still apply').to.deep.equal([]);
  });
});
