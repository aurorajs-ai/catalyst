/**
 * Behavior contract for `resolveRepoRoot` — runs against the REAL function
 * exported from `./lint-barrels.ts` (no re-implementation), so a regression in
 * the root-resolution rule makes this test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) through `tsx` for the TS
 * source — the same lightweight pattern as `architecture-checkpoint.test.ts`.
 * Invoke via `pnpm test:hooks`.
 *
 * Why this exists: the hook anchors its whole analysis on `repoRoot` —
 * `unitOf()` classifies a file by checking its path starts with
 * `<repoRoot>/backend/src`, and the tsconfig aliases are read from
 * `<repoRoot>/backend/tsconfig.json`. Taking that root from
 * `CLAUDE_PROJECT_DIR` breaks inside a git worktree: the variable points at the
 * checkout where the session started, while the edited file lives somewhere
 * else entirely.
 *
 * The failure is a FALSE NEGATIVE, not a false alarm: nothing matches,
 * `unitOf()` returns `undefined`, and the hook emits no finding at all — it
 * silently approves every file it is handed. Measured on
 * `frontend/src/app/domains/admin/apps/tools/tools.routes.ts`: 30 findings with
 * the correct root, 0 with the main checkout's.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { resolveRepoRoot } from './lint-barrels.ts';

let tmpRoot: string;
let worktreeRoot: string;
let sessionRoot: string;
let governedFile: string;

before(() => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'lint-barrels-root-'));

  // A worktree checkout: carries the root marker and a governed source file.
  worktreeRoot = join(tmpRoot, 'worktrees', 'some-branch');
  mkdirSync(join(worktreeRoot, 'cliter'), { recursive: true });
  writeFileSync(join(worktreeRoot, 'cliter', 'harness-rules-index.json'), '{"byId":{}}');
  const governedDir = join(worktreeRoot, 'backend', 'src', '@app', 'iam', 'user');
  mkdirSync(governedDir, { recursive: true });
  governedFile = join(governedDir, 'iam-user.service.ts');
  writeFileSync(governedFile, 'export class IamUserService {}');

  // The checkout the session started from — a DIFFERENT directory, which is
  // what CLAUDE_PROJECT_DIR would point at.
  sessionRoot = join(tmpRoot, 'main-checkout');
  mkdirSync(join(sessionRoot, 'cliter'), { recursive: true });
  writeFileSync(join(sessionRoot, 'cliter', 'harness-rules-index.json'), '{"byId":{}}');
});

after(() => {
  rmSync(tmpRoot, { recursive: true, force: true });
});

describe('resolveRepoRoot', () => {
  it('resolves the root from the edited file, not from CLAUDE_PROJECT_DIR', () => {
    assert.equal(resolveRepoRoot(governedFile, sessionRoot), worktreeRoot);
  });

  it('resolves the same root when the file sits directly under the marker directory', () => {
    const shallow = join(worktreeRoot, 'backend', 'src', '@api', 'thing.ts');
    mkdirSync(join(worktreeRoot, 'backend', 'src', '@api'), { recursive: true });
    writeFileSync(shallow, 'export const thing = 1;');
    assert.equal(resolveRepoRoot(shallow, sessionRoot), worktreeRoot);
  });

  it('falls back to the given default when no marker is found above the file', () => {
    const orphanDir = join(tmpRoot, 'orphan', 'nested');
    mkdirSync(orphanDir, { recursive: true });
    const orphan = join(orphanDir, 'stray.ts');
    writeFileSync(orphan, 'export const stray = 1;');
    assert.equal(resolveRepoRoot(orphan, sessionRoot), sessionRoot);
  });
});
