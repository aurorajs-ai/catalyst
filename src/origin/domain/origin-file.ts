/**
 * Origin-file discovery and path conversion. Pure domain — no UI, no
 * prompts, no logging. Side effects limited to node:fs.
 *
 * The .origin convention mirrors src/generator/engine/file-writer.ts:
 *   path.replace(/\.(?=[^.]*$)/, '.origin.')
 * which inserts `.origin` immediately before the final extension segment
 * (e.g. `foo.ts` → `foo.origin.ts`; `bar.module.ts` → `bar.module.origin.ts`).
 */

import * as fs from 'node:fs';
import path from 'node:path';

export interface OriginEntry {
  current: string;
  origin: string;
}

const ORIGIN_INSERT_RE = /\.(?=[^.]*$)/;
const ORIGIN_DETECT_RE = /\.origin\.[^./\\]+$/;

export function toOriginPath(currentPath: string): string {
  if (!ORIGIN_INSERT_RE.test(currentPath)) return currentPath;
  return currentPath.replace(ORIGIN_INSERT_RE, '.origin.');
}

export function toCurrentPath(originPath: string): string {
  return originPath.replace('.origin.', '.');
}

export function isOriginPath(p: string): boolean {
  return ORIGIN_DETECT_RE.test(p);
}

export function discoverOrigins(
  pathspec?: string,
  baseDir: string = process.cwd(),
): OriginEntry[] {
  const root = pathspec ?? baseDir;
  const stat = safeStat(root);
  if (!stat) return [];

  if (stat.isFile()) {
    const current = isOriginPath(root) ? toCurrentPath(root) : root;
    const origin = toOriginPath(current);
    if (!fs.existsSync(origin)) return [];
    return [
      { current: rel(current, baseDir), origin: rel(origin, baseDir) },
    ];
  }

  return walk(root, baseDir);
}

function walk(dir: string, baseDir: string): OriginEntry[] {
  const out: OriginEntry[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, baseDir));
      continue;
    }

    if (entry.isFile() && isOriginPath(full)) {
      const current = toCurrentPath(full);
      out.push({
        current: rel(current, baseDir),
        origin: rel(full, baseDir),
      });
    }
  }

  return out;
}

function safeStat(p: string): fs.Stats | null {
  try {
    return fs.statSync(p);
  } catch {
    return null;
  }
}

function rel(absOrRel: string, baseDir: string): string {
  const abs = path.isAbsolute(absOrRel)
    ? absOrRel
    : path.resolve(baseDir, absOrRel);
  return path.relative(baseDir, abs);
}
