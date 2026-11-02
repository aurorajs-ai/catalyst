/**
 * harden-generator-emission-contract (section 7, Defect C): `getRaw` executes
 * caller-supplied SQL and `formatRecord` masks a field only when the OUTPUT
 * row key literally equals the `FieldSchema` entry's name, so `SELECT token
 * AS t` walks straight past `@Format` — the decorator alone is consistency,
 * not a guarantee. An aggregate declaring a `secret`/`password` property and
 * NOT excluding `getRaw` must therefore abort generation before any file is
 * written (design D9). Measured: all four masked-property aggregates in this
 * repo already exclude `getRaw`, so this guard is preventive, not corrective.
 *
 * Mirrors the fail-fast precedent of `validateGridMultiNotInDialog`
 * (front.handler.ts) and `validateOperationNameCollision` (section 3): a pure
 * schema check, called first in `generateBackModule`, before step 1.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

import { buildPivotSchema } from '../../../src/generator/domain/model.js';
import {
  generateBackModule,
  validateMaskedPropertyGetRawExclusion,
} from '../../../src/generator/handlers/back.handler.js';

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamMaskedSample',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      { maxLength: 255, name: 'token', nullable: false, type: 'secret' },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'masked-sample',
    moduleNames: 'masked-samples',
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
    scope: 'back',
  };
}

function makeSchemaWithMaskedPivot(
  pivotExcludedOperations: string[],
): ModuleDefinitionSchema {
  return makeSchema({
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      {
        name: 'clients',
        nullable: true,
        relationship: {
          aggregateName: 'IamClient',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/client',
          pivot: {
            aggregateName: 'IamMaskedSampleClient',
            aggregateProperties: [
              {
                name: 'id',
                nullable: false,
                primaryKey: true,
                type: 'id',
              },
              {
                maxLength: 255,
                name: 'grantToken',
                nullable: false,
                type: 'secret',
              },
            ],
            boundedContextName: 'iam',
            excludedOperations: pivotExcludedOperations,
            moduleName: 'masked-sample-client',
            moduleNames: 'masked-sample-clients',
          },
          singularName: 'client',
          type: 'many-to-many',
        },
        type: 'relationship',
      },
    ],
    // The PARENT excludes getRaw correctly — only the PIVOT is offending.
    excludedOperations: ['getRaw'],
  });
}

describe('masked-property getRaw guard (section 7, Defect C)', () => {
  describe('validateMaskedPropertyGetRawExclusion — pure schema check', () => {
    it('throws when a secret property is declared and getRaw is NOT excluded', () => {
      const schema = makeSchema({ excludedOperations: [] });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw();
    });

    it('the error names <bc>/<module>, the offending property, and the remedy', () => {
      const schema = makeSchema({ excludedOperations: [] });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/iam\/masked-sample/);
      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/token/);
      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/excludedOperations/);
    });

    it('throws when a password property is declared and getRaw is NOT excluded', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 255, name: 'password', nullable: false, type: 'password' },
        ],
        excludedOperations: [],
      });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/password/);
    });

    it('throws when an encrypted property is declared and getRaw is NOT excluded', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 255, name: 'apiToken', nullable: false, type: 'encrypted' },
        ],
        excludedOperations: [],
      });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/apiToken/);
    });

    it('(complementary a) does NOT throw when getRaw IS excluded', () => {
      const schema = makeSchema({ excludedOperations: ['getRaw'] });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.not.throw();
    });

    // add-excluded-operation-layers, design D6: a masked property needs getRaw gone from
    // EVERY layer — a partial exclusion leaves the raw-SQL endpoint emitted.
    it('throws when getRaw is excluded only from the app layer', () => {
      const schema = makeSchema({ excludedOperations: [{ layers: ['app'], operation: 'getRaw' }] });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.throw(/getRaw/);
    });

    it('does NOT throw when getRaw is excluded from every layer by a qualified entry', () => {
      const schema = makeSchema({ excludedOperations: [{ layers: ['api', 'app'], operation: 'getRaw' }] });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.not.throw();
    });

    it('(complementary b) does NOT throw for a non-masked aggregate regardless of getRaw exclusion', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
        ],
        excludedOperations: [],
      });

      expect(() => validateMaskedPropertyGetRawExclusion(schema)).to.not.throw();
    });
  });

  describe('generateBackModule — masked-getRaw fail-fast runs BEFORE any file is written', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-masked-getraw-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND writes no @app files when getRaw is not excluded', async () => {
      const schema = makeSchema({ excludedOperations: [] });

      let thrown: Error | undefined;
      try {
        await generateBackModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateBackModule must throw for a masked property without getRaw excluded').to
        .exist;
      expect(thrown!.message).to.match(/iam\/masked-sample/);
      expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
    });
  });

  // Judgment Day round 1 (SECURITY MEDIUM): `validateMaskedPropertyGetRawExclusion`
  // had exactly one call site, on `ctx.schema`. `generateAppPivotFiles`/
  // `generateApiPivotFiles` emit a FULL module from `buildPivotSchema(pivot)` —
  // its OWN `aggregateProperties`/`excludedOperations` — and a pivot column can
  // declare `type: secret` just as legally as a parent aggregate's. A pivot
  // with a masked column and `getRaw` not excluded on the PIVOT must abort
  // generation before any file is written, exactly like the parent case above.
  describe('generateBackModule — the guard ALSO runs over every many-to-many pivot', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-masked-getraw-pivot-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND writes no @app files when the PIVOT declares a masked column and does NOT exclude getRaw', async () => {
      const schema = makeSchemaWithMaskedPivot([]);

      let thrown: Error | undefined;
      try {
        await generateBackModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(
        thrown,
        'generateBackModule must throw for a pivot with a masked property and getRaw not excluded',
      ).to.exist;
      expect(thrown!.message).to.match(/iam\/masked-sample-client/);
      expect(thrown!.message).to.match(/grantToken/);
      expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
    });

    it('(complementary) does NOT throw when the pivot excludes getRaw', () => {
      const schema = makeSchemaWithMaskedPivot(['getRaw']);
      const pivotProperty = schema.aggregateProperties!.find(
        (p) => p.relationship?.pivot,
      )!;

      expect(() =>
        validateMaskedPropertyGetRawExclusion(buildPivotSchema(pivotProperty.relationship!.pivot!)),
      ).to.not.throw();
    });
  });
});
