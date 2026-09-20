/**
 * TDD spec for `scripts/esm-specifiers/rewrite.ts`.
 *
 * Runner: `pnpm test:esm-specifiers` (`node --import tsx --test scripts/esm-specifiers/**​/*.test.ts`)
 *
 * Every case runs over a FIXTURE tree written to a temp directory — never over `backend/` or
 * `packages/core-back/`. Group 3 builds and proves the codemod; groups 4 and 6 are the only ones
 * that point it at the real trees (design.md, "Order of work inside the single branch").
 */
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import {
  applyRewrite,
  classifySpecifier,
  extractSpecifiers,
  loadTsconfigPaths,
  planRewrite,
  rewriteSource,
  type TsconfigPaths,
} from './rewrite.js';

// ── Fixture tree helpers ───────────────────────────────────────────────────────

const fixtureDirs: string[] = [];

/** Creates a throwaway directory tree from a { relativePath: content } map, tracked for cleanup. */
function makeFixture(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'esm-specifiers-'));
  fixtureDirs.push(root);

  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, content);
  }

  return root;
}

afterEach(() => {
  while (fixtureDirs.length > 0) {
    const dir = fixtureDirs.pop();
    if (dir !== undefined) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

// ── loadTsconfigPaths ───────────────────────────────────────────────────────────

describe('loadTsconfigPaths', () => {
  it('resolves each paths pattern relative to the tsconfig directory, wildcard kept literal', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({
        compilerOptions: { paths: { '@app/*': ['./src/@app/*'] } },
      }),
    });

    const paths = loadTsconfigPaths(path.join(root, 'tsconfig.json'));

    assert.deepEqual(paths, { '@app/*': [path.join(root, 'src', '@app', '*')] });
  });

  it('returns an empty map when compilerOptions.paths is absent', () => {
    const root = makeFixture({ 'tsconfig.json': JSON.stringify({ compilerOptions: {} }) });

    assert.deepEqual(loadTsconfigPaths(path.join(root, 'tsconfig.json')), {});
  });
});

// ── classifySpecifier — the resolution matrix ────────────────────────────────────

describe('classifySpecifier', () => {
  const aliasPaths: TsconfigPaths = { '@app/*': ['/repo/src/@app/*'] };
  const importer = '/repo/src/@app/iam/iam.module.ts';

  it('a relative specifier at a directory carrying index.ts → directory-index', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/domain/index.ts';

    assert.deepEqual(classifySpecifier('../domain', importer, aliasPaths, exists), {
      kind: 'directory-index',
    });
  });

  it('a relative specifier at a file → file', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/domain/flows.types.ts';

    assert.deepEqual(classifySpecifier('../domain/flows.types', importer, aliasPaths, exists), {
      kind: 'file',
    });
  });

  it('an aliased specifier resolves through the tsconfig paths map to a barrel directory', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/iam/index.ts';

    assert.deepEqual(classifySpecifier('@app/iam', importer, aliasPaths, exists), {
      kind: 'directory-index',
    });
  });

  it('an aliased specifier resolves through the tsconfig paths map to a file', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/iam/iam.service.ts';

    assert.deepEqual(classifySpecifier('@app/iam/iam.service', importer, aliasPaths, exists), {
      kind: 'file',
    });
  });

  it('a bare package specifier (matches no alias, no leading dot) is unchanged', () => {
    const exists = (): boolean => false;

    assert.deepEqual(classifySpecifier('@nestjs/common', importer, aliasPaths, exists), {
      kind: 'unchanged',
    });
    assert.deepEqual(classifySpecifier('lodash', importer, aliasPaths, exists), {
      kind: 'unchanged',
    });
  });

  it('an already-explicit specifier (ends in .js) is unchanged, even without checking disk', () => {
    const exists = (): boolean => {
      throw new Error('must not touch the filesystem for an already-explicit specifier');
    };

    assert.deepEqual(classifySpecifier('./flows.types.js', importer, aliasPaths, exists), {
      kind: 'unchanged',
    });
    assert.deepEqual(classifySpecifier('@app/iam/index.js', importer, aliasPaths, exists), {
      kind: 'unchanged',
    });
  });

  it('an unresolvable relative specifier is reported, not guessed', () => {
    const exists = (): boolean => false;

    assert.deepEqual(classifySpecifier('../missing', importer, aliasPaths, exists), {
      kind: 'unresolvable',
    });
  });

  it('an unresolvable aliased specifier is reported, not guessed', () => {
    const exists = (): boolean => false;

    assert.deepEqual(classifySpecifier('@app/does-not-exist', importer, aliasPaths, exists), {
      kind: 'unresolvable',
    });
  });
});

// ── extractSpecifiers — every syntax form the delta spec names ──────────────────

describe('extractSpecifiers', () => {
  it('extracts a static import, reporting the exact offset of the specifier text', () => {
    const source = `import { Foo } from '../domain';\n`;
    const [found] = extractSpecifiers(source);

    assert.equal(found.specifier, '../domain');
    assert.equal(source.slice(found.start, found.end), '../domain');
  });

  it('extracts import type', () => {
    const source = `import type { Foo } from '@app/iam';\n`;
    const specifiers = extractSpecifiers(source).map((s) => s.specifier);

    assert.deepEqual(specifiers, ['@app/iam']);
  });

  it('extracts export ... from and export * from', () => {
    const source = [
      `export { Foo } from './foo';`,
      `export * from './domain';`,
      '',
    ].join('\n');

    assert.deepEqual(
      extractSpecifiers(source).map((s) => s.specifier),
      ['./foo', './domain'],
    );
  });

  it('extracts a dynamic import() with a literal', () => {
    const source = `const mod = await import('@app/iam');\n`;

    assert.deepEqual(
      extractSpecifiers(source).map((s) => s.specifier),
      ['@app/iam'],
    );
  });

  it('extracts jest.mock(...) and vi.mock(...)', () => {
    const source = [
      `jest.mock('@app/iam', () => ({}));`,
      `vi.mock('./domain', () => ({}));`,
      '',
    ].join('\n');

    assert.deepEqual(
      extractSpecifiers(source).map((s) => s.specifier),
      ['@app/iam', './domain'],
    );
  });

  it('extracts jest.requireActual(...) and vi.importActual(...)', () => {
    const source = [
      `const actual = jest.requireActual('@app/iam');`,
      `const real = await vi.importActual('./domain');`,
      '',
    ].join('\n');

    assert.deepEqual(
      extractSpecifiers(source).map((s) => s.specifier),
      ['@app/iam', './domain'],
    );
  });

  it('extracts jest.requireMock(...) and vi.importMock(...), reporting the exact offset of each', () => {
    const source = [
      `const mocked = jest.requireMock('@app/iam');`,
      `const mod = await vi.importMock('./domain');`,
      '',
    ].join('\n');
    const found = extractSpecifiers(source);

    assert.deepEqual(
      found.map((s) => s.specifier),
      ['@app/iam', './domain'],
    );
    assert.deepEqual(
      found.map((s) => source.slice(s.start, s.end)),
      ['@app/iam', './domain'],
    );
  });

  it('extracts vi.importMock<typeof import(...)>(...), generic and call on the same line, at their own offsets', () => {
    const source = [
      `const mod = await vi.importMock<typeof import('@app/hub/app/application/get/hub-get-apps.service.js')>(`,
      `  '@app/hub/app/application/get/hub-get-apps.service',`,
      `);`,
      '',
    ].join('\n');
    const found = extractSpecifiers(source);

    assert.deepEqual(
      found.map((s) => s.specifier),
      [
        '@app/hub/app/application/get/hub-get-apps.service.js',
        '@app/hub/app/application/get/hub-get-apps.service',
      ],
    );
    // Each offset must point at ITS OWN occurrence — the generic's `typeof import('...')` and
    // the call argument are two distinct spans, not the same text found twice.
    assert.deepEqual(
      found.map((s) => source.slice(s.start, s.end)),
      [
        '@app/hub/app/application/get/hub-get-apps.service.js',
        '@app/hub/app/application/get/hub-get-apps.service',
      ],
    );
    assert.ok(found[1] !== undefined && found[1].start > (found[0]?.end ?? -1));
  });

  it('extracts vi.importMock<\\n typeof import(...)\\n>(...), generic split across lines, at their own offsets', () => {
    const source = [
      `const createMod = await vi.importMock<`,
      `  typeof import('@app/hub/app/application/create/hub-create-app.service.js')`,
      `>('@app/hub/app/application/create/hub-create-app.service');`,
      '',
    ].join('\n');
    const found = extractSpecifiers(source);

    assert.deepEqual(
      found.map((s) => s.specifier),
      [
        '@app/hub/app/application/create/hub-create-app.service.js',
        '@app/hub/app/application/create/hub-create-app.service',
      ],
    );
    assert.deepEqual(
      found.map((s) => source.slice(s.start, s.end)),
      [
        '@app/hub/app/application/create/hub-create-app.service.js',
        '@app/hub/app/application/create/hub-create-app.service',
      ],
    );
    assert.ok(found[1] !== undefined && found[1].start > (found[0]?.end ?? -1));
  });

  it('leaves a bare package specifier out of nothing special — it is still extracted, resolution decides', () => {
    const source = `import { z } from 'zod';\n`;

    assert.deepEqual(
      extractSpecifiers(source).map((s) => s.specifier),
      ['zod'],
    );
  });
});

// ── rewriteSource — the resolution matrix wired to real text splicing ───────────

describe('rewriteSource', () => {
  const aliasPaths: TsconfigPaths = { '@app/*': ['/repo/src/@app/*'] };
  const importer = '/repo/src/@app/iam/iam.module.ts';

  it('appends /index.js to a specifier that resolves to a barrel directory', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/domain/index.ts';
    const source = `import { Foo } from '../domain';\n`;

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(result.newSource, `import { Foo } from '../domain/index.js';\n`);
    assert.equal(result.changed, true);
    assert.deepEqual(result.unresolved, []);
  });

  it('appends .js to a specifier that resolves to a file', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/domain/flows.types.ts';
    const source = `import type { X } from '../domain/flows.types';\n`;

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(result.newSource, `import type { X } from '../domain/flows.types.js';\n`);
  });

  it('leaves a bare package specifier and an already-explicit one untouched, in the same file', () => {
    const exists = (p: string): boolean => p === '/repo/src/@app/domain/index.ts';
    const source = [
      `import { Foo } from '../domain';`,
      `import { Bar } from '../domain/index.js';`,
      `import { Baz } from '@nestjs/common';`,
      '',
    ].join('\n');

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(
      result.newSource,
      [
        `import { Foo } from '../domain/index.js';`,
        `import { Bar } from '../domain/index.js';`,
        `import { Baz } from '@nestjs/common';`,
        '',
      ].join('\n'),
    );
  });

  it('rewrites two DIFFERENT specifiers on separate lines without cross-contamination', () => {
    const exists = (p: string): boolean =>
      p === '/repo/src/@app/domain/index.ts' || p === '/repo/src/@app/shared/flows.types.ts';
    const source = [
      `import { Foo } from '../domain';`,
      `import type { X } from '../shared/flows.types';`,
      '',
    ].join('\n');

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(
      result.newSource,
      [
        `import { Foo } from '../domain/index.js';`,
        `import type { X } from '../shared/flows.types.js';`,
        '',
      ].join('\n'),
    );
  });

  it('reports every unresolvable specifier instead of guessing, and does not rewrite it', () => {
    const exists = (): boolean => false;
    const source = `import { Foo } from '../missing';\n`;

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(result.changed, false);
    assert.equal(result.newSource, source);
    assert.deepEqual(result.unresolved, [{ specifier: '../missing', line: 1 }]);
  });

  // Shape copied from hub-get-apps.handler.spec.ts's `vi.importMock<typeof import('...')>(...)`
  // call, generic split across the opening line and the argument on its own line. Proves the
  // call argument and the generic's `typeof import('...')` are spliced independently: each
  // gains `.js` at its OWN offset, not by re-finding the same text twice.
  it('rewrites a real vi.importMock<typeof import(...)>(...) call, generic and argument each at their own offset', () => {
    const exists = (p: string): boolean =>
      p === '/repo/src/@app/hub/app/application/get/hub-get-apps.service.ts';
    const source = [
      `  const mod = await vi.importMock<typeof import('@app/hub/app/application/get/hub-get-apps.service')>(`,
      `    '@app/hub/app/application/get/hub-get-apps.service',`,
      `  );`,
      '',
    ].join('\n');

    const result = rewriteSource(source, importer, aliasPaths, exists);

    assert.equal(
      result.newSource,
      [
        `  const mod = await vi.importMock<typeof import('@app/hub/app/application/get/hub-get-apps.service.js')>(`,
        `    '@app/hub/app/application/get/hub-get-apps.service.js',`,
        `  );`,
        '',
      ].join('\n'),
    );
    assert.equal(result.changed, true);
    assert.deepEqual(result.unresolved, []);
  });

  it('is a no-op when nothing needs rewriting', () => {
    const source = `import { Baz } from '@nestjs/common';\n`;
    const result = rewriteSource(source, importer, aliasPaths, () => false);

    assert.equal(result.changed, false);
    assert.equal(result.newSource, source);
  });
});

// ── planRewrite / applyRewrite — the filesystem-backed orchestration ────────────

describe('planRewrite and applyRewrite — real fixture trees on disk', () => {
  it('walks a target dir, plans every file, and reports zero unresolved on a clean tree', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: { '@app/*': ['./src/@app/*'] } } }),
      'src/@app/domain/index.ts': 'export const domain = 1;\n',
      'src/@app/domain/flows.types.ts': 'export type Flow = string;\n',
      'src/@app/iam/iam.module.ts': [
        `import { domain } from '../domain';`,
        `import type { Flow } from '../domain/flows.types';`,
        `import { Injectable } from '@nestjs/common';`,
        '',
      ].join('\n'),
    });

    const plan = planRewrite(path.join(root, 'tsconfig.json'), [path.join(root, 'src')]);

    assert.deepEqual(plan.unresolved, []);
    assert.equal(plan.changedFiles.length, 1);
    assert.equal(plan.changedFiles[0]?.path, path.join(root, 'src/@app/iam/iam.module.ts'));
    assert.match(plan.changedFiles[0]?.newSource ?? '', /from '\.\.\/domain\/index\.js'/);
    assert.match(plan.changedFiles[0]?.newSource ?? '', /from '\.\.\/domain\/flows\.types\.js'/);
  });

  it('applyRewrite writes only the changed files back to disk', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: {} } }),
      'src/a.ts': `import { b } from './b';\n`,
      'src/b.ts': 'export const b = 1;\n',
    });

    const plan = planRewrite(path.join(root, 'tsconfig.json'), [path.join(root, 'src')]);
    applyRewrite(plan);

    assert.equal(fs.readFileSync(path.join(root, 'src/a.ts'), 'utf8'), `import { b } from './b.js';\n`);
    // Untouched file keeps its original bytes — applyRewrite must not rewrite what did not change.
    assert.equal(fs.readFileSync(path.join(root, 'src/b.ts'), 'utf8'), 'export const b = 1;\n');
  });

  it('a second run over an already-rewritten tree changes nothing — idempotence', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: { '@app/*': ['./src/@app/*'] } } }),
      'src/@app/domain/index.ts': 'export const domain = 1;\n',
      'src/@app/iam/iam.module.ts': `import { domain } from '@app/domain';\n`,
    });

    const firstPlan = planRewrite(path.join(root, 'tsconfig.json'), [path.join(root, 'src')]);
    applyRewrite(firstPlan);
    assert.equal(firstPlan.changedFiles.length, 1);

    const secondPlan = planRewrite(path.join(root, 'tsconfig.json'), [path.join(root, 'src')]);

    assert.deepEqual(secondPlan.changedFiles, []);
    assert.deepEqual(secondPlan.unresolved, []);
  });

  it('collects unresolved specifiers across every file, naming the file and the line', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: {} } }),
      'src/a.ts': `import { z } from './does-not-exist';\n`,
    });

    const plan = planRewrite(path.join(root, 'tsconfig.json'), [path.join(root, 'src')]);

    assert.equal(plan.changedFiles.length, 0);
    assert.deepEqual(plan.unresolved, [
      { file: path.join(root, 'src/a.ts'), specifier: './does-not-exist', line: 1 },
    ]);
  });
});

// ── Entry-point guard — invoked as a CLI through a symlink ──────────────────────

describe('CLI entry-point guard', () => {
  it('still runs --check when invoked through a symlinked directory', () => {
    const root = makeFixture({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: {} } }),
      'src/a.ts': `import { b } from './b';\n`,
      'src/b.ts': 'export const b = 1;\n',
    });

    // Copy of the real script under a real directory, reached only through a symlink to
    // that directory — reproduces `process.argv[1]` (typed path) vs. `import.meta.url`
    // (Node realpaths the ESM entry module) diverging on a symlinked project directory.
    const realDir = path.join(root, 'real-dir');
    fs.mkdirSync(realDir);
    const scriptSource = fs.readFileSync(path.join(import.meta.dirname, 'rewrite.ts'), 'utf8');
    fs.writeFileSync(path.join(realDir, 'rewrite.ts'), scriptSource);
    const linkDir = path.join(root, 'link-dir');
    fs.symlinkSync(realDir, linkDir, 'dir');

    const repoRoot = path.resolve(import.meta.dirname, '..', '..');
    const result = childProcess.spawnSync(
      process.execPath,
      [
        '--import',
        'tsx',
        path.join(linkDir, 'rewrite.ts'),
        path.join(root, 'tsconfig.json'),
        path.join(root, 'src'),
        '--check',
      ],
      { cwd: repoRoot, encoding: 'utf8' },
    );

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, new RegExp(path.join(root, 'src/a.ts').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });
});
