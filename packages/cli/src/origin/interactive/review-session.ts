/**
 * Shared interactive `.origin` walk-through. This is the single
 * implementation of the review loop; both `catalyst origin review` and
 * `catalyst generate`'s interactive mode delegate to `runReviewSession`.
 *
 * Action logic lives in the domain (`acceptOrigin`/`rejectOrigin`/
 * `ignoreOrigin`). This module owns only the orchestration plus the I/O
 * concerns (prompts, the `code --diff` viewer, log formatting), which are
 * injectable via `ReviewSessionIo` so the loop is testable without driving
 * real prompts. These I/O concerns MUST NOT bleed into the domain.
 */

import select from '@inquirer/select';
import chalk from 'chalk';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import path from 'node:path';

import {
  acceptOrigin,
  ignoreOrigin,
  rejectOrigin,
} from '../domain/actions.ts';
import { type OriginEntry } from '../domain/origin-file.ts';

export type ReviewAction = 'accept' | 'finish' | 'go-back' | 'ignore' | 'reject';

/**
 * The injectable I/O seam. The default implementation uses `@inquirer/select`
 * for prompts and `code --diff` for the diff view; tests inject a stub.
 */
export interface ReviewSessionIo {
  log(message: string): void;
  openDiff(entry: OriginEntry): void;
  selectAction(): Promise<ReviewAction>;
  selectFile(entries: OriginEntry[]): Promise<OriginEntry | undefined>;
}

/**
 * Walk the user through the given `.origin` entries. The entry set is scoped
 * by the caller: `origin review` passes the full cwd discovery, `generate`
 * passes only the files its run produced. "Remaining" is refreshed by
 * checking which `.origin` files still exist on disk after each action — an
 * entry is done when its `.origin` is gone — so the loop never re-scans cwd.
 */
export async function runReviewSession(
  entries: OriginEntry[],
  io: ReviewSessionIo = createDefaultReviewSessionIo(),
): Promise<void> {
  let remaining = entries.filter((entry) => stillPending(entry));
  if (remaining.length === 0) return;

  while (remaining.length > 0) {
    // eslint-disable-next-line no-await-in-loop
    const selected = await io.selectFile(remaining);
    if (!selected) return;

    io.openDiff(selected);

    // eslint-disable-next-line no-await-in-loop
    const action = await io.selectAction();

    if (action === 'finish') return;

    if (action !== 'go-back') {
      io.log(applyAction(action, selected));
    }

    // Re-derive from the scoped set: an entry is done once its `.origin` is
    // gone (accept renames it away; reject/ignore delete it). 'go-back' keeps
    // the entry, so the list is unchanged on that branch.
    remaining = remaining.filter((entry) => stillPending(entry));
  }

  io.log('All origin files processed.');
}

function applyAction(
  action: 'accept' | 'ignore' | 'reject',
  entry: OriginEntry,
): string {
  switch (action) {
    case 'accept': {
      const result = acceptOrigin(entry.current);
      return `${chalk.green('[ACCEPTED]')} ${result.path}${
        result.status === 'noop' ? chalk.dim(' (noop)') : ''
      }`;
    }

    case 'ignore': {
      const result = ignoreOrigin(entry.current);
      return `${chalk.cyan('[IGNORED]')} ${result.path}${
        result.status === 'noop' ? chalk.dim(' (noop)') : ''
      }`;
    }

    case 'reject': {
      const result = rejectOrigin(entry.current);
      return `${chalk.yellow('[REJECTED]')} ${result.path}${
        result.status === 'noop' ? chalk.dim(' (noop)') : ''
      }`;
    }
  }
}

function stillPending(entry: OriginEntry): boolean {
  return fs.existsSync(entry.origin);
}

/**
 * Default I/O: inquirer prompts + VS Code diff. `log` defaults to stdout but
 * callers (oclif commands) inject `this.log` to route through oclif output.
 */
export function createDefaultReviewSessionIo(
  log: (message: string) => void = (message) => {
     
    console.log(message);
  },
): ReviewSessionIo {
  return {
    log,
    openDiff: openDiffInVsCode,
    selectAction,
    selectFile,
  };
}

async function selectFile(
  entries: OriginEntry[],
): Promise<OriginEntry | undefined> {
  if (entries.length === 0) return undefined;

  return select<OriginEntry>({
    choices: entries.map((entry) => ({ name: entry.current, value: entry })),
    message: 'Select file to review:',
  });
}

async function selectAction(): Promise<ReviewAction> {
  return select<ReviewAction>({
    choices: [
      { name: 'Reject (keep my current file as-is)', value: 'reject' },
      { name: 'Accept (adopt the codegen proposal)', value: 'accept' },
      {
        name: 'Ignore (keep mine + mark file as ignored on future regens)',
        value: 'ignore',
      },
      { name: 'Go back to file selection', value: 'go-back' },
      { name: 'Finish review', value: 'finish' },
    ],
    message: 'Select an action:',
  });
}

function openDiffInVsCode(entry: OriginEntry): void {
  const absCurrent = path.resolve(entry.current);
  const absOrigin = path.resolve(entry.origin);
  try {
    // Order matters: `code --diff <left> <right>` puts the first path on the
    // left (source of changes) and the second on the right (editable
    // destination). Reviewing means importing pieces of the codegen proposal
    // (`.origin`) into the user's file, so `.origin` goes left and the
    // current file goes right — that way the inline arrows move chunks from
    // proposal → current file, not the other way around.
    execFileSync('code', ['--diff', absOrigin, absCurrent], {
      stdio: 'ignore',
    });
  } catch {
    // VS Code not on PATH — silently continue. The user can still pick an
    // action without the side-by-side diff.
  }
}
