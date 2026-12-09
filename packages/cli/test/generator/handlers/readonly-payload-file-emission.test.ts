/**
 * File-tree emission gate for the readonly-property internal payload-types
 * template (non-editable-field-codegen, design.md D5/D7, tasks.md §3.7).
 *
 * Mirrors `test/generator/handlers/i18n-table-file-emission.test.ts` exactly:
 * `file-manager.ts`'s `generateContents()` walks every file under a template
 * directory and WRITES it, gated ONLY by
 * `isFilePathAllowed(targetPath, excludedFiles, ...)` — an Eta template is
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
    aggregateName: 'ProductionPlanningProductionOrderHeader',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { length: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'production-planning',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'production-order-header',
    moduleNames: 'production-order-headers',
    ...overrides,
  };
}

const PAYLOAD_TYPES_FILE_PATH = path.join(
  'src',
  '@app',
  'production-planning',
  'production-order-header',
  'application',
  'production-planning-production-order-header.payload-types.ts',
);

describe('non-editable-field-codegen — payload-types file-tree emission gate (back.handler.ts::generateAppFiles)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-readonly-payload-emission-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('aggregate with no readonly property', () => {
    const schema = makeSchema({});

    it('does NOT write the payload-types file to disk', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(PAYLOAD_TYPES_FILE_PATH)).to.equal(false);
    });
  });

  describe('aggregate declaring a readonly property', () => {
    const schema = makeSchema({
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { length: 120, name: 'name', nullable: false, type: 'varchar' },
        {
          enumOptions: ['PENDING', 'DONE'],
          name: 'status',
          nullable: false,
          readOnly: true,
          type: 'enum',
        },
      ],
    });

    it('WRITES the payload-types file with real content', async () => {
      await generateAppFiles(buildCtx(schema), makeResult());
      expect(fs.existsSync(PAYLOAD_TYPES_FILE_PATH)).to.equal(true);
      const content = fs.readFileSync(PAYLOAD_TYPES_FILE_PATH, 'utf8');
      expect(content).to.contain('ProductionPlanningCreateProductionOrderHeaderPayload');
      expect(content).to.contain('status?: ProductionPlanningProductionOrderHeaderStatusEnum;');
    });
  });
});
