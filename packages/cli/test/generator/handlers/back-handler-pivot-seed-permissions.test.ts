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
  | 'generateBackAppBoundedContextReferences'
  | 'getIgnoredFilePaths'
  | 'getPatchedFilePaths';

const PATCHED_METHODS: PatchedMethod[] = [
  'generateBackAppBoundedContextReferences',
  'declareBackApplicationItemsInModule',
  'declareBackSchemaInBcRelations',
  'declareBackBoundedContextModuleInApplicationModule',
  'formatSavedFiles',
  'addSeedPermissions',
  'getPatchedFilePaths',
  'getIgnoredFilePaths',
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

/**
 * A second m2m relationship whose pivot CodeWriter reports the SAME two file
 * paths as the first pivot's — the shape that triggers the double-count bug
 * (both land in the BC-shared `<bc>.relations.ts` and, hypothetically, a
 * shared ignored file).
 */
function makeSchemaWithTwoPivots(): ModuleDefinitionSchema {
  const schema = makeSchema();
  schema.aggregateProperties.push({
    name: 'permissions',
    nullable: true,
    relationship: {
      aggregateName: 'IamPermission',
      avoidConstraint: false,
      field: '',
      modulePath: 'iam/permission',
      pivot: {
        aggregateName: 'IamPermissionAccount',
        aggregateProperties: [],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: 'permission-account',
        moduleNames: 'permission-accounts',
      },
      singularName: 'permission',
      type: 'many-to-many',
    },
    type: 'relationship',
  });
  return schema;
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
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

describe('addPivotReferences (D3 seed permissions + Judgment Day round 1 result dedup)', () => {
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

      // Every pivot CodeWriter instance in the loop reports the SAME shared
      // file — the shape a double-count bug needs to manifest.
      writable.getPatchedFilePaths = () => ['/repo/src/@app/iam/iam.relations.ts'];
      writable.getIgnoredFilePaths = () => ['/repo/src/@app/iam/iam.seed.ts'];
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

  describe('addPivotReferences — result dedup (Judgment Day round 1, confirmed warning)', () => {
    const originalMethods: Partial<Record<PatchedMethod, unknown>> = {};

    beforeEach(() => {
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
      writable.addSeedPermissions = () => {};
      // Two pivots, ONE fresh CodeWriter each, both reporting the SAME shared
      // file (e.g. both patch the BC's `<bc>.relations.ts` and both find the
      // BC seed already ignored) — the exact shape that inflates the closing
      // summary's file count without a dedup step.
      writable.getPatchedFilePaths = () => ['/repo/src/@app/iam/iam.relations.ts'];
      writable.getIgnoredFilePaths = () => ['/repo/src/@app/iam/iam.seed.ts'];
    });

    afterEach(() => {
      for (const name of PATCHED_METHODS) {
        (CodeWriter.prototype as unknown as Record<string, unknown>)[name] =
          originalMethods[name];
      }
    });

    it('reports the shared patched file ONCE, not once per pivot', async () => {
      const result = makeResult();

      await addPivotReferences(makeCtx(makeSchemaWithTwoPivots()), result);

      expect(result.patchedFiles).to.deep.equal([
        '/repo/src/@app/iam/iam.relations.ts',
      ]);
    });

    it('reports the shared ignored file ONCE, not once per pivot', async () => {
      const result = makeResult();

      await addPivotReferences(makeCtx(makeSchemaWithTwoPivots()), result);

      expect(result.ignoredFiles).to.deep.equal([
        '/repo/src/@app/iam/iam.seed.ts',
      ]);
    });
  });
});
