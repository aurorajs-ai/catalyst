/**
 * harden-generator-emission-contract (section 5, follow-up #7): with
 * `front.detailMode: dialog` and BOTH `create` and `updateById` excluded,
 * nothing can ever open the dialog (`onNew()`/`onEdit()` are both gated away
 * in `__module_name__-list.component.ts.eta`), so the embedded form the
 * dialog would have hosted has no consumer left. `generateModuleFiles`
 * (`front.handler.ts`) must exclude `<mod>-form.component.ts` from the file
 * tree in that case — same file-tree emission gate pattern as
 * `front-module-file-emission.test.ts` (i18n translations cell).
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { generateModuleFiles } from '../../../src/generator/handlers/front.handler.js';

function buildCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    schema,
    scope: 'front',
  };
}

function makeResult(): GenerationResult {
  return { declaredSurfaceObligations: [], lockFiles: [], originFiles: [], patchedFiles: [] };
}

function makeSchema(overrides: Partial<ModuleDefinitionSchema>): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamLabel',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    front: { detailMode: 'dialog' },
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'label',
    moduleNames: 'labels',
    ...overrides,
  };
}

function formFilePath(): string {
  return path.join(
    'src',
    'app',
    'domains',
    'admin',
    'apps',
    'iam',
    'label',
    'features',
    'label-form.component.ts',
  );
}

describe('inert dialog (follow-up #7) — *-form.component.ts file-tree emission gate', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-inert-dialog-form-emission-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('dialog mode + create AND updateById excluded: does NOT write <mod>-form.component.ts', async () => {
    const schema = makeSchema({ excludedOperations: ['create', 'updateById'] });
    await generateModuleFiles(buildCtx(schema), makeResult());

    expect(fs.existsSync(formFilePath())).to.equal(false);
  });

  it('(complementary) dialog mode + create allowed: STILL writes <mod>-form.component.ts', async () => {
    const schema = makeSchema({ excludedOperations: ['updateById'] });
    await generateModuleFiles(buildCtx(schema), makeResult());

    expect(fs.existsSync(formFilePath())).to.equal(true);
  });

  it('(complementary) dialog mode, no exclusions: STILL writes <mod>-form.component.ts', async () => {
    const schema = makeSchema({});
    await generateModuleFiles(buildCtx(schema), makeResult());

    expect(fs.existsSync(formFilePath())).to.equal(true);
  });
});
