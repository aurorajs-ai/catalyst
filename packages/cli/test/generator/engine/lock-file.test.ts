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

    // Judgment Day round 1 (Security LOW, hardening): `mergeLockFiles` joined
    // `previous.path`/`rendered.path` straight into `path.join(cwd, ...)`
    // with no containment check. A lock.json entry (hand-edited, or from a
    // future untrusted import/merge feature) carrying a `../` traversal or
    // an absolute path would resolve OUTSIDE the project; if that path
    // happens to exist, the entry survived into the merged lock untouched —
    // a lock the rest of the pipeline (isFileUnmodified, `.origin` decisions)
    // treats as authoritative for a path the generator does not own.
    it('(security) a previous entry whose path traverses OUTSIDE cwd to a REAL file is dropped, not merged', () => {
      // A second, unrelated sandbox — a real file that genuinely exists, so
      // the assertion exercises the actual `existsSync(path.join(cwd, ...))`
      // gate rather than happening to pass because a guessed path doesn't
      // exist in this environment (tmpdir depth varies by OS/CI).
      const outsideSandbox = makeSandbox();
      touch(outsideSandbox.cwd, 'secret.txt');
      const escapingRelativePath = path
        .relative(sandbox.cwd, path.join(outsideSandbox.cwd, 'secret.txt'))
        .split(path.sep)
        .join('/');

      try {
        const previous: LockFile[] = [
          { integrity: 'sha1:escape', path: escapingRelativePath },
        ];
        const rendered: LockFile[] = [];

        const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

        expect(merged).to.deep.equal([]);
      } finally {
        outsideSandbox.cleanup();
      }
    });

    it('(security) a previous entry with an absolute path is dropped, not merged (categorical rule, not an existsSync accident)', () => {
      const previous: LockFile[] = [
        { integrity: 'sha1:escape', path: '/etc/passwd' },
      ];
      const rendered: LockFile[] = [];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal([]);
    });

    it('(security) a RENDERED entry whose path escapes cwd is also dropped, not merged', () => {
      const previous: LockFile[] = [];
      const rendered: LockFile[] = [
        { integrity: 'sha1:escape', path: '../outside-project.ts' },
      ];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal([]);
    });

    it('(security complementary) a normal relative path nested under cwd is unaffected by the containment check', () => {
      touch(sandbox.cwd, 'backend/src/@app/iam/iam.seed.ts');
      const previous: LockFile[] = [
        { integrity: 'sha1:fine', path: 'backend/src/@app/iam/iam.seed.ts' },
      ];
      const rendered: LockFile[] = [];

      const merged = mergeLockFiles(previous, rendered, sandbox.cwd);

      expect(merged).to.deep.equal(previous);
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
      fs.mkdirSync(path.join(sandbox.cwd, 'blueprint', 'o-auth', '.locks', 'back'), { recursive: true });
      fs.writeFileSync(
        path.join(sandbox.cwd, 'blueprint', 'o-auth', '.locks', 'back', 'access-token.lock.json'),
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

  // Task 11.5 (amended, Judgment Day rounds 1 and 2): the seam where
  // Defect G (lock merge) meets section 4's `ignored file` sentinel — AND
  // the REQUIRED-APPEND hard-stop rule. `<bc>.seed.ts` is one of the seven
  // required-append targets: the module cannot function without its
  // permission block, so `addSeedPermissions` does not silently skip an
  // ignored seed WHOSE BLOCK IS MISSING — it THROWS, naming the file and the
  // remedy. (Round 2, finding 1: an ignored seed whose block is already
  // present is a silent no-op; that half of the contract is pinned, for all
  // seven targets, in `code-writer-required-append-ordering.test.ts`.) The
  // "not rendered but still on disk → preserved" merge guarantee this task
  // originally demonstrated on `addSeedPermissions` now applies only to the
  // FULL-REWRITE patchers (routes, navigation, icons, translations, …) —
  // already pinned end-to-end in
  // `code-writer-ignored-file-and-mutation-log.test.ts`'s case (a) — so this
  // test pins the throw contract instead.
  describe('required-append hard stop x ignored-file sentinel (task 11.5, amended)', () => {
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

    it('a seed.ts marked "// ignored file" makes addSeedPermissions THROW, naming the file and the remedy — never a silent skip', async () => {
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
        packageOwnedBoundedContexts: new Map(),
        srcDirectory: 'backend/src',
        verbose: false,
      });

      let caught: unknown;
      try {
        await writer.addSeedPermissions();
      } catch (error) {
        caught = error;
      }

      expect(caught).to.be.instanceOf(Error);
      const { message } = caught as Error;
      expect(message).to.contain(seedPath);
      expect(message).to.contain('REQUIRED-APPEND');
      expect(message).to.match(/delete the "\/\/ ignored file" marker line/);
      // Round 2, finding 7: the message must NOT promise a safety net this
      // file does not have. `<bc>.seed.ts` is in `AVOID_OVERWRITING_FILES`,
      // so `handleExistingFile` is never reached for it and it can never
      // produce an `.origin` — an operator told otherwise would remove the
      // marker expecting a proposal to review, and get none.
      expect(message).to.not.contain('protected by .origin');

      // The run never reached the point of recording anything — neither
      // ignored (that reporting is for the skip-and-continue full-rewrite
      // patchers) nor patched.
      expect(writer.getIgnoredFilePaths()).to.deep.equal([]);
      expect(writer.getPatchedFilePaths()).to.deep.equal([]);
    });

    it('(complementary) a NOT-ignored seed.ts still gets its permission block appended normally', async () => {
      const seedPath = 'backend/src/@app/o-auth/o-auth.seed.ts';
      touch(sandbox.cwd, seedPath);
      fs.writeFileSync(
        path.join(sandbox.cwd, seedPath),
        [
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
        packageOwnedBoundedContexts: new Map(),
        srcDirectory: 'backend/src',
        verbose: false,
      });

      await writer.addSeedPermissions();

      const written = fs.readFileSync(path.join(sandbox.cwd, seedPath), 'utf8');
      expect(written).to.contain("'oAuth.accessToken.access'");
    });
  });
});
