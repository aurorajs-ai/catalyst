/**
 * harden-generator-emission-contract (Defect J, Judgment Day round 1 — new
 * defect, same family as Defect C): `isI18n: true` combined with `type:
 * secret|password` silently disables masking entirely. Under the (default)
 * embedded i18n strategy, `property-mappers.ts::makeScalarEntry` re-types
 * the field-schema entry to `'jsonb'` for the per-locale map — the declared
 * `secret`/`password` type never reaches the FieldSchema at all, so
 * `@Format`'s masked-property check (which matches on the FieldSchema's
 * declared type) no longer recognizes the field and emits it completely
 * UNMASKED. `i18nStrategy: 'table'` is unaffected — the field stays a plain
 * scalar column there, validated against its DECLARED type.
 *
 * Mirrors `validateMaskedPropertyGetRawExclusion` (Defect C) exactly: a
 * pure schema check, fail-fast, called first in `generateBackModule`,
 * before any file is written.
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
  validateMaskedPropertyNotEmbeddedI18n,
} from '../../../src/generator/handlers/back.handler.js';

function makeSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamMaskedI18nSample',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'masked-i18n-sample',
    moduleNames: 'masked-i18n-samples',
    ...overrides,
  };
}

function makeSchemaWithMaskedI18nPivot(): ModuleDefinitionSchema {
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
            aggregateName: 'IamMaskedI18nSampleClient',
            aggregateProperties: [
              { name: 'id', nullable: false, primaryKey: true, type: 'id' },
              {
                isI18n: true,
                maxLength: 255,
                name: 'grantToken',
                nullable: false,
                type: 'secret',
              },
            ],
            boundedContextName: 'iam',
            excludedOperations: ['getRaw'],
            moduleName: 'masked-i18n-sample-client',
            moduleNames: 'masked-i18n-sample-clients',
          },
          singularName: 'client',
          type: 'many-to-many',
        },
        type: 'relationship',
      },
    ],
    excludedOperations: ['getRaw'],
  });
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

describe('masked-property + embedded i18n guard (Defect J)', () => {
  describe('validateMaskedPropertyNotEmbeddedI18n — pure schema check', () => {
    it('throws when a secret property also declares isI18n: true (default/embedded strategy)', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw();
    });

    it('the error names <bc>/<module>, the offending property, and the remedy', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw(/iam\/masked-i18n-sample/);
      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw(/token/);
      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw(/isI18n/);
    });

    it('throws when a password property also declares isI18n: true', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'secretPhrase', nullable: false, type: 'password' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw(/secretPhrase/);
    });

    it('throws when an encrypted property also declares isI18n: true', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'apiToken', nullable: false, type: 'encrypted' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw(/apiToken/);
    });

    it('throws under an EXPLICIT i18nStrategy: "embedded" too (not just the unset default)', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
        i18nStrategy: 'embedded',
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.throw();
    });

    it('(complementary a) does NOT throw under i18nStrategy: "table" — masking survives there', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
        i18nStrategy: 'table',
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.not.throw();
    });

    it('(complementary b) does NOT throw for a masked property that is NOT isI18n', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.not.throw();
    });

    it('(complementary c) does NOT throw for an isI18n property that is NOT masked', () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'label', nullable: false, type: 'varchar' },
        ],
      });

      expect(() => validateMaskedPropertyNotEmbeddedI18n(schema)).to.not.throw();
    });
  });

  describe('generateBackModule — the guard runs BEFORE any file is written', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-masked-i18n-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND writes no @app files when a masked property also declares isI18n', async () => {
      const schema = makeSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { isI18n: true, maxLength: 255, name: 'token', nullable: false, type: 'secret' },
        ],
        excludedOperations: ['getRaw'],
      });

      let thrown: Error | undefined;
      try {
        await generateBackModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateBackModule must throw for a masked+isI18n property').to.exist;
      expect(thrown!.message).to.match(/iam\/masked-i18n-sample/);
      expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
    });
  });

  describe('generateBackModule — the guard ALSO runs over every many-to-many pivot', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-masked-i18n-pivot-'));
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('throws AND writes no @app files when the PIVOT declares a masked+isI18n column', async () => {
      const schema = makeSchemaWithMaskedI18nPivot();

      let thrown: Error | undefined;
      try {
        await generateBackModule(makeCtx(schema));
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'generateBackModule must throw for a pivot with a masked+isI18n property').to
        .exist;
      expect(thrown!.message).to.match(/iam\/masked-i18n-sample-client/);
      expect(thrown!.message).to.match(/grantToken/);
      expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
    });

    it('(complementary) does NOT throw when the pivot column is masked but NOT isI18n', () => {
      const schema = makeSchemaWithMaskedI18nPivot();
      const pivotProperty = schema.aggregateProperties!.find((p) => p.relationship?.pivot)!;
      pivotProperty.relationship!.pivot!.aggregateProperties[1].isI18n = false;

      expect(() =>
        validateMaskedPropertyNotEmbeddedI18n(buildPivotSchema(pivotProperty.relationship!.pivot!)),
      ).to.not.throw();
    });
  });
});
