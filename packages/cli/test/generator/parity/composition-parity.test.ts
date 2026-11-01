/**
 * Parity between today's imperative installers and the composition generators, per package set.
 * Tasks 3.2-3.8 add one call per set as each manifest gains its composition.
 */

import { expect } from 'chai';

import {
  DEVELOPER_COMPOSITION_SPREADS,
  formatReport,
  type ParityException,
  runParity,
} from './parity-harness.js';

const EXACT_PIN_REASON =
  "exact pin required by the manifest spec; the installer's range goes away with the installer in 5.10";

/** The installer asks for a range, the manifest pins the exact version: one pair per package. */
const EXACT_PIN_EXCEPTIONS: ParityException[] = [
  ['@bull-board/api@~9.9.0', 'imperative'],
  ['@bull-board/api@9.9.0', 'generated'],
  ['bullmq@^6.5.1', 'imperative'],
  ['bullmq@6.5.1', 'generated'],
].map(([entry, presentIn]) => ({
  category: 'dependencies',
  entry,
  file: 'backend/package.json',
  presentIn: presentIn as 'generated' | 'imperative',
  reason: EXACT_PIN_REASON,
}));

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

  it('{tools, identity, queue-manager}: reproduces what the installers wire, authentication files aside', async () => {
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
        ...EXACT_PIN_EXCEPTIONS,
      ],
      packages: ['identity', 'queue-manager', 'tools'],
    });

    expect(report.isParity, formatReport(report)).to.equal(true);
  });
});
