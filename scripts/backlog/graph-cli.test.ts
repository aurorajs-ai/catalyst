/**
 * TDD spec for `scripts/backlog/graph-cli.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/graph-cli.test.ts`
 *
 * `runGraphCli`'s own behaviour (argv gate, incomplete-board warning, effect dispatch, exit codes)
 * is covered in `graph.test.ts` over injected effects — this file covers only what graph-cli.ts
 * itself adds: resolving the main checkout from `BACKLOG_CWD` or `git rev-parse --git-common-dir`.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveMainCheckoutPath } from './graph-cli.js';

describe('resolveMainCheckoutPath', () => {
  it('honors BACKLOG_CWD first, never calling git at all', () => {
    const path = resolveMainCheckoutPath({
      env: { BACKLOG_CWD: '/repo' },
      cwd: '/repo/.claude/worktrees/task+T-113',
      gitCommonDir: () => {
        throw new Error('must not be called when BACKLOG_CWD is set');
      },
    });
    assert.equal(path, '/repo');
  });

  it('resolves the main checkout from an ABSOLUTE git-common-dir, as printed from a worktree', () => {
    const path = resolveMainCheckoutPath({
      env: {},
      cwd: '/repo/.claude/worktrees/task+T-113',
      gitCommonDir: () => '/repo/.git\n',
    });
    assert.equal(path, '/repo');
  });

  it('resolves the main checkout from a RELATIVE git-common-dir, as printed from the main checkout itself', () => {
    const path = resolveMainCheckoutPath({
      env: {},
      cwd: '/repo',
      gitCommonDir: () => '.git\n',
    });
    assert.equal(path, '/repo');
  });
});
