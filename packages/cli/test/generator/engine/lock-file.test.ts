/**
 * Defect G (harden-generator-emission-contract, design.md D13): `saveLockFiles`
 * used to write `result.lockFiles` as the WHOLE `files` array, so any path the
 * run did not render (an `excludedOperations` path, or a bounded-context file
 * only ever patched in place by `CodeWriter`) silently disappeared from the
 * lock. The NEXT regen then reads a missing entry as "unmodified" and
 * overwrites the file with no `.origin` and no warning — the exact incident
 * measured on 2026-09-02 (five entries vanished on every `o-auth/access-token`
 * regen).
 *
 * The fix is MERGE semantics: an entry the run rendered is refreshed; an
 * entry the run did NOT render is preserved verbatim, UNLESS its file no
 * longer exists on disk, in which case it is dropped (the one case where
 * forgetting is correct).
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { LockFile } from '../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import {
  loadLockFiles,
  mergeLockFiles,
  saveLockFiles,
} from '../../../src/generator/engine/lock-file.js';

function makeSandbox(): { cleanup: () => void; cwd: string } {
  const cwd = fs.mkdtempSync(path.join(tmpdir(), 'lock-file-test-'));
  return { cleanup: () => fs.rmSync(cwd, { force: true, recursive: true }), cwd };
}

function touch(cwd: string, relativePath: string): void {
  const abs = path.join(cwd, relativePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, 'content', 'utf8');
}

describe('lock-file merge (Defect G)', () => {
  describe('mergeLockFiles', () => {
    let sandbox: ReturnType<typeof makeSandbox>;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('(a) an entry for a path excluded by excludedOperations (not rendered, file still on disk) survives unchanged', () => {
      touch(sandbox.cwd, 'backend/src/@app/o-auth/access-token/application/create/o-auth-create-access-token.handler.ts');
      const previous: LockFile[] = [
        {
          integrity: 'sha1:untouched',
          path: 'backend/src/@app/o-auth/access-token/application/create/o-auth-create-access-token.handler.ts',
        },
      ];
      const rendered: LockFile[] = [];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal(previous);
    });

    it('(b) an entry for a bounded-context file only patched in place (o-auth.seed.ts) survives', () => {
      touch(sandbox.cwd, 'backend/src/@app/o-auth/o-auth.seed.ts');
      const previous: LockFile[] = [
        { integrity: 'sha1:seed-hash', path: 'backend/src/@app/o-auth/o-auth.seed.ts' },
      ];
      const rendered: LockFile[] = [];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal(previous);
    });

    it('(c) an entry for a rendered file is refreshed with the new hash', () => {
      touch(sandbox.cwd, 'backend/src/@app/o-auth/access-token/access-token.field-schema.ts');
      const previous: LockFile[] = [
        { integrity: 'sha1:old-hash', path: 'backend/src/@app/o-auth/access-token/access-token.field-schema.ts' },
      ];
      const rendered: LockFile[] = [
        { integrity: 'sha1:new-hash', path: 'backend/src/@app/o-auth/access-token/access-token.field-schema.ts' },
      ];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal(rendered);
    });

    it('(d) an entry whose file no longer exists on disk is dropped', () => {
      // Deliberately NOT touched — the file was renamed/deleted since the lock was written.
      const previous: LockFile[] = [
        { integrity: 'sha1:stale', path: 'backend/src/@app/o-auth/access-token/deleted-file.ts' },
      ];
      const rendered: LockFile[] = [];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal([]);
    });

    it('a brand-new rendered entry with no previous counterpart is added', () => {
      const previous: LockFile[] = [];
      const rendered: LockFile[] = [
        { integrity: 'sha1:brand-new', path: 'backend/src/@app/o-auth/access-token/new-file.ts' },
      ];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal(rendered);
    });

    it('mixes all four cases in one run without cross-contamination', () => {
      touch(sandbox.cwd, 'excluded.ts');
      touch(sandbox.cwd, 'refreshed.ts');
      const previous: LockFile[] = [
        { integrity: 'sha1:excluded', path: 'excluded.ts' },
        { integrity: 'sha1:old', path: 'refreshed.ts' },
        { integrity: 'sha1:gone', path: 'deleted.ts' },
      ];
      const rendered: LockFile[] = [
        { integrity: 'sha1:new', path: 'refreshed.ts' },
        { integrity: 'sha1:brand-new', path: 'new-file.ts' },
      ];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.have.deep.members([
        { integrity: 'sha1:excluded', path: 'excluded.ts' },
        { integrity: 'sha1:new', path: 'refreshed.ts' },
        { integrity: 'sha1:brand-new', path: 'new-file.ts' },
      ]);
      expect(merged).to.have.length(3);
    });
  });

  describe('saveLockFiles + loadLockFiles round-trip', () => {
    let sandbox: ReturnType<typeof makeSandbox>;

    beforeEach(() => {
      sandbox = makeSandbox();
    });

    afterEach(() => {
      sandbox.cleanup();
    });

    it('persists the MERGED array, not just the rendered one', () => {
      touch(sandbox.cwd, 'backend/src/@app/o-auth/o-auth.seed.ts');
      fs.mkdirSync(path.join(sandbox.cwd, 'cliter', 'o-auth', '.locks', 'back'), { recursive: true });
      fs.writeFileSync(
        path.join(sandbox.cwd, 'cliter', 'o-auth', '.locks', 'back', 'access-token.lock.json'),
        JSON.stringify({
          files: [{ integrity: 'sha1:seed-hash', path: 'backend/src/@app/o-auth/o-auth.seed.ts' }],
          version: 1,
        }),
        'utf8',
      );

      const previous = loadLockFiles('o-auth', 'access-token', 'back', sandbox.cwd);
      const rendered: LockFile[] = [
        { integrity: 'sha1:new', path: 'backend/src/@app/o-auth/access-token/access-token.field-schema.ts' },
      ];

      saveLockFiles('o-auth', 'access-token', previous, rendered, 'back', sandbox.cwd);

      const reloaded = loadLockFiles('o-auth', 'access-token', 'back', sandbox.cwd);
      expect(reloaded).to.have.deep.members([
        { integrity: 'sha1:seed-hash', path: 'backend/src/@app/o-auth/o-auth.seed.ts' },
        { integrity: 'sha1:new', path: 'backend/src/@app/o-auth/access-token/access-token.field-schema.ts' },
      ]);
    });
  });

  // Task 11.5: the seam where Defect G (lock merge) meets section 4 (the
  // `ignored file` sentinel every CodeWriter patcher now honours). An ignored
  // `<bc>.seed.ts` is skipped by `addSeedPermissions` — reported as ignored,
  // never as patched — and its PRE-EXISTING lock entry must survive the merge
  // unchanged, exactly like any other "not rendered this run" path.
  describe('lock merge x ignored-file sentinel (task 11.5)', () => {
    let sandbox: ReturnType<typeof makeSandbox>;
    let originalCwd: string;

    beforeEach(() => {
      sandbox = makeSandbox();
      originalCwd = process.cwd();
      fs.mkdirSync(path.join(sandbox.cwd, 'backend'), { recursive: true });
      fs.writeFileSync(
        path.join(sandbox.cwd, 'backend', 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
        }),
        'utf8',
      );
      process.chdir(sandbox.cwd);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      sandbox.cleanup();
    });

    it('a seed.ts marked "// ignored file" is skipped (reported as ignored, not patched) AND its lock entry survives the merge', () => {
      const seedPath = 'backend/src/@app/o-auth/o-auth.seed.ts';
      touch(sandbox.cwd, seedPath);
      fs.writeFileSync(
        path.join(sandbox.cwd, seedPath),
        [
          '// ignored file',
          "export const boundedContexts = [{ id: '00000000-0000-0000-0000-000000000000' }];",
          'export const permissions = [];',
        ].join('\n'),
        'utf8',
      );

      const writer = new CodeWriter({
        aggregateName: 'OAuthAccessToken',
        apiDirectory: '@api',
        appDirectory: '@app',
        boundedContextName: 'o-auth',
        hasI18n: false,
        moduleName: 'access-token',
        moduleNames: 'access-tokens',
        srcDirectory: 'backend/src',
        verbose: false,
      });
      writer.addSeedPermissions();

      // process.chdir() resolves symlinks (e.g. macOS /var -> /private/var),
      // so re-derive the expected absolute path from the CURRENT cwd rather
      // than the pre-chdir sandbox.cwd string.
      const expectedAbsoluteSeedPath = path.join(process.cwd(), seedPath);
      expect(writer.getIgnoredFilePaths()).to.include(expectedAbsoluteSeedPath);
      expect(writer.getPatchedFilePaths()).to.not.include(expectedAbsoluteSeedPath);

      // Not rendered this run (addSeedPermissions never pushes to lockFiles),
      // but still on disk (ignored, not deleted) — the merge must preserve it.
      const previous: LockFile[] = [{ integrity: 'sha1:seed-hash', path: seedPath }];
      const merged = mergeLockFiles(previous, [], sandbox.cwd);

      expect(merged).to.deep.equal(previous);
    });
  });
});
