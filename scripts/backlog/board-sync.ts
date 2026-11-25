/**
 * board-sync.ts — synchronizes the main checkout's `main` with `origin/main` at the start of every
 * pass: commit pending board changes, fetch, rebase, push.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Every pass synchronizes the board with the
 * remote before loading it". Pure over an injected git collaborator, so every branch is
 * unit-tested without a repository (`board-sync.test.ts`); `dispatch.ts` binds the real one.
 *
 * Why the rebase cannot normally conflict: every task file has one writer (the machine of its
 * assignee) and the graph holder is written only in CI. A conflict therefore means a person edited
 * another developer's task by hand: the pass aborts the rebase, names the paths and stops. There is
 * deliberately no `--autostash` and no automatic resolution — a dirty tracked file in the main
 * checkout is a visible refusal, not something to hide and restore behind the person's back.
 */
import { buildBoardCommitMessage } from './maintenance.js';

/** Total push attempts per pass: the first, plus the retries after a rejection. */
export const BOARD_SYNC_MAX_ATTEMPTS = 3;

export type RebaseResult =
  | { kind: 'ok' }
  | { kind: 'conflict'; paths: string[] }
  | { kind: 'error'; message: string };

export type PushResult =
  | { kind: 'ok' }
  /** Non-fast-forward: another clone pushed first. The only push failure worth a retry. */
  | { kind: 'rejected' }
  | { kind: 'error'; message: string };

export interface BoardSyncGit {
  currentBranch(): string;
  hasPendingBacklogChanges(): boolean;
  /** Commits `.backlog/**` only, bypassing hooks — `dispatch.ts`'s existing `commitBacklogChanges`. */
  commitBacklogChanges(message: string): void;
  /** `git fetch origin --prune`; throws on failure. */
  fetch(): void;
  /** `git rebase origin/main`; a failure is a conflict (with its paths) or any other error. */
  rebase(): RebaseResult;
  abortRebase(): void;
  /** `git push origin main`. */
  push(): PushResult;
}

export type BoardSyncFailureReason =
  | 'not-on-main'
  | 'commit-failed'
  | 'fetch-failed'
  | 'rebase-conflict'
  | 'rebase-failed'
  | 'push-rejected-exhausted'
  | 'push-failed';

export type BoardSyncResult =
  | { kind: 'synced'; attempts: number }
  | { kind: 'failed'; reason: BoardSyncFailureReason; message: string };

// Same message the maintenance commit uses for a pass with no transitions: a pending change found
// here was made outside a pass (a person's `backlog task edit`), so no transition names it.
const SYNC_COMMIT_MESSAGE = buildBoardCommitMessage([]);

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * Runs one synchronization. A failure carries its cause and message; the caller reports it and skips
 * task selection for the pass (it never throws).
 */
export function syncBoard(git: BoardSyncGit): BoardSyncResult {
  const branch = git.currentBranch();
  // A rebase of any other branch onto `origin/main` would rewrite a person's work.
  if (branch !== 'main') {
    return {
      kind: 'failed',
      reason: 'not-on-main',
      message: `the main checkout has "${branch}" checked out, not main; the board was not synchronized`,
    };
  }

  if (git.hasPendingBacklogChanges()) {
    try {
      git.commitBacklogChanges(SYNC_COMMIT_MESSAGE);
    } catch (error) {
      return { kind: 'failed', reason: 'commit-failed', message: describeError(error) };
    }
  }

  for (let attempt = 1; attempt <= BOARD_SYNC_MAX_ATTEMPTS; attempt += 1) {
    try {
      git.fetch();
    } catch (error) {
      return { kind: 'failed', reason: 'fetch-failed', message: describeError(error) };
    }

    const rebase = git.rebase();
    if (rebase.kind === 'conflict') {
      git.abortRebase();
      return {
        kind: 'failed',
        reason: 'rebase-conflict',
        message:
          `rebasing main onto origin/main conflicted in: ${rebase.paths.join(', ')}. ` +
          'The rebase was aborted and the local commits are intact; a person edited a task of ' +
          'another developer by hand, and has to resolve it.',
      };
    }
    if (rebase.kind === 'error') {
      return { kind: 'failed', reason: 'rebase-failed', message: rebase.message };
    }

    const push = git.push();
    if (push.kind === 'ok') {
      return { kind: 'synced', attempts: attempt };
    }
    if (push.kind === 'error') {
      return { kind: 'failed', reason: 'push-failed', message: push.message };
    }
    // `rejected`: another clone pushed between our fetch and our push; fetch and rebase again.
  }

  return {
    kind: 'failed',
    reason: 'push-rejected-exhausted',
    message: `the push to origin/main was rejected ${BOARD_SYNC_MAX_ATTEMPTS} times in a row; the next pass tries again`,
  };
}
