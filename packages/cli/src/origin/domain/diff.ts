/**
 * Unified-diff helper. Pure synchronous function over node:fs + npm `diff`.
 * Does NOT spawn a subprocess to call git or system diff — the output is
 * generated in-process for cross-platform consistency.
 */

import { createTwoFilesPatch } from 'diff';
import * as fs from 'node:fs';
import path from 'node:path';

import { toOriginPath } from './origin-file.ts';

export function unifiedDiff(currentPath: string): string {
  const originPath = toOriginPath(currentPath);
  if (!fs.existsSync(originPath) || !fs.existsSync(currentPath)) return '';

  const current = fs.readFileSync(currentPath, 'utf8');
  const origin = fs.readFileSync(originPath, 'utf8');

  // Header labels are normalized to POSIX separators. `diff` quotes and
  // backslash-escapes any header label containing `\` (mirroring git's own
  // diff-header quoting for special characters) — on Windows the raw,
  // backslash-separated path would therefore never appear verbatim in the
  // patch, breaking the "cross-platform consistency" goal above.
  const currentLabel = currentPath.split(path.sep).join('/');
  const originLabel = originPath.split(path.sep).join('/');

  // "old" = the user's modified file on disk; "new" = the codegen proposal
  // sitting in .origin. The diff therefore reads as "what would change if I
  // accept the proposal" — additions (+) come from the proposal, deletions
  // (-) come from the user's current state.
  return createTwoFilesPatch(currentLabel, originLabel, current, origin);
}
