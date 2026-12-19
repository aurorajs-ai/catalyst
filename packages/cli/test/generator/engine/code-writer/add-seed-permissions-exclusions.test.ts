/**
 * `addSeedPermissions` seeds a permission only when some endpoint is guarded by it: an action
 * whose operations are ALL excluded from the `api` layer is not written to `<bc>.seed.ts`.
 * `access` (frontend navigation) is always seeded. An existing module block is never rewritten.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ExcludedOperationEntry } from '../../../../src/generator/domain/excluded-operations.ts';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.ts';

const BC_ID = '4a251839-daee-50c9-923c-9ac95e8a149c';

const EMPTY_SEED = `export const boundedContexts = [
  {
    id: '${BC_ID}',
    name: 'Auditing',
    root: 'auditing',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
];
`;

const ALL_WRITES = ['create', 'createBatch', 'update', 'updateById', 'upsert', 'delete', 'deleteById'];

function makeWriter(
  excludedOperations: ExcludedOperationEntry[],
  additionalApis?: Array<{ resolverType: 'mutation' | 'query' }>,
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'AuditingDataChange',
    ...(additionalApis === undefined ? {} : { additionalApis }),
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'auditing',
    detailMode: 'view',
    excludedOperations,
    hasI18n: false,
    i18nStrategy: 'embedded',
    moduleName: 'data-change',
    moduleNames: 'data-changes',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: 'src',
  } as never);
}

describe('CodeWriter.addSeedPermissions — only the permissions an endpoint is guarded by', () => {
  let tempDir: string;
  let originalCwd: string;
  let seedPath: string;

  const seeded = (): string[] =>
    [...fs.readFileSync(seedPath, 'utf8').matchAll(/name: 'auditing\.dataChange\.(\w+)'/g)].map(
      (match) => match[1],
    );

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'seed-exclusions-'));
    const bcDir = path.join(tempDir, 'src', '@app', 'auditing');
    fs.mkdirSync(bcDir, { recursive: true });
    seedPath = path.join(bcDir, 'auditing.seed.ts');
    fs.writeFileSync(path.join(tempDir, 'tsconfig.json'), '{"compilerOptions":{}}');
    fs.writeFileSync(seedPath, EMPTY_SEED);
    originalCwd = process.cwd();
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('seeds the six actions of a module with no exclusions', async () => {
    await makeWriter([]).addSeedPermissions();

    expect(seeded()).to.deep.equal(['access', 'get', 'create', 'update', 'upsert', 'delete']);
  });

  it('seeds only access and get for a module that excludes every write', async () => {
    await makeWriter(ALL_WRITES).addSeedPermissions();

    expect(seeded()).to.deep.equal(['access', 'get']);
  });

  it('leaves out delete alone when only the delete family is excluded', async () => {
    await makeWriter(['delete', 'deleteById']).addSeedPermissions();

    expect(seeded()).to.deep.equal(['access', 'get', 'create', 'update', 'upsert']);
  });

  it('keeps update when an additional mutation is guarded with it', async () => {
    await makeWriter(ALL_WRITES, [{ resolverType: 'mutation' }]).addSeedPermissions();

    expect(seeded()).to.deep.equal(['access', 'get', 'update']);
  });

  it('never rewrites an existing block', async () => {
    await makeWriter([]).addSeedPermissions();
    const first = fs.readFileSync(seedPath, 'utf8');

    await makeWriter(ALL_WRITES).addSeedPermissions();

    expect(fs.readFileSync(seedPath, 'utf8')).to.equal(first);
  });
});
