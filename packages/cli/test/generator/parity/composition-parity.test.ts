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

const STALE_DRIZZLE_PIN: ParityException = {
  category: 'dependencies',
  entry: 'drizzle-orm@1.0.0-rc.4',
  file: 'backend/package.json',
  presentIn: 'imperative',
  reason:
    'installer pins a stale version; the scaffold ships rc.5 (single source); removed with the installer in 5.10',
};

/**
 * The installers append every bounded context to `navMain`; the manifest declares the package in
 * `projects` (D16), so the same entry sits in a different section on each side.
 */
const projectsSection = (spread: string): ParityException[] => [
  {
    category: 'navigation.navMain',
    entry: spread,
    file: 'frontend/src/app/domains/admin/navigation-data.ts',
    presentIn: 'imperative',
    reason: 'D16 parity exception: the installer appends to navMain, the manifest places it in projects',
  },
  {
    category: 'navigation.projects',
    entry: spread,
    file: 'frontend/src/app/domains/admin/navigation-data.ts',
    presentIn: 'generated',
    reason: 'D16 parity exception: the installer appends to navMain, the manifest places it in projects',
  },
];

/** A parity call over a package set; every call names its own extra exceptions. */
async function expectParity(packages: string[], extra: ParityException[] = []): Promise<void> {
  const report = await runParity({
    exceptions: [...DEVELOPER_COMPOSITION_SPREADS, ...extra],
    packages,
  });

  expect(report.isParity, formatReport(report)).to.equal(true);
}

describe('composition parity — imperative installers vs generators', function () {
  this.timeout(120_000);

  it('the empty set matches the bare scaffold, but for the developer-owned spreads', async () => {
    await expectParity([]);
  });

  it('tools: the manifest composition reproduces what the installers wire', async () => {
    await expectParity(['tools']);
  });

  // The harness has no extractor for the authentication files `identity` rewrites
  // (`auth.decorator.ts`, `authentication.module.ts`): tasks 5.1-5.2 add them, with their exceptions.
  it('{tools, identity}: reproduces what the installers wire, authentication files aside', async () => {
    await expectParity(['identity', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, queue-manager}: reproduces what the installers wire', async () => {
    await expectParity(
      ['identity', 'queue-manager', 'tools'],
      [STALE_DRIZZLE_PIN, ...EXACT_PIN_EXCEPTIONS],
    );
  });

  it('{tools, identity, dashboard}: reproduces what the installers wire', async () => {
    await expectParity(
      ['dashboard', 'identity', 'tools'],
      [STALE_DRIZZLE_PIN, ...projectsSection('...dashboardNavigation')],
    );
  });

  it('{tools, identity, reporting}: reproduces what the installers wire', async () => {
    await expectParity(['identity', 'reporting', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, production-planning}: reproduces what the installers wire', async () => {
    await expectParity(
      ['identity', 'production-planning', 'tools'],
      [STALE_DRIZZLE_PIN, ...projectsSection('...productionPlanningNavigation')],
    );
  });

  it('{tools, identity, common}: reproduces what the installers wire', async () => {
    await expectParity(['common', 'identity', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, storage-account}: reproduces what the installers wire', async () => {
    await expectParity(['identity', 'storage-account', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, automation}: reproduces what the installers wire', async () => {
    await expectParity(['automation', 'identity', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, common, fiscal}: reproduces what the installers wire', async () => {
    await expectParity(['common', 'fiscal', 'identity', 'tools'], [STALE_DRIZZLE_PIN]);
  });

  it('{tools, identity, queue-manager, sap-integration}: reproduces what the installers wire', async () => {
    await expectParity(
      ['identity', 'queue-manager', 'sap-integration', 'tools'],
      [STALE_DRIZZLE_PIN, ...EXACT_PIN_EXCEPTIONS],
    );
  });

  it('the supplier-portal set: business-partner-portal and its transitive requires', async () => {
    await expectParity(
      [
        'automation',
        'business-partner-portal',
        'common',
        'fiscal',
        'identity',
        'queue-manager',
        'sap-integration',
        'storage-account',
        'tools',
      ],
      [
        STALE_DRIZZLE_PIN,
        ...EXACT_PIN_EXCEPTIONS,
        ...projectsSection('...businessPartnerPortalNavigation'),
      ],
    );
  });

  // The authentication files (`auth.decorator.ts`) have no extractor in the harness: tasks 5.1-5.2.
  it('{authorization-code}: reproduces what the installers wire, authentication files aside', async () => {
    await expectParity(['authorization-code']);
  });
});
