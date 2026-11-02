/**
 * File-tree emission gate for the `hasCustomFields` satellite templates
 * (add-custom-fields change, group 1, task 1.7 follow-up).
 *
 * The per-template flag-absent assertions scattered across
 * `custom-field-value-*.test.ts` only prove that a render without
 * `hasCustomFields` produces a near-empty string. They do NOT prove the NEW
 * satellite templates (`*-custom-field-value.schema.ts.eta`,
 * `*-custom-field-value.resolver.ts.eta`) are actually ABSENT from the
 * generated file tree for modules that do not opt in — `file-manager.ts`'s
 * `generateContents()` walks every file under a template directory and
 * WRITES it, gated ONLY by `isFilePathAllowed(targetPath, excludedFiles, ...)`;
 * an Eta template that renders to a near-empty string because of an
 * internal `<% if %>` guard is still written to disk unless its path is in
 * `excludedFiles`.
 *
 * This test calls the REAL, now-exported `generateAppFiles`/`generateApiFiles`
 * from `back.handler.ts` (the actual `catalyst generate` entry points for
 * these two template trees) against a real temp-dir sandbox, and asserts
 * file PRESENCE/ABSENCE on disk — mirroring
 * `test/generator/engine/avoid-overwriting-seed.test.ts`'s pattern for this
 * exact kind of file-manager regression.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateApiFiles, generateAppFiles } from '../../../src/generator/handlers/back.handler.js';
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
    aggregateName: 'IamTag',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'tag',
    moduleNames: 'tags',
    ...overrides,
  };
}

function drizzleSchemaFilePath(moduleName: string): string {
  const modKebab = toKebabCase(moduleName);
  return path.join(
    'src',
    '@app',
    'iam',
    modKebab,
    'infrastructure',
    'drizzle',
    `iam-drizzle-${modKebab}-custom-field-value.schema.ts`,
  );
}

function resolverFilePath(moduleName: string): string {
  const modKebab = toKebabCase(moduleName);
  return path.join('src', '@api', 'iam', modKebab, 'resolvers', `iam-${modKebab}-custom-field-value.resolver.ts`);
}

describe('add-custom-fields — file-tree emission gate (back.handler.ts::generateAppFiles/generateApiFiles)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-custom-fields-emission-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('hasCustomFields absent', () => {
    const schema = makeSchema({ moduleName: 'tag' });

    it('does NOT write the custom-field-value Drizzle schema file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(drizzleSchemaFilePath('tag'))).to.equal(false);
    });

    it('does NOT write the custom-field-value resolver file to disk', async () => {
      await generateApiFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(resolverFilePath('tag'))).to.equal(false);
    });
  });

  describe('hasCustomFields explicitly false', () => {
    const schema = makeSchema({ hasCustomFields: false, moduleName: 'tag' });

    it('does NOT write the custom-field-value Drizzle schema file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(drizzleSchemaFilePath('tag'))).to.equal(false);
    });

    it('does NOT write the custom-field-value resolver file to disk', async () => {
      await generateApiFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(resolverFilePath('tag'))).to.equal(false);
    });
  });

  describe('hasCustomFields: true', () => {
    // Keeps makeSchema's default iam/tag identity — the only real
    // hasCustomFields consumer — so the emitted satellite index names below
    // are a consumer-parity assertion, not an arbitrary fixture artifact.
    const schema = makeSchema({ hasCustomFields: true });

    it('WRITES the custom-field-value Drizzle schema file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const filePath = drizzleSchemaFilePath('tag');
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('iamTagCustomFieldValueTable');
      // Qualified DEFAULT name (no indexName override) — must match the name
      // committed in the iam/tag consumer schema.
      expect(content).to.contain("uniqueIndex('iam_tag_custom_field_value_tag_id_definition_id')");
    });

    // complete-custom-fields-capability, group 1, task 1.3 (design.md D5):
    // the stub resolver template is DELETED. customFieldValues is now an
    // ordinary eager-loaded relation with no dedicated field resolver, so no
    // resolver file is emitted any more — even for an opted-in module.
    it('does NOT write the custom-field-value resolver file to disk (stub template removed)', async () => {
      await generateApiFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(resolverFilePath('tag'))).to.equal(false);
    });

    it('WRITES the custom-field-value repository file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'infrastructure',
        'drizzle',
        `iam-drizzle-${modKebab}-custom-field-value.repository.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('IamDrizzleTagCustomFieldValueRepository');
    });

    it('WRITES the custom-field-value service file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'application',
        'custom-field-value',
        `iam-${modKebab}-custom-field-value.service.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('IamTagCustomFieldValueService');
    });

    it('WRITES the custom-field-entity-registration provider file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'application',
        'custom-field-entity-registration',
        `iam-${modKebab}-custom-field-entity-registration.provider.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(true);
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).to.contain('OnApplicationBootstrap');
    });
  });

  describe('hasCustomFields absent — new write-path templates', () => {
    const schema = makeSchema({ moduleName: 'tag' });

    it('does NOT write the custom-field-value repository file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'infrastructure',
        'drizzle',
        `iam-drizzle-${modKebab}-custom-field-value.repository.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(false);
    });

    it('does NOT write the custom-field-value service file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'application',
        'custom-field-value',
        `iam-${modKebab}-custom-field-value.service.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(false);
    });

    it('does NOT write the custom-field-entity-registration provider file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      const modKebab = toKebabCase('tag');
      const filePath = path.join(
        'src',
        '@app',
        'iam',
        modKebab,
        'application',
        'custom-field-entity-registration',
        `iam-${modKebab}-custom-field-entity-registration.provider.ts`,
      );
      expect(fs.existsSync(filePath)).to.equal(false);
    });
  });
});
