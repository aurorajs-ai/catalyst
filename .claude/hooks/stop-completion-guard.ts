#!/usr/bin/env tsx
/**
 * Stop hook — a single NUDGE per task-state when the agent tries to end its
 * turn while the "active" OpenSpec change (bound by `track-active-change.ts`
 * in `.claude/.cache/active-change.json`) still has unchecked tasks in its
 * `tasks.md`.
 *
 * This is a NUDGE, NOT a cage: it fires AT MOST ONCE per distinct
 * (change, unchecked-task-set) pair — a state file
 * (`.claude/.cache/stop-guard-nudge.json`) records the last nudged pair, so an
 * unchanged SET of unchecked tasks never blocks the SAME stop twice, even if
 * `tasks.md` was touched in ways that don't change which tasks are still
 * open (checking off an unrelated task, rewording prose). The agent is always
 * free to resume the tasks, or to tell the user this is a deliberate pause and
 * stop again (which the harness lets through via `stop_hook_active`).
 *
 * Logic, in STRICT order, each step exits early (see `runGuard` below):
 *   1. `stop_hook_active === true` → allow. This is the harness's own re-entry
 *      guard: Claude Code sets it when the Stop hook is running as a result of
 *      a PREVIOUS Stop-hook block, so a nudge can never trigger an infinite
 *      block loop.
 *   2. No `.claude/.cache/active-change.json` → allow (nothing bound).
 *   3. The bound `openspec/changes/<change>/` folder is missing (moved to
 *      `openspec/changes/archive/` or deleted) → the binding is stale, DELETE
 *      it, allow.
 *   4. `tasks.md` missing, or has zero unchecked (`- [ ]`) tasks → allow.
 *   5. The unchecked state's hash matches the LAST nudge recorded for this
 *      change → allow (already nudged this exact state).
 *   6. Otherwise: persist the new nudge state, print
 *      `{"decision":"block","reason":"..."}` on stdout.
 *
 * Hook contract:
 *   - Receives `{ session_id, transcript_path, stop_hook_active }` via stdin.
 *   - Exit 0 always. Blocking is expressed via the JSON `decision` field on
 *     stdout, NOT via a non-zero exit code (unlike the PreToolUse hooks in
 *     this repo, which use `exit(2)` — the Stop hook's JSON-output protocol is
 *     different and is what makes `stop_hook_active` observable at all).
 *
 * Failsafe: the ENTIRE body runs inside a try/catch whose handler exits 0 with
 * no output. Any internal error (malformed stdin, repo root not found, a
 * corrupt cache file, a filesystem failure) degrades to "let the agent stop" —
 * this hook must NEVER trap the user.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';

const ACTIVE_CHANGE_FILE = '.claude/.cache/active-change.json';
const NUDGE_STATE_FILE = '.claude/.cache/stop-guard-nudge.json';
const UNCHECKED_TASK_PATTERN = /^\s*-\s\[\s\]/;
const MAX_PREVIEW_TASKS = 3;

interface HookInput {
  session_id?: string;
  transcript_path?: string;
  stop_hook_active?: boolean;
}

interface ActiveChangeBinding {
  change: string;
  lastTouch: string;
}

interface NudgeState {
  change: string;
  tasksHash: string;
}

if (isInvokedDirectly()) main();

/**
 * Run main() ONLY when this file is the process entrypoint (the real Stop
 * hook invocation), NOT when it is imported by the unit test — same guard
 * shape as every other hook in this directory.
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
    runGuard();
  } catch {
    // This hook must NEVER trap the user. Any unexpected throw degrades to
    // "let the agent stop" — silently, with no partial output.
  }
  process.exit(0);
}

function runGuard(): void {
  const input = readInput();

  // Step 0 — stdin was unreadable, empty, or unparseable JSON. Allow
  // IMMEDIATELY rather than degrading to `{}` and falling through the rest of
  // the checks below (which could still reach step 6 and block).
  if (input === null) return;

  // Step 1 — the harness's own re-entry guard.
  if (input.stop_hook_active === true) return;

  const repoRoot = findRepoRoot(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const bindingPath = resolve(repoRoot, ACTIVE_CHANGE_FILE);

  // Step 2 — nothing bound.
  if (!existsSync(bindingPath)) return;

  const binding = readActiveChangeBinding(bindingPath);
  if (binding === null) return; // malformed binding: degrade to allow, don't crash

  // Step 3 — the bound change folder is gone (archived or deleted).
  const changeDir = resolve(repoRoot, 'openspec/changes', binding.change);
  if (!existsSync(changeDir)) {
    rmSync(bindingPath, { force: true });
    return;
  }

  // Step 4 — tasks.md missing, or nothing left unchecked.
  const tasksPath = resolve(changeDir, 'tasks.md');
  if (!existsSync(tasksPath)) return;
  const tasksContent = readFileSync(tasksPath, 'utf-8');
  const unchecked = extractUncheckedTasks(tasksContent);
  if (unchecked.length === 0) return;

  // Step 5 — already nudged for this EXACT (change, unchecked-task-set) state.
  const tasksHash = hashTasksContent(unchecked.join('\n'));
  const nudgeStatePath = resolve(repoRoot, NUDGE_STATE_FILE);
  const previousNudge = readNudgeState(nudgeStatePath);
  if (
    previousNudge !== null &&
    previousNudge.change === binding.change &&
    previousNudge.tasksHash === tasksHash
  ) {
    return;
  }

  // Step 6 — persist the new nudge state, then block once.
  mkdirSync(dirname(nudgeStatePath), { recursive: true });
  writeFileSync(nudgeStatePath, JSON.stringify({ change: binding.change, tasksHash }));

  const reason = buildNudgeMessage(binding.change, unchecked);
  process.stdout.write(JSON.stringify({ decision: 'block', reason }));
}

function readInput(): HookInput | null {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf-8');
  } catch {
    return null;
  }
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw) as HookInput;
  } catch {
    return null;
  }
}

function readActiveChangeBinding(path: string): ActiveChangeBinding | null {
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf-8'));
    if (typeof parsed !== 'object' || parsed === null) return null;
    const change = (parsed as { change?: unknown }).change;
    if (typeof change !== 'string' || change.length === 0) return null;
    return { change, lastTouch: String((parsed as { lastTouch?: unknown }).lastTouch ?? '') };
  } catch {
    return null;
  }
}

function readNudgeState(path: string): NudgeState | null {
  try {
    if (!existsSync(path)) return null;
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf-8'));
    if (typeof parsed !== 'object' || parsed === null) return null;
    const change = (parsed as { change?: unknown }).change;
    const tasksHash = (parsed as { tasksHash?: unknown }).tasksHash;
    if (typeof change !== 'string' || typeof tasksHash !== 'string') return null;
    return { change, tasksHash };
  } catch {
    return null;
  }
}

/**
 * Returns the unchecked (`- [ ]`) task lines from a `tasks.md` body, in
 * order, untrimmed (leading indentation is preserved so a nested task reads
 * the same in the nudge message as it does in the file). Exported as a pure
 * function for unit testing.
 */
export function extractUncheckedTasks(content: string): string[] {
  return content.split('\n').filter((line) => UNCHECKED_TASK_PATTERN.test(line));
}

/**
 * Deterministic hash of a content string, used to detect "this exact
 * unchecked state was already nudged". Callers MUST pass the joined
 * UNCHECKED task lines (`extractUncheckedTasks(...).join('\n')`), NOT the
 * full `tasks.md` content — hashing the whole file would re-trigger the
 * nudge on any byte change (checking off an unrelated task, rewording prose)
 * instead of only when the remaining unchecked SET actually changes. SHA-1 is
 * sufficient here — this is a change-detection fingerprint, not a security
 * boundary. Exported as a pure function for unit testing.
 */
export function hashTasksContent(content: string): string {
  return createHash('sha1').update(content).digest('hex');
}

/**
 * Builds the block message shown to the agent: the change name, the count of
 * open tasks, a short preview of the first few unchecked lines, and the
 * explicit instruction to either resume them or tell the user this is a
 * deliberate pause before stopping again.
 */
function buildNudgeMessage(change: string, unchecked: string[]): string {
  const preview = unchecked.slice(0, MAX_PREVIEW_TASKS).map((line) => line.trim());
  const previewLines = preview.map((line) => `  ${line}`).join('\n');
  const moreCount = unchecked.length - preview.length;
  const moreSuffix = moreCount > 0 ? `\n  … and ${moreCount} more` : '';

  return `
🛑 Stop guard · active OpenSpec change has unfinished tasks
   Change: ${change}
   Open tasks: ${unchecked.length}

${previewLines}${moreSuffix}

Before ending this turn: either RESUME these tasks, or — if this is a
deliberate pause (an interactive phase, waiting for user input, deliberately
parked work) — tell the user that explicitly, then stop again.
`;
}
