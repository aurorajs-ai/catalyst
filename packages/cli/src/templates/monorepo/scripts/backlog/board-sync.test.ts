/**
 * TDD spec for `scripts/backlog/board-sync.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/board-sync.test.ts`
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Every pass synchronizes the board with the
 * remote before loading it". The git collaborator is injected and records every call, so each
 * branch (order, retry bound, conflict abort, refusal off `main`) is asserted without a repository.
 * The two-clones measurement against a real bare remote is task 9.1, not this suite.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BOARD_SYNC_MAX_ATTEMPTS,
  syncBoard,
  type BoardSyncGit,
  type PushResult,
  type RebaseResult,
} from './board-sync.js';

interface Script {
  branch?: string;
  pending?: boolean;
  commitThrows?: string;
  fetchThrows?: string;
  rebase?: RebaseResult[];
  push?: PushResult[];
}

function fakeGit(script: Script = {}): { git: BoardSyncGit; calls: string[] } {
  const calls: string[] = [];
  const rebases = [...(script.rebase ?? [])];
  const pushes = [...(script.push ?? [])];
  const git: BoardSyncGit = {
    currentBranch: () => {
      calls.push('currentBranch');
      return script.branch ?? 'main';
    },
    hasPendingBacklogChanges: () => {
      calls.push('hasPending');
      return script.pending ?? false;
    },
    commitBacklogChanges: (message) => {
      calls.push(`commit(${message})`);
      if (script.commitThrows) throw new Error(script.commitThrows);
    },
    fetch: () => {
      calls.push('fetch');
      if (script.fetchThrows) throw new Error(script.fetchThrows);
    },
    rebase: () => {
      calls.push('rebase');
      return rebases.shift() ?? { kind: 'ok' };
    },
    abortRebase: () => {
      calls.push('abortRebase');
    },
    push: () => {
      calls.push('push');
      return pushes.shift() ?? { kind: 'ok' };
    },
  };
  return { git, calls };
}

const without = (calls: string[], ...names: string[]): string[] =>
  calls.filter((call) => !names.includes(call));

describe('syncBoard', () => {
  it('refuses to touch anything when the main checkout is not on main', () => {
    const { git, calls } = fakeGit({ branch: 'task/T-9' });

    const result = syncBoard(git);

    assert.equal(result.kind, 'failed');
    assert.equal(result.kind === 'failed' && result.reason, 'not-on-main');
    assert.match(result.kind === 'failed' ? result.message : '', /task\/T-9/);
    assert.deepEqual(calls, ['currentBranch'], 'no commit, fetch, rebase or push off main');
  });

  it('commits pending board changes, then fetches, rebases and pushes, in that order', () => {
    const { git, calls } = fakeGit({ pending: true });

    const result = syncBoard(git);

    assert.deepEqual(result, { kind: 'synced', attempts: 1 });
    assert.deepEqual(without(calls, 'currentBranch', 'hasPending'), [
      'commit(chore(backlog): sync board state (housekeeping))',
      'fetch',
      'rebase',
      'push',
    ]);
  });

  it('with nothing pending still fetches, rebases and pushes, and commits nothing', () => {
    const { git, calls } = fakeGit({ pending: false });

    const result = syncBoard(git);

    assert.equal(result.kind, 'synced');
    assert.deepEqual(without(calls, 'currentBranch', 'hasPending'), ['fetch', 'rebase', 'push']);
  });

  it('rebases and pushes again when the push is rejected because another clone pushed first', () => {
    const { git, calls } = fakeGit({ push: [{ kind: 'rejected' }, { kind: 'ok' }] });

    const result = syncBoard(git);

    assert.deepEqual(result, { kind: 'synced', attempts: 2 });
    assert.deepEqual(without(calls, 'currentBranch', 'hasPending'), [
      'fetch',
      'rebase',
      'push',
      'fetch',
      'rebase',
      'push',
    ]);
  });

  it('gives up after the bound when every push is rejected, and says so', () => {
    const { git, calls } = fakeGit({
      push: Array.from({ length: BOARD_SYNC_MAX_ATTEMPTS + 2 }, () => ({ kind: 'rejected' as const })),
    });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'push-rejected-exhausted');
    assert.equal(calls.filter((call) => call === 'push').length, BOARD_SYNC_MAX_ATTEMPTS);
    assert.equal(BOARD_SYNC_MAX_ATTEMPTS, 3);
  });

  it('aborts a conflicting rebase, reports the paths, and neither pushes nor retries', () => {
    const { git, calls } = fakeGit({
      rebase: [{ kind: 'conflict', paths: ['.backlog/tasks/T-1 - a.md', '.backlog/tasks/T-2 - b.md'] }],
    });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'rebase-conflict');
    assert.match(result.kind === 'failed' ? result.message : '', /T-1 - a\.md/);
    assert.match(result.kind === 'failed' ? result.message : '', /T-2 - b\.md/);
    assert.deepEqual(without(calls, 'currentBranch', 'hasPending'), ['fetch', 'rebase', 'abortRebase']);
  });

  it('reports a rebase that failed without a conflict (a dirty tracked file) and does not abort', () => {
    const { git, calls } = fakeGit({
      rebase: [{ kind: 'error', message: 'cannot rebase: You have unstaged changes.' }],
    });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'rebase-failed');
    assert.match(result.kind === 'failed' ? result.message : '', /unstaged changes/);
    assert.ok(!calls.includes('abortRebase'), 'there is no rebase in progress to abort');
    assert.ok(!calls.includes('push'));
  });

  it('reports any other push error at once, without retrying', () => {
    const { git, calls } = fakeGit({
      push: [{ kind: 'error', message: 'remote: Permission denied' }],
    });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'push-failed');
    assert.match(result.kind === 'failed' ? result.message : '', /Permission denied/);
    assert.equal(calls.filter((call) => call === 'push').length, 1);
  });

  it('reports a failed fetch and neither rebases nor pushes', () => {
    const { git, calls } = fakeGit({ fetchThrows: 'ssh: connect to host github.com timed out' });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'fetch-failed');
    assert.match(result.kind === 'failed' ? result.message : '', /timed out/);
    assert.ok(!calls.includes('rebase') && !calls.includes('push'));
  });

  it('reports a failed board commit and stops before the fetch', () => {
    const { git, calls } = fakeGit({ pending: true, commitThrows: 'index.lock exists' });

    const result = syncBoard(git);

    assert.equal(result.kind === 'failed' && result.reason, 'commit-failed');
    assert.match(result.kind === 'failed' ? result.message : '', /index\.lock/);
    assert.ok(!calls.includes('fetch'));
  });
});
