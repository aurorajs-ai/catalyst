/**
 * Judgment Day round 2, finding 5: the round-1 "no spurious mutation" fix —
 * run the write CANDIDATE through the same formatter as the on-disk content
 * before comparing them — had ZERO effective coverage.
 *
 * The reason is mechanical: `prettier-engine.ts::formatCode` resolves the
 * CONSUMER project's Prettier by walking up from the target file to the
 * nearest `package.json`. Every sandbox in this suite is a `mkdtemp` directory
 * carrying only a `tsconfig.json`, so `findPackageRoot` returned `null` and
 * `formatCode` was the identity function in every single test. With
 * formatting a no-op the candidate IS the raw re-print, so both comparisons
 * agree and deleting the two `formatCode` calls left the suite green.
 *
 * `CodeWriter` now takes the formatter as an injectable seam (same rationale
 * as `logger`, design D3), so these two tests supply a real, deterministic,
 * idempotent formatter and pin what each call actually buys:
 *
 *   `writeJsonIfChanged` → `JSON.stringify(obj, null, 2)` NEVER carries a
 *      trailing newline, so an unchanged object diverges from disk on every
 *      run unless the candidate is formatted first. Discriminates the
 *      COMPARISON.
 *   `saveAndTrack`      → what lands on disk is the FORMATTED text, not
 *      ts-morph's raw re-print. Discriminates the WRITE (and with it the
 *      integrity hash the lock is computed over).
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { CodeFormatter } from '../../../../src/generator/engine/code-writer/code-writer.ts';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.ts';

/**
 * Stand-in for the consumer's Prettier: exactly one trailing newline, no
 * trailing blank lines. Idempotent (`F(F(x)) === F(x)`) and it diverges from
 * BOTH raw producers this test drives — `JSON.stringify` (no trailing
 * newline) and ts-morph's re-print (preserves the original file's trailing
 * blank lines).
 */
const normalizeFileEnding: CodeFormatter = async (code) => `${code.trimEnd()}\n`;

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-format-seam-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    root,
    srcDir,
  };
}

function makeCodeWriter(srcDir: string): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    formatCode: normalizeFileEnding,
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function navigationTranslationPath(root: string, lang: string): string {
  return path.join(root, 'public', 'i18n', 'navigation', `${lang}.json`);
}

function routesFilePath(srcDir: string): string {
  return path.join(srcDir, 'app', 'domains', 'admin', 'apps', 'iam', 'iam.routes.ts');
}

describe('CodeWriter — the formatter seam is what makes the write and the comparison agree', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('writeJsonIfChanged: a second, idempotent run reports ZERO patches (the candidate is formatted before comparing)', async () => {
    const file = navigationTranslationPath(sandbox.root, 'en');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // Formatter-shaped starting point: pretty-printed, ONE trailing newline.
    fs.writeFileSync(file, `${JSON.stringify({ Roles: 'Roles' }, null, 2)}\n`, 'utf8');

    const first = makeCodeWriter(sandbox.srcDir);
    await first.generateFrontNavigationTranslation('en');
    expect(first.getPatchedFilePaths(), 'first run adds the module key').to.have.length(1);

    const afterFirst = fs.readFileSync(file, 'utf8');
    expect(afterFirst, 'the written JSON is formatter-normalized').to.equal(
      `${JSON.stringify({ Roles: 'Roles', Users: 'Users' }, null, 2)}\n`,
    );

    // Nothing left to add: the object round-trips, so the run must write
    // nothing and record nothing. Without formatting the candidate,
    // `JSON.stringify` alone drops the trailing newline and this reports a
    // patch on EVERY run, destroying the signal the counter exists to give.
    const second = makeCodeWriter(sandbox.srcDir);
    await second.generateFrontNavigationTranslation('en');

    expect(second.getPatchedFilePaths()).to.have.length(0);
    expect(fs.readFileSync(file, 'utf8')).to.equal(afterFirst);
  });

  it('saveAndTrack: the text written to disk is the FORMATTED candidate, not ts-morph\'s raw re-print', async () => {
    const file = routesFilePath(sandbox.srcDir);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // Trailing blank lines ts-morph preserves verbatim and the formatter strips.
    fs.writeFileSync(
      file,
      "import type { Routes } from '@angular/router';\n\nexport const iamRoutes: Routes = [];\n\n\n",
      'utf8',
    );

    const writer = makeCodeWriter(sandbox.srcDir);
    await writer.generateFrontRoutes();

    const written = fs.readFileSync(file, 'utf8');
    expect(writer.getPatchedFilePaths()).to.include(file);
    expect(written, 'the route was inserted').to.contain("path: 'user'");
    expect(
      written.endsWith(';\n') || written.endsWith('];\n'),
      'the formatter\'s single trailing newline must be what landed on disk',
    ).to.equal(true);
    expect(written, 'no trailing blank lines survive the formatter').to.not.match(
      /\n\n+$/,
    );
  });
});
