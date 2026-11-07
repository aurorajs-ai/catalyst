/**
 * A form tab that mixes fields and a relation section is unsupported: the tab
 * is a fields tab and the relation section stays below the form. The
 * generator says so at generation time (a warning, never an error), and stays
 * silent for tabs that hold only fields or only relation sections.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { GenerationContext } from '../../../src/generator/domain/model.js';
import type { GenerationResult } from '../../../src/generator/engine/file-manager.js';

import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { generateModuleFiles } from '../../../src/generator/handlers/front.handler.js';

const FIXTURES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../codegen/frontend/__fixtures__',
);

async function generateAndCaptureWarnings(
  module: string,
): Promise<string[]> {
  const originalCwd = process.cwd();
  const originalWarn = console.warn;
  const warnings: string[] = [];
  // The handler resolves `cliter/` and its output directory against the cwd:
  // run in the fixtures dir and point the output (relative to it) at a temp dir.
  const sandbox = fs.mkdtempSync(path.join(tmpdir(), 'aurora-mixed-tab-'));
  console.warn = (...args: unknown[]) => {
    warnings.push(args.join(' '));
  };

  try {
    process.chdir(FIXTURES_DIR);
    const schema = loadSchema('iam', module);
    const ctx: GenerationContext = {
      baseDir: path.relative(FIXTURES_DIR, sandbox),
      flags: {},
      lockFiles: [],
      overwrittenFiles: [],
      packageOwnedBoundedContexts: new Map(),
      schema,
      scope: 'front',
    };
    const result: GenerationResult = {
      declaredSurfaceObligations: [],
      ignoredFiles: [],
      lockFiles: [],
      originFiles: [],
      patchedFiles: [],
    };
    await generateModuleFiles(ctx, result);
  } finally {
    console.warn = originalWarn;
    process.chdir(originalCwd);
    fs.rmSync(sandbox, { force: true, recursive: true });
  }

  return warnings;
}

describe('front.handler — mixed field/relation tab warning', () => {
  it('warns, naming the tab, when a tab holds fields and a relation section', async () => {
    const warnings = await generateAndCaptureWarnings('tab-scoped-emission');
    const mixed = warnings.filter((w) => w.includes('[widget.tab warning]'));
    expect(mixed).to.have.length(1);
    expect(mixed[0]).to.contain('tab-scoped-emission');
    expect(mixed[0]).to.contain("'general'");
  });

  it('stays silent when every tab is only fields or only relation sections', async () => {
    const warnings = await generateAndCaptureWarnings('relation-tabs');
    expect(warnings.filter((w) => w.includes('[widget.tab warning]'))).to.deep.equal([]);
  });
});
