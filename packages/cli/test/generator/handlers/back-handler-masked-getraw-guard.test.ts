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
    schema,
    scope: 'back',
  };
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

    it('(complementary a) does NOT throw when getRaw IS excluded', () => {
      const schema = makeSchema({ excludedOperations: ['getRaw'] });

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
});
