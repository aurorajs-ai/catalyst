/**
 * `generateFrontModule` seeds the creation action of the module in the bounded context's guided-action
 * catalog (`blueprint/<bc>/actions.yaml`) through `CodeWriter.appendCreateGuidedAction`. The patcher's own
 * conditions are covered in `code-writer-guided-actions.test.ts`; this pins that the front handler
 * calls it with the blueprint root of the working directory.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parse } from 'yaml';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { generateFrontModule } from '../../../src/generator/handlers/front.handler.js';

function makeSchema(overrides: Partial<ModuleDefinitionSchema> = {}): ModuleDefinitionSchema {
  return {
    aggregateName: 'ToolsNote',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'tools',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'note',
    moduleNames: 'notes',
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

describe('generateFrontModule — guided creation action', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-front-guided-action-'));
    process.chdir(tempDir);
    fs.writeFileSync(
      'tsconfig.json',
      JSON.stringify({ compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' } }),
    );
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('creates the entry in blueprint/<bc>/actions.yaml when the bounded context has a manual', async () => {
    fs.mkdirSync(path.join('blueprint', 'tools', 'manual', 'es'), { recursive: true });

    await generateFrontModule(makeCtx(makeSchema()));

    const entries = parse(fs.readFileSync(path.join('blueprint', 'tools', 'actions.yaml'), 'utf8')) as Record<
      string,
      unknown
    >[];
    expect(entries).to.deep.equal([
      {
        id: 'create-note',
        kind: 'create',
        label: { es: 'Crear note' },
        route: '/tools/note',
        tourId: 'general.form',
      },
    ]);
  });

  it('creates no catalog when the bounded context has no manual', async () => {
    await generateFrontModule(makeCtx(makeSchema()));

    expect(fs.existsSync(path.join('blueprint', 'tools', 'actions.yaml'))).to.equal(false);
  });
});
