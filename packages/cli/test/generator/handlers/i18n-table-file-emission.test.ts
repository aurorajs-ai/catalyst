/**
 * File-tree emission gate for the `i18nStrategy: 'table'` companion template
 * (add-i18n-table-codegen change, group 2, task 2.2; design.md D2).
 *
 * Mirrors `test/generator/handlers/custom-field-value-file-emission.test.ts`
 * exactly: `file-manager.ts`'s `generateContents()` walks every file under a
 * template directory and WRITES it, gated ONLY by
 * `isFilePathAllowed(targetPath, excludedFiles, ...)` — an Eta template that
 * renders to a near-empty string because of an internal `<% if %>` guard is
 * still written to disk unless its path is in `excludedFiles`. This test
 * calls the REAL, exported `generateAppFiles` from `back.handler.ts` against
 * a real temp-dir sandbox, and asserts file PRESENCE/ABSENCE on disk.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateAppFiles } from '../../../src/generator/handlers/back.handler.js';
import { toKebabCase } from '../../../src/generator/utils/string-utils.js';

function buildCtx(schema: ModuleDefinitionSchema): GenerationContext {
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

function makeResult(): GenerationResult {
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

function makeSchema(overrides: Partial<ModuleDefinitionSchema>): ModuleDefinitionSchema {
  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'country',
    moduleNames: 'countries',
    ...overrides,
  };
}

function i18nSchemaFilePath(moduleName: string): string {
  const modKebab = toKebabCase(moduleName);
  return path.join(
    'src',
    '@app',
    'common',
    modKebab,
    'infrastructure',
    'drizzle',
    `common-drizzle-${modKebab}-i18n.schema.ts`,
  );
}

describe('add-i18n-table-codegen — file-tree emission gate (back.handler.ts::generateAppFiles)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-i18n-table-emission-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('i18nStrategy absent', () => {
    const schema = makeSchema({ moduleName: 'country' });

    it('does NOT write the i18n companion Drizzle schema file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(i18nSchemaFilePath('country'))).to.equal(false);
    });
  });

  describe("i18nStrategy: 'embedded'", () => {
    const schema = makeSchema({ i18nStrategy: 'embedded', moduleName: 'country' });

    it('does NOT write the i18n companion Drizzle schema file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(i18nSchemaFilePath('country'))).to.equal(false);
    });
  });

  describe("i18nStrategy: 'table' but no isI18n fields", () => {
    const schema = makeSchema({
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      ],
      i18nStrategy: 'table',
      moduleName: 'country',
    });

    it('does NOT write the i18n companion Drizzle schema file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(i18nSchemaFilePath('country'))).to.equal(false);
    });
  });

  describe("i18nStrategy: 'table' with isI18n fields", () => {
    const schema = makeSchema({ i18nStrategy: 'table', moduleName: 'country' });

    it('WRITES the i18n companion Drizzle schema file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const filePath = i18nSchemaFilePath('country');
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('commonCountryI18nTable');
      expect(content).to.contain("uniqueIndex('common_country_i18n_country_id_lang_id')");
    });
  });
});
