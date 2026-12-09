/**
 * File-tree emission gate for the `<mod>-list-translations-cell.component.ts`
 * template (i18n translations UI, increment 1).
 *
 * Mirrors `test/generator/handlers/i18n-table-file-emission.test.ts`:
 * `file-manager.ts`'s `generateContents()` walks every file under a template
 * directory and WRITES it, gated ONLY by
 * `isFilePathAllowed(targetPath, excludedFiles, ...)` — an Eta template that
 * renders conditionally is still written to disk unless its path is in
 * `excludedFiles`. Without an explicit exclusion, EVERY frontend module would
 * get an orphaned, unreferenced `-list-translations-cell.component.ts` file
 * even when it has no `isI18n: true` field. This test calls the REAL,
 * exported `generateModuleFiles` from `front.handler.ts` against a real
 * temp-dir sandbox and asserts file PRESENCE/ABSENCE on disk.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateModuleFiles } from '../../../src/generator/handlers/front.handler.js';
import { toKebabCase } from '../../../src/generator/utils/string-utils.js';

function buildCtx(schema: ModuleDefinitionSchema): GenerationContext {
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

function makeSchema(overrides: Partial<ModuleDefinitionSchema>): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamLabel',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'label',
    moduleNames: 'labels',
    ...overrides,
  };
}

function translationsCellFilePath(bcName: string, modName: string): string {
  const bcKebab = toKebabCase(bcName);
  const modKebab = toKebabCase(modName);
  return path.join(
    'src',
    'app',
    'domains',
    'admin',
    'apps',
    bcKebab,
    modKebab,
    'features',
    `${modKebab}-list-translations-cell.component.ts`,
  );
}

describe('i18n translations UI (increment 1) — file-tree emission gate (front.handler.ts::generateModuleFiles)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-i18n-translations-cell-emission-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('module with no isI18n field', () => {
    const schema = makeSchema({});

    it('does NOT write the list-translations-cell component file to disk', async () => {
      await generateModuleFiles(buildCtx(schema), makeResult());
      const filePath = translationsCellFilePath('iam', 'label');
      expect(fs.existsSync(filePath)).to.equal(false);
    });
  });

  describe('module with an isI18n: true field', () => {
    const schema = makeSchema({
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      ],
    });

    it('WRITES the list-translations-cell component file with real content', async () => {
      await generateModuleFiles(buildCtx(schema), makeResult());
      const filePath = translationsCellFilePath('iam', 'label');
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('export class LabelListTranslationsCell');
      expect(content).to.contain('langService.panel()');
    });
  });
});
