/**
 * board-cli.ts — which versions of the `backlog` CLI this dispatcher works with.
 *
 * Checked with `backlog --version`, before any project command: a CLI of another major version may
 * convert the board data on its first one, so the schema check of `task-view.ts` would come too late.
 */
import { execFileSync } from 'node:child_process';

/** 2.1 or a later 2.x. */
const SUPPORTED_VERSION = /^2\.[1-9]\d*\./;

const VERSION_TIMEOUT_MS = 10_000;

export function readBoardCliVersion(): string {
  return execFileSync('backlog', ['--version'], { encoding: 'utf8', timeout: VERSION_TIMEOUT_MS });
}

/** Why the installed CLI cannot be used, or `null` when it can. */
export function unsupportedBoardCli(
  readVersion: () => string = readBoardCliVersion,
): string | null {
  const needed = 'the dispatcher needs Backlog.md 2.1 or a later 2.x';
  try {
    const version = readVersion();
    return SUPPORTED_VERSION.test(version)
      ? null
      : `\`backlog --version\` answered "${version.trim()}"; ${needed} (see "Updating Backlog.md" in scripts/backlog/README.md).`;
  } catch (error) {
    return `\`backlog --version\` failed; ${needed}: ${String(error)}`;
  }
}
