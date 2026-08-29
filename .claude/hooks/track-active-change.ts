#!/usr/bin/env tsx
/**
 * PostToolUse hook — binds the "active" OpenSpec change: whenever a
 * Write/Edit/MultiEdit touches a file under `openspec/changes/<change>/` (and
 * NOT under `openspec/changes/archive/`), records `{ change, lastTouch }` to
 * `.claude/.cache/active-change.json`.
 *
 * This binding is pure bookkeeping consumed by `stop-completion-guard.ts` (the
 * Stop hook that nudges on an unfinished `tasks.md`) and by
 * `business-rules-injector.ts`-adjacent tooling that wants to know "which
 * change is currently being worked". It does NOT verify the change folder
 * exists on disk — that check belongs to the consumer, which must degrade
 * gracefully if the change was archived or deleted since the last touch (see
 * `stop-completion-guard.ts` step 3).
 *
 * Hook contract:
 *   - Receives `{ tool_name, tool_input, cwd }` via stdin (Claude Code).
 *   - A PostToolUse hook cannot undo the tool call it fires after — there is
 *     nothing to "block" here. This hook ALWAYS exits 0.
 *
 * Failsafe: any internal error (malformed stdin, repo root not found, write
 * failure) degrades to a silent no-op. Losing one binding update is harmless —
 * the next matching edit re-establishes it.
 */
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toRepoRelative } from '../../scripts/_catalog-runtime/index.ts';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';

const ACTIVE_CHANGE_FILE = '.claude/.cache/active-change.json';

// Anchored at the start (repo-relative path): a segment right after
// `openspec/changes/` is the change name. `archive` is excluded below —
// archived changes are DONE, not "active".
const CHANGE_PATH_PATTERN = /^openspec\/changes\/([^/]+)\//;
const ARCHIVE_SEGMENT = 'archive';

interface HookInput {
  tool_input?: {
    file_path?: string;
  };
  cwd?: string;
}

if (isInvokedDirectly()) main();

/**
 * Run main() ONLY when this file is the process entrypoint (the real hook
 * invocation via `npx tsx track-active-change.ts`), NOT when it is imported
 * (e.g. by the unit test importing `extractActiveChangeName`). Same guard
 * shape as `architecture-checkpoint.ts` / `inject-prompt-context.ts`.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

function main(): void {
  try {
    run();
  } catch {
    // Bookkeeping only — never let a failure here surface as a blocked tool call.
  }
  process.exit(0);
}

function run(): void {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf-8');
  } catch {
    return;
  }
  if (!raw.trim()) return;

  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    return;
  }

  const filePath = input.tool_input?.file_path;
  if (typeof filePath !== 'string' || filePath.length === 0) return;

  const repoRoot = findRepoRoot(input.cwd ?? process.cwd());
  const relativePath = toRepoRelative(repoRoot, filePath);
  const change = extractActiveChangeName(relativePath);
  if (change === null) return;

  const bindingPath = resolve(repoRoot, ACTIVE_CHANGE_FILE);
  mkdirSync(dirname(bindingPath), { recursive: true });
  const binding = { change, lastTouch: new Date().toISOString() };
  writeFileSync(bindingPath, JSON.stringify(binding, null, 2) + '\n');
}

/**
 * Returns the change name when `relativePath` sits under
 * `openspec/changes/<change>/...`, excluding the `archive/` tree. Returns
 * `null` for anything else (outside `openspec/changes/`, or exactly at its
 * root with no change segment). Exported as a pure function for unit testing.
 */
export function extractActiveChangeName(relativePath: string): string | null {
  const match = relativePath.match(CHANGE_PATH_PATTERN);
  if (!match) return null;
  const change = match[1];
  if (change === ARCHIVE_SEGMENT) return null;
  return change;
}
