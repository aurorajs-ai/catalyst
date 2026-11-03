/**
 * harden-generator-emission-contract (section 4, follow-up #5): `CodeWriter`'s
 * in-place patchers bypassed the `ignored file` sentinel entirely (it lived
 * only in `file-writer.ts`) and never reported what they mutated.
 * `generateFrontRoutes` is used as the representative patcher — the sentinel
 * check and the mutation log are wired at the shared `saveAndTrack` seam, so
 * pinning it here pins the seam every other patcher goes through.
 */
import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  originalCwd: string;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-ignored-'));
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
    originalCwd,
    root,
    srcDir,
  };
}

function makeCodeWriter(srcDir: string, verbose = false): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
    verbose,
  });
}

function routesFilePath(srcDir: string, bcKebab: string): string {
  return path.join(
    srcDir,
    'app',
    'domains',
    'admin',
    'apps',
    bcKebab,
    `${bcKebab}.routes.ts`,
  );
}

function writeRoutesFile(srcDir: string, bcKebab: string, content: string): string {
  const file = routesFilePath(srcDir, bcKebab);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

const PLAIN_ROUTES = `import type { Routes } from '@angular/router';\n\nexport const iamRoutes: Routes = [];\n`;

describe('CodeWriter — ignored-file sentinel and mutation log (section 4)', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('(a) a file marked "// ignored file" is left BYTE-IDENTICAL and reported as ignored', async () => {
    const file = writeRoutesFile(
      sandbox.srcDir,
      'iam',
      `// ignored file\n${PLAIN_ROUTES}`,
    );
    const before = fs.readFileSync(file, 'utf8');

    const writer = makeCodeWriter(sandbox.srcDir);
    await writer.generateFrontRoutes();

    expect(fs.readFileSync(file, 'utf8')).to.equal(before);
    expect(writer.getIgnoredFilePaths()).to.include(file);
    expect(writer.getPatchedFilePaths()).to.not.include(file);
  });

  it('(b) a file without the marker and without this module\'s route is patched AND logged', async () => {
    const file = writeRoutesFile(sandbox.srcDir, 'iam', PLAIN_ROUTES);

    const writer = makeCodeWriter(sandbox.srcDir, true);
    await writer.generateFrontRoutes();

    expect(fs.readFileSync(file, 'utf8')).to.contain("path: 'user'");
    expect(writer.getPatchedFilePaths()).to.include(file);
    expect(writer.getIgnoredFilePaths()).to.not.include(file);
  });

  it('(c) a file already reconciled makes ZERO mutations on the second run', async () => {
    writeRoutesFile(sandbox.srcDir, 'iam', PLAIN_ROUTES);
    const first = makeCodeWriter(sandbox.srcDir);
    await first.generateFrontRoutes();
    expect(first.getPatchedFilePaths()).to.have.length(1);

    const file = routesFilePath(sandbox.srcDir, 'iam');

    // Judgment Day round 1 (confirmed warning): this used to also assert a
    // monkey-patched `fs.writeFileSync` call count of zero, but ts-morph's
    // `sourceFile.saveSync()` does not necessarily go through the global
    // `fs` module's `writeFileSync` (its own `RealFileSystemHost` may write
    // via a different path) — that assertion tested a mechanism this suite
    // does not control, not the actual no-op contract. `getPatchedFilePaths()`
    // IS the real, in-contract assertion: it reflects the outcome of the
    // `saveAndTrack` comparison this test exists to pin, regardless of which
    // I/O primitive performs the (skipped) write underneath.
    const second = makeCodeWriter(sandbox.srcDir);
    await second.generateFrontRoutes();

    expect(second.getPatchedFilePaths()).to.have.length(0);
    expect(fs.readFileSync(file, 'utf8')).to.contain("path: 'user'");
  });

  it('the mutation log names the patcher and the file path (under --verbose)', async () => {
    const file = writeRoutesFile(sandbox.srcDir, 'iam', PLAIN_ROUTES);

    const logs: string[] = [];
    const originalLog = console.log;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (console as any).log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };

    try {
      await makeCodeWriter(sandbox.srcDir, true).generateFrontRoutes();
    } finally {
      console.log = originalLog;
    }

    const patchLine = logs.find((line) => line.includes('FILE PATCHED'));
    expect(patchLine, 'expected a [FILE PATCHED] log line').to.exist;
    expect(patchLine).to.contain('generateFrontRoutes');
    expect(patchLine).to.contain(file);
  });
});
