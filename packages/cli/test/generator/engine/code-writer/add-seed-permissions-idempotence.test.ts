/**
 * TDD guard — `addSeedPermissions` must never append a duplicate permissions
 * block for a module that already has one, WHATEVER shape the existing block
 * has.
 *
 * The bug (measured 2026-08-24 and again on the 2026-08-25 verification
 * regen): the idempotence guard checked for the module's `.access` permission
 * name specifically. A hand-maintained block that deliberately carries only
 * `create/get/update/delete` — the real shape of
 * `productionPlanning.accountProductionOrderPosition`, where nobody uses
 * `.access`/`.upsert` — slips past that guard, and the writer appends a full
 * second block. Four names end up duplicated with different ids, and the
 * backend dies at boot: every permission is inserted in ONE statement with
 * `ON CONFLICT` on `name`, and Postgres rejects two rows sharing a name in
 * the same statement (error 21000,
 * `ON CONFLICT DO UPDATE command cannot affect row a second time`).
 *
 * The correct natural key for "this module already seeded" is ANY permission
 * name of the module (`'<bc>.<module>.` — leading quote anchors the string
 * literal, trailing dot avoids prefix collisions with camelCase siblings like
 * `productionOrder` vs `productionOrderHeader`), not one specific action.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

const BC_ID = '4a251839-daee-50c9-923c-9ac95e8a149c';

/** The incident shape: 4 hand-kept actions, deliberately NO `.access`/`.upsert`. */
const SEED_WITH_PARTIAL_BLOCK = `export const boundedContexts = [
  {
    id: '${BC_ID}',
    name: 'ProductionPlanning',
    root: 'production-planning',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  /* #region productionPlanning.accountProductionOrderPosition */
  {
    id: '5f1b6361-9331-469c-9e8f-0f36dfaa6902',
    name: 'productionPlanning.accountProductionOrderPosition.create',
    boundedContextId: '${BC_ID}',
    roleIds: [],
  },
  {
    id: '9f16f723-954a-4cbb-8ba1-00c6930b98e1',
    name: 'productionPlanning.accountProductionOrderPosition.get',
    boundedContextId: '${BC_ID}',
    roleIds: [],
  },
  {
    id: '060dc0e9-b2ba-43cb-917e-513ae6cabec1',
    name: 'productionPlanning.accountProductionOrderPosition.update',
    boundedContextId: '${BC_ID}',
    roleIds: [],
  },
  {
    id: '0d0305d6-539e-4a27-9c98-e593526d5dc4',
    name: 'productionPlanning.accountProductionOrderPosition.delete',
    boundedContextId: '${BC_ID}',
    roleIds: [],
  },
  /* #endregion productionPlanning.accountProductionOrderPosition */
];
`;

const SEED_WITHOUT_MODULE_BLOCK = `export const boundedContexts = [
  {
    id: '${BC_ID}',
    name: 'ProductionPlanning',
    root: 'production-planning',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
];
`;

function makeWriter(): CodeWriter {
  return new CodeWriter({
    aggregateName: 'ProductionPlanningAccountProductionOrderPosition',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'production-planning',
    detailMode: 'view',
    excludedOperations: [],
    hasI18n: false,
    i18nStrategy: 'embedded',
    moduleName: 'account-production-order-position',
    moduleNames: 'accounts-production-order-positions',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: 'src',
  });
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe('CodeWriter.addSeedPermissions — idempotence by module natural key', () => {
  let tempDir: string;
  let originalCwd: string;
  let seedPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'seed-idempotence-'));
    const bcDir = path.join(tempDir, 'src', '@app', 'production-planning');
    fs.mkdirSync(bcDir, { recursive: true });
    seedPath = path.join(bcDir, 'production-planning.seed.ts');
    // The CodeWriter's ts-morph Project resolves `tsconfig.json` from cwd.
    fs.writeFileSync(path.join(tempDir, 'tsconfig.json'), '{"compilerOptions":{}}');
    originalCwd = process.cwd();
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('does NOT append a second block when the module already has permissions WITHOUT .access (the incident shape)', async () => {
    fs.writeFileSync(seedPath, SEED_WITH_PARTIAL_BLOCK);

    await makeWriter().addSeedPermissions();

    const after = fs.readFileSync(seedPath, 'utf8');
    for (const action of ['create', 'get', 'update', 'delete']) {
      expect(
        countOccurrences(after, `name: 'productionPlanning.accountProductionOrderPosition.${action}'`),
        `permission .${action} must appear exactly once`,
      ).to.equal(1);
    }

    expect(after, 'must not introduce .access into a hand-kept block').to.not.include('.access');
    expect(after, 'the hand-kept block must stay byte-identical').to.equal(SEED_WITH_PARTIAL_BLOCK);
  });

  it('appends the full block once on a seed without the module, and a second run is a no-op', async () => {
    fs.writeFileSync(seedPath, SEED_WITHOUT_MODULE_BLOCK);

    await makeWriter().addSeedPermissions();
    const firstRun = fs.readFileSync(seedPath, 'utf8');
    expect(
      countOccurrences(firstRun, "name: 'productionPlanning.accountProductionOrderPosition."),
      'first run must seed the six actions',
    ).to.equal(6);

    await makeWriter().addSeedPermissions();
    const secondRun = fs.readFileSync(seedPath, 'utf8');
    expect(secondRun, 'second run must change nothing').to.equal(firstRun);
  });

  it('does not confuse a camelCase sibling module with a prefix of its name', async () => {
    // `productionOrder` is a strict prefix of `productionOrderHeader` — seeding
    // the shorter module must not be skipped because the longer one exists.
    const seedWithSibling = SEED_WITHOUT_MODULE_BLOCK.replace(
      'export const permissions = [\n',
      `export const permissions = [
  {
    id: '11111111-0000-4000-8000-000000000001',
    name: 'productionPlanning.accountProductionOrderPositionExtended.get',
    boundedContextId: '${BC_ID}',
    roleIds: [],
  },
`,
    );
    fs.writeFileSync(seedPath, seedWithSibling);

    await makeWriter().addSeedPermissions();

    const after = fs.readFileSync(seedPath, 'utf8');
    expect(
      countOccurrences(after, "name: 'productionPlanning.accountProductionOrderPosition."),
      'the shorter module must still get its six actions',
    ).to.equal(6);
  });
});
