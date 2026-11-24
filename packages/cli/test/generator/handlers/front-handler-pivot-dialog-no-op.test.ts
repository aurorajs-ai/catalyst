/**
 * complete-m2m-dialog-mode-emission — group 5 (D5): pivot frontend files are
 * not emitted in dialog mode.
 *
 * The pivot's frontend data-access files (list-config / detail-config /
 * graphql) exist only to feed the `grid-select-multiple-elements` (GSME)
 * manager widget, which renders exclusively in `view` mode (declaring it on a
 * dialog-mode aggregate is now a generation error, group 1). In `dialog` mode
 * the m2m relation is edited via a select-family widget bound to the TARGET
 * aggregate's own data-access, so the pivot frontend files would be dead
 * code. `generateModulePivotFiles` must no-op entirely for a dialog-mode
 * owning aggregate, and keep emitting them (unchanged) for `view` mode.
 *
 * Exercises the REAL, exported `generateModulePivotFiles` against a real
 * temp-dir sandbox and asserts file PRESENCE/ABSENCE on disk (same pattern as
 * `test/generator/handlers/i18n-table-file-emission.test.ts`: `baseDir: ''`
 * + `process.chdir(tempDir)`). The pivot's KEPT `graphql.ts` template
 * resolves each of the pivot's own many-to-one FKs via
 * `it.mappers.getPropertiesFromPropertyRelationship(modulePath)`, which loads
 * the target schema from `process.cwd()/blueprint/**` — so the sandbox seeds
 * minimal `blueprint/iam/{permission,role}.module.yaml` fixtures alongside it.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateModulePivotFiles } from '../../../src/generator/handlers/front.handler.js';

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamRole',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      {
        name: 'permissions',
        nullable: true,
        relationship: {
          aggregateName: 'IamPermission',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/permission',
          pivot: {
            aggregateName: 'IamPermissionRole',
            aggregateProperties: [
              {
                name: 'permissionId',
                nullable: false,
                primaryKey: true,
                relationship: {
                  aggregateName: 'IamPermission',
                  avoidConstraint: true,
                  field: 'permission',
                  modulePath: 'iam/permission',
                  type: 'many-to-one',
                },
                type: 'id',
              },
              {
                name: 'roleId',
                nullable: false,
                primaryKey: true,
                relationship: {
                  aggregateName: 'IamRole',
                  avoidConstraint: true,
                  field: 'role',
                  modulePath: 'iam/role',
                  type: 'many-to-one',
                },
                type: 'id',
              },
            ],
            boundedContextName: 'iam',
            hasAuditing: false,
            hasOAuth: false,
            hasTenant: false,
            moduleName: 'permission-role',
            moduleNames: 'permissions-roles',
          },
          singularName: 'permission',
          type: 'many-to-many',
        },
        type: 'relationship',
        widget: { property: {} as never, type: 'grid-select-multiple-elements' },
      },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    front: { displayField: 'name' },
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'role',
    moduleNames: 'roles',
    ...overrides,
  };
}

function makeCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema,
    scope: 'front',
  };
}

function makeResult(): GenerationResult {
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

/** One of the kept pivot data-access files (list-config.ts), relative to cwd. */
function pivotListConfigPath(): string {
  return path.join(
    'src',
    'app',
    'domains',
    'admin',
    'apps',
    'iam',
    'permission-role',
    'data-access',
    'permission-role.list-config.ts',
  );
}

function seedBlueprintFixtures(tempDir: string): void {
  const iamDir = path.join(tempDir, 'blueprint', 'iam');
  fs.mkdirSync(iamDir, { recursive: true });
  fs.writeFileSync(
    path.join(iamDir, 'permission.module.yaml'),
    [
      'boundedContextName: iam',
      'moduleName: permission',
      'moduleNames: permissions',
      'aggregateName: IamPermission',
      'hasOAuth: false',
      'hasTenant: false',
      'hasAuditing: false',
      'front:',
      '  displayField: name',
      'aggregateProperties:',
      '  - name: id',
      '    type: id',
      '    primaryKey: true',
      '    nullable: false',
      '  - name: name',
      '    type: varchar',
      '    nullable: false',
      '    length: 120',
      '',
    ].join('\n'),
    'utf8',
  );
  fs.writeFileSync(
    path.join(iamDir, 'role.module.yaml'),
    [
      'boundedContextName: iam',
      'moduleName: role',
      'moduleNames: roles',
      'aggregateName: IamRole',
      'hasOAuth: false',
      'hasTenant: false',
      'hasAuditing: false',
      'front:',
      '  displayField: name',
      'aggregateProperties:',
      '  - name: id',
      '    type: id',
      '    primaryKey: true',
      '    nullable: false',
      '  - name: name',
      '    type: varchar',
      '    nullable: false',
      '    length: 120',
      '',
    ].join('\n'),
    'utf8',
  );
}

describe('generateModulePivotFiles — pivot frontend emission gated by detailMode (D5)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-pivot-dialog-'));
    seedBlueprintFixtures(tempDir);
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('dialog mode: emits NO frontend files for the pivot module', async () => {
    const schema = makeSchema({ front: { detailMode: 'dialog', displayField: 'name' } });
    await generateModulePivotFiles(makeCtx(schema), makeResult());

    const pivotDir = path.join('src', 'app', 'domains', 'admin', 'apps', 'iam', 'permission-role');
    expect(fs.existsSync(pivotDir)).to.equal(false);
  });

  it('view mode (explicit): STILL emits the pivot data-access files (no-regression)', async () => {
    const schema = makeSchema({ front: { detailMode: 'view', displayField: 'name' } });
    await generateModulePivotFiles(makeCtx(schema), makeResult());

    expect(fs.existsSync(pivotListConfigPath())).to.equal(true);
  });

  it('view mode (unset, defaults to view): STILL emits the pivot data-access files (no-regression)', async () => {
    const schema = makeSchema({ front: { displayField: 'name' } });
    await generateModulePivotFiles(makeCtx(schema), makeResult());

    expect(fs.existsSync(pivotListConfigPath())).to.equal(true);
  });

  it('view mode: emits the pivot data-access barrel, and every export resolves to an emitted file (T-291)', async () => {
    // The owning detail imports the pivot GraphQL operations through this
    // barrel (HR-BARRELS-005). The pivot never emits its resolvers, so a
    // barrel that re-exported them would dangle (TS2307).
    const schema = makeSchema({ front: { displayField: 'name' } });
    await generateModulePivotFiles(makeCtx(schema), makeResult());

    const dataAccessDir = path.dirname(pivotListConfigPath());
    const barrelPath = path.join(dataAccessDir, 'index.ts');
    expect(fs.existsSync(barrelPath), 'pivot data-access/index.ts').to.equal(true);

    const barrel = fs.readFileSync(barrelPath, 'utf8');
    const targets = [...barrel.matchAll(/export \* from '\.\/([^']+)';/g)].map((match) => match[1]);
    expect(targets).to.include('permission-role.graphql');
    expect(targets).to.not.include('permission-role.resolvers');
    for (const target of targets) {
      expect(fs.existsSync(path.join(dataAccessDir, `${target}.ts`)), `${target}.ts`).to.equal(true);
    }

    const pivotDir = path.dirname(dataAccessDir);
    expect(fs.existsSync(path.join(pivotDir, 'index.ts')), 'pivot module barrel').to.equal(false);
    expect(fs.existsSync(path.join(pivotDir, 'features', 'index.ts')), 'pivot features barrel').to.equal(false);
    // The pivot pass walks the bounded-context templates too; the BC barrel
    // belongs to the BC own modules, never to a pivot pass.
    expect(fs.existsSync(path.join(path.dirname(pivotDir), 'index.ts')), 'bounded-context barrel').to.equal(false);
  });
});
