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

  // add-excluded-operation-layers: only the `ui` layer decides whether the dialog can be opened.
  it('dialog mode + create excluded from [api, ui] AND updateById excluded: does NOT write <mod>-form.component.ts, and the features barrel does not export it', async () => {
    const schema = makeSchema({
      excludedOperations: [{ layers: ['api', 'ui'], operation: 'create' }, 'updateById'],
    });
    await generateModuleFiles(buildCtx(schema), makeResult());

    expect(fs.existsSync(formFilePath())).to.equal(false);
    expect(fs.readFileSync(path.join(path.dirname(formFilePath()), 'index.ts'), 'utf8')).to.not.contain(
      'label-form.component',
    );
  });

  it('dialog mode + create excluded from [api] only AND updateById excluded: STILL writes <mod>-form.component.ts and exports it', async () => {
    const schema = makeSchema({
      excludedOperations: [{ layers: ['api'], operation: 'create' }, 'updateById'],
    });
    await generateModuleFiles(buildCtx(schema), makeResult());

    expect(fs.existsSync(formFilePath())).to.equal(true);
    expect(fs.readFileSync(path.join(path.dirname(formFilePath()), 'index.ts'), 'utf8')).to.contain(
      'label-form.component',
    );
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

  // Judgment Day round 1 (confirmed warning): a form file left over from
  // before the schema excluded both create/updateById (or a hand-written
  // crash-recovery artifact, as happened for real on
  // access-token-form.component.ts/refresh-token-form.component.ts) must be
  // REPORTED, not silently orphaned — reusing `emitOrphanPivotFilesWarning`'s
  // exact reporting shape.
  it('warns [ORPHAN FORM COMPONENT] when a stale form file is still on disk after the gate excludes it', async () => {
    const schema = makeSchema({ excludedOperations: ['create', 'updateById'] });

    fs.mkdirSync(path.dirname(formFilePath()), { recursive: true });
    fs.writeFileSync(formFilePath(), '// stale hand-written form\n', 'utf8');

    const warnings: string[] = [];
    const originalWarn = console.warn;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (console as any).warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(' '));
    };

    try {
      await generateModuleFiles(buildCtx(schema), makeResult());
    } finally {
      console.warn = originalWarn;
    }

    const warning = warnings.find((line) => line.includes('ORPHAN FORM COMPONENT'));
    expect(warning, 'expected an [ORPHAN FORM COMPONENT] warning').to.exist;
    expect(warning).to.contain('label-form.component.ts');
    // The generator never deletes — the file must survive untouched.
    expect(fs.existsSync(formFilePath())).to.equal(true);
  });

  it('names findById, not create/updateById, when findById excluded from ui is what orphans the form', async () => {
    const schema = makeSchema({ excludedOperations: ['findById'] });

    fs.mkdirSync(path.dirname(formFilePath()), { recursive: true });
    fs.writeFileSync(formFilePath(), '// stale form\n', 'utf8');

    const warnings: string[] = [];
    const originalWarn = console.warn;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (console as any).warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(' '));
    };

    try {
      await generateModuleFiles(buildCtx(schema), makeResult());
    } finally {
      console.warn = originalWarn;
    }

    const warning = warnings.find((line) => line.includes('ORPHAN FORM COMPONENT'));
    expect(warning, 'expected an [ORPHAN FORM COMPONENT] warning').to.exist;
    expect(warning).to.contain('findById');
    expect(warning).to.not.contain('both `create` and `updateById`');
  });

  it('(complementary) does NOT warn when no stale form file exists', async () => {
    const schema = makeSchema({ excludedOperations: ['create', 'updateById'] });

    const warnings: string[] = [];
    const originalWarn = console.warn;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (console as any).warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(' '));
    };

    try {
      await generateModuleFiles(buildCtx(schema), makeResult());
    } finally {
      console.warn = originalWarn;
    }

    expect(warnings.some((line) => line.includes('ORPHAN FORM COMPONENT'))).to.equal(false);
  });
});
