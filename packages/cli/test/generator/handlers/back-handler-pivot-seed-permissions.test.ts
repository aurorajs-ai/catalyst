/**
 * complete-m2m-dialog-mode-emission — group 3 (D3): pivot modules seed their
 * permissions.
 *
 * `addReferences` (the owning-module reference step) calls
 * `codeWriter.addSeedPermissions()`; `addPivotReferences` (the pivot
 * counterpart) did NOT, so a many-to-many pivot module was generated with no
 * seeded permissions. This unit spies on `CodeWriter.prototype` — the
 * heavyweight ts-morph side effects (module wiring, per-BC relations file,
 * app.module registration) are stubbed to no-ops so the test stays a pure
 * unit of "does addPivotReferences call addSeedPermissions", not an
 * integration test of the whole CodeWriter pipeline (that pipeline is
 * exercised elsewhere).
 */

import { expect } from 'chai';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import { addPivotReferences } from '../../../src/generator/handlers/back.handler.js';

type PatchedMethod =
  | 'addSeedPermissions'
  | 'declareBackApplicationItemsInModule'
  | 'declareBackBoundedContextModuleInApplicationModule'
  | 'declareBackSchemaInBcRelations'
  | 'formatSavedFiles'
  | 'generateBackAppBoundedContextReferences';

const PATCHED_METHODS: PatchedMethod[] = [
  'generateBackAppBoundedContextReferences',
  'declareBackApplicationItemsInModule',
  'declareBackSchemaInBcRelations',
  'declareBackBoundedContextModuleInApplicationModule',
  'formatSavedFiles',
  'addSeedPermissions',
];

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamAccount',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        name: 'roles',
        nullable: true,
        relationship: {
          aggregateName: 'IamRole',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/role',
          pivot: {
            aggregateName: 'IamRoleAccount',
            aggregateProperties: [],
            boundedContextName: 'iam',
            hasAuditing: false,
            hasOAuth: false,
            hasTenant: false,
            moduleName: 'role-account',
            moduleNames: 'role-accounts',
          },
          singularName: 'role',
          type: 'many-to-many',
        },
        type: 'relationship',
      },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'account',
    moduleNames: 'accounts',
    ...overrides,
  };
}

function makeCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    schema,
    scope: 'back',
  };
}

function makeResult(): GenerationResult {
  return { declaredSurfaceObligations: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

describe('addPivotReferences — pivot permission seeding (D3)', () => {
  const originalMethods: Partial<Record<PatchedMethod, unknown>> = {};
  let seedCalls: Array<{ boundedContextName: string; moduleName: string }>;

  beforeEach(() => {
    seedCalls = [];

    for (const name of PATCHED_METHODS) {
      originalMethods[name] = (
        CodeWriter.prototype as unknown as Record<string, unknown>
      )[name];
    }

    const writable = CodeWriter.prototype as unknown as Record<string, unknown>;
    writable.generateBackAppBoundedContextReferences = () => {};
    writable.declareBackApplicationItemsInModule = () => {};
    writable.declareBackSchemaInBcRelations = () => {};
    writable.declareBackBoundedContextModuleInApplicationModule = () => {};
    writable.formatSavedFiles = async () => {};
    writable.addSeedPermissions = function (this: CodeWriter) {
      seedCalls.push({
        boundedContextName: this.boundedContextName,
        moduleName: this.moduleName,
      });
    };
  });

  afterEach(() => {
    for (const name of PATCHED_METHODS) {
      (CodeWriter.prototype as unknown as Record<string, unknown>)[name] =
        originalMethods[name];
    }
  });

  it('calls addSeedPermissions on the pivot CodeWriter', async () => {
    await addPivotReferences(makeCtx(makeSchema()), makeResult());

    expect(seedCalls).to.have.lengthOf(1);
  });

  it('seeds under the PIVOT own bounded context / module identifiers (not the owning module)', async () => {
    await addPivotReferences(makeCtx(makeSchema()), makeResult());

    expect(seedCalls[0]).to.deep.equal({
      boundedContextName: 'iam',
      moduleName: 'role-account',
    });
  });

  it('seeds under the pivot own bounded context even when it differs from the owning module BC', async () => {
    const schema = makeSchema();
    schema.aggregateProperties[1].relationship!.pivot!.boundedContextName =
      'other-bc';

    await addPivotReferences(makeCtx(schema), makeResult());

    expect(seedCalls[0]).to.deep.equal({
      boundedContextName: 'other-bc',
      moduleName: 'role-account',
    });
  });

  it('does not call addSeedPermissions when the aggregate has no many-to-many relationship', async () => {
    const schema = makeSchema({
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      ],
    });

    await addPivotReferences(makeCtx(schema), makeResult());

    expect(seedCalls).to.have.lengthOf(0);
  });
});
