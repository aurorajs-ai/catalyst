/** Helpers shared by the scaffold tests: fixture template trees and real git repositories. */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { join } from 'node:path';

/** Writes `files` (relative path -> content) under `root`, creating parent directories. */
export function writeTree(root: string, files: Record<string, string>): void {
  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = join(root, relativePath);
    fs.mkdirSync(join(filePath, '..'), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
}

/** Runs git in `cwd` with a fixed identity, so no test depends on the machine's git config. */
export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_AUTHOR_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
    },
  }).trim();
}
