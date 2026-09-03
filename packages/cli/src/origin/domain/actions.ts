/**
 * Origin-file actions: accept, reject, ignore. Pure synchronous functions
 * over node:fs. No UI, no prompts, no logging. Each function is idempotent
 * on missing `.origin` (returns `noop`). On POSIX `accept` is atomic via
 * fs.renameSync; on Windows it falls back to unlink + rename with a
 * documented non-atomic window.
 */

import * as fs from 'node:fs';
import path from 'node:path';

import { toOriginPath } from './origin-file.js';

export interface ActionResult {
  path: string;
  reason?: string;
  status: 'applied' | 'noop';
}

const IGNORED_MARKERS: Record<string, string> = {
  '.graphql': '# ignored file',
  '.htm': '<!-- ignored file -->',
  '.html': '<!-- ignored file -->',
};
const DEFAULT_IGNORED_MARKER = '// ignored file';

/**
 * Exported for `test/origin/domain/ignored-marker-hash-round-trip.test.ts`
 * (Judgment Day round 1, Security LOW): this literal is the ONLY source of
 * truth for what `catalyst origin ignore` writes; `generator/domain/config.ts`'s
 * `FILE_TAGS` independently hardcodes the SHA-1 of each variant, consumed by
 * `isFileContentIgnored`. The two are two hand-kept copies of the same fact —
 * changing the marker text here without updating the matching hash there
 * would make `catalyst origin ignore` write a marker the generator no longer
 * recognizes, silently failing the whole opt-out (fails OPEN: the file goes
 * back to being overwritten with no error). The round-trip test re-derives
 * the hash from THIS function so it fails loudly the moment the two drift.
 */
export function getIgnoredMarker(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return IGNORED_MARKERS[ext] ?? DEFAULT_IGNORED_MARKER;
}

export function acceptOrigin(currentPath: string): ActionResult {
  const originPath = toOriginPath(currentPath);
  if (!fs.existsSync(originPath)) {
    return { path: currentPath, reason: 'no origin file', status: 'noop' };
  }

  try {
    fs.renameSync(originPath, currentPath);
  } catch (error) {
    const {code} = (error as NodeJS.ErrnoException);
    if (process.platform === 'win32' && code === 'EEXIST') {
      // Windows: rename refuses to overwrite. Unlink then rename.
      // Non-atomic window: between unlink and rename, currentPath does
      // not exist. Acceptable trade-off — Windows is not a primary
      // contributor platform for this CLI.
      fs.unlinkSync(currentPath);
      fs.renameSync(originPath, currentPath);
    } else {
      throw error;
    }
  }

  return { path: currentPath, status: 'applied' };
}

export function rejectOrigin(currentPath: string): ActionResult {
  const originPath = toOriginPath(currentPath);
  if (!fs.existsSync(originPath)) {
    return { path: currentPath, reason: 'no origin file', status: 'noop' };
  }

  fs.unlinkSync(originPath);
  return { path: currentPath, status: 'applied' };
}

export function ignoreOrigin(currentPath: string): ActionResult {
  const originPath = toOriginPath(currentPath);
  if (!fs.existsSync(originPath)) {
    return { path: currentPath, reason: 'no origin file', status: 'noop' };
  }

  const marker = getIgnoredMarker(currentPath);
  const current = fs.readFileSync(currentPath, 'utf8');

  if (!current.startsWith(marker)) {
    const tmpPath = `${currentPath}.aurora-ignore.tmp`;
    fs.writeFileSync(tmpPath, `${marker}\n${current}`, 'utf8');
    fs.renameSync(tmpPath, currentPath);
  }

  fs.unlinkSync(originPath);
  return { path: currentPath, status: 'applied' };
}
