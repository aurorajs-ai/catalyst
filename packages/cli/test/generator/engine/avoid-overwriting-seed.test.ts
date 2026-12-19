/**
 * File-manager — AVOID_OVERWRITING_FILES protects the BC-level seed file
 * from being collapsed back to its minimal template shape on `--force`
 * regeneration.
 *
 * `backend/@app/<bc>.seed.ts` starts life as the two-array template output
 * (`boundedContexts` + `permissions`) rendered from
 * `__bounded_context_name__.seed.ts.eta`, but is then ACCUMULATED via
 * ts-morph as every module's `addSeedPermissions` appends its own
 * `<bc>.<module>.*` permission entries onto it. Before this fix,
 * `catalyst generate ... --force` re-ran `generateContents` over
 * `backend/@app` unconditionally, which re-rendered the seed from the
 * template and clobbered every accumulated permission back down to the
 * bare two-entry starting shape. `backend/@app/index.ts` already had this
 * same protection (also accumulated, via barrel exports) — this test pins
 * that the seed template path was added to the same allowlist with the
 * exact template-relative path format `generateContents` compares against
 * (`originPath` stripped of `getTemplatesDir()`, joined with the filename,
 * `.eta` suffix removed — see file-manager.ts).
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { FileLogger, GenerateOptions } from '../../../src/generator/engine/file-manager.ts';

import { AVOID_OVERWRITING_FILES } from '../../../src/generator/domain/config.ts';
import { generateFromTemplate } from '../../../src/generator/engine/file-manager.ts';

const silentLogger: FileLogger = {
  log() {
    // no-op — tests assert on disk state, not log output
  },
};

const SCHEMA = {
  boundedContextName: 'iam',
  moduleName: 'identity-sample',
  moduleNames: 'identity-samples',
};

describe('AVOID_OVERWRITING_FILES — BC-level seed protection', () => {
  it('lists the exact template-relative path used by generateContents (no .eta, dir structure preserved)', () => {
    expect(AVOID_OVERWRITING_FILES).to.include(
      'backend/@app/__bounded_context_name__.seed.ts',
    );
  });

  describe('generateFromTemplate("backend/@app") — --force must not collapse the accumulated seed', () => {
    let tempDir: string;
    let originalCwd: string;
    let outputBase: string;
    let seedPath: string;

    const baseOptions: GenerateOptions = {
      boundedContextName: SCHEMA.boundedContextName,
      // Skip the __module_name__ subtree — this suite only exercises the two
      // BC-root files (index.ts + <bc>.seed.ts), not the full module surface.
      excludedFiles: ['iam/identity-sample'],
      moduleName: SCHEMA.moduleName,
      moduleNames: SCHEMA.moduleNames,
      templateData: { schema: SCHEMA },
    };

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-avoid-overwrite-'));
      process.chdir(tempDir);
      outputBase = path.join('backend', 'src', '@app', 'iam');
      seedPath = path.join(outputBase, 'iam.seed.ts');
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(tempDir, { force: true, recursive: true });
    });

    it('creates the seed file on first generation with the minimal template shape', async () => {
      await generateFromTemplate(
        silentLogger,
        'backend/@app',
        outputBase,
        '',
        baseOptions,
      );

      expect(fs.existsSync(seedPath)).to.equal(true);
      const content = fs.readFileSync(seedPath, 'utf8');
      expect(content).to.contain('export const boundedContexts');
      expect(content).to.contain('export const permissions');
    });

    it('preserves accumulated seed content across a --force regeneration', async () => {
      await generateFromTemplate(
        silentLogger,
        'backend/@app',
        outputBase,
        '',
        baseOptions,
      );

      // Simulate `addSeedPermissions` having ts-morph-accumulated a second
      // module's permission entries onto the freshly generated seed.
      const accumulated = `${fs.readFileSync(seedPath, 'utf8')}\n// ACCUMULATED MARKER — must survive --force\n`;
      fs.writeFileSync(seedPath, accumulated);

      await generateFromTemplate(
        silentLogger,
        'backend/@app',
        outputBase,
        '',
        { ...baseOptions, force: true },
      );

      const afterForce = fs.readFileSync(seedPath, 'utf8');
      expect(
        afterForce,
        '--force must NOT re-render the seed back to the bare template output',
      ).to.equal(accumulated);
    });
  });
});
