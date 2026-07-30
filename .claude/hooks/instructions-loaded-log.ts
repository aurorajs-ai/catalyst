#!/usr/bin/env tsx
/**
 * InstructionsLoaded hook — the VERIFICATION instrument for scoped instruction
 * loading. It appends one line per loaded instruction file to
 * `.claude/.cache/instructions-loaded.log`, recording WHICH file loaded and WHY.
 *
 * Why this exists: `.claude/rules/*.md` with a `paths:` frontmatter are injected
 * by the harness when Claude reads a matching file. That is a mechanism, not a
 * promise — without a log there is no way to confirm a rule actually fired, and
 * "the rule is configured" silently becomes "the rule works". Grepping this log
 * for `path_glob_match` answers the question directly.
 *
 * Hook contract (Claude Code):
 *   - Receives `{ hook_event_name, file_path, load_reason, file_content, ... }`
 *     via stdin.
 *   - `load_reason` is one of `session_start | nested_traversal | path_glob_match
 *     | include | compact`.
 *   - This event is NOTIFICATION-ONLY: it cannot block instruction loading and
 *     cannot inject context via `additionalContext`. Output and exit code are
 *     ignored by the harness. We still exit 0 always, so nothing downstream ever
 *     interprets a non-zero status.
 *
 * `file_content` is deliberately NOT logged: it is already on disk, and copying
 * every loaded instruction file into a log would make it unreadable.
 *
 * The log lives under `.claude/.cache/` (gitignored) and is wiped on SessionStart
 * alongside `architecture-checkpoint.txt` — same ephemeral, per-session nature.
 * Without the wipe it would accumulate every load of every session forever.
 *
 * Failsafe: any error exits 0 silently. A diagnostic log must never be the reason
 * a session degrades.
 */
import { appendFileSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG_RELATIVE_PATH = '.claude/.cache/instructions-loaded.log';

export interface InstructionsLoadedEvent {
  filePath: string;
  loadReason: string;
}

if (isInvokedDirectly()) main();

/**
 * Parses the hook payload, returning `null` for anything that is not a usable
 * `InstructionsLoaded` event.
 *
 * `load_reason` is NOT validated against the five documented values on purpose: a
 * future Claude Code release may add one, and dropping the line would make the log
 * silently incomplete — which defeats its only purpose. An absent reason becomes
 * `'unknown'` rather than discarding the event. `file_path`, by contrast, IS
 * required: a line without it records nothing.
 */
export function parseEvent(raw: string): InstructionsLoadedEvent | null {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof payload !== 'object' || payload === null) return null;
  const record = payload as Record<string, unknown>;

  if (record.hook_event_name !== 'InstructionsLoaded') return null;
  if (typeof record.file_path !== 'string' || record.file_path.length === 0) return null;

  const loadReason =
    typeof record.load_reason === 'string' && record.load_reason.length > 0
      ? record.load_reason
      : 'unknown';

  return { filePath: record.file_path, loadReason };
}

/**
 * Renders one tab-separated log line: `<iso timestamp>\t<reason>\t<path>\n`.
 *
 * Both fields are sanitized identically: newlines would forge a second entry in a
 * line-oriented log, and tabs would forge an extra column in a tab-delimited one.
 * The timestamp is a parameter (not read from the clock) so the format is testable.
 */
export function formatLogLine(event: InstructionsLoadedEvent, at: string): string {
  const path = event.filePath.replace(/[\r\n\t]+/g, ' ');
  const reason = event.loadReason.replace(/[\r\n\t]+/g, ' ');
  return `${at}\t${reason}\t${path}\n`;
}

/**
 * Run main() ONLY when this file is the process entrypoint, NOT when imported by
 * the unit test — otherwise importing it would block on `readFileSync(0)`.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    // realpathSync, not resolve: a symlinked checkout (or a symlinked entry path)
    // makes the two spellings differ, the guard returns false, and the hook goes
    // silently dark — with no symptom, since this hook is fail-silent by design.
    // Matches the sibling guard in `.claude/scripts/generate-skills-index.ts`.
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

function main(): void {
  try {
    const event = parseEvent(readFileSync(0, 'utf-8'));
    if (event === null) process.exit(0);

    const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
    const logFile = resolve(projectDir, LOG_RELATIVE_PATH);

    // Log the path relative to the project when it lives inside it — an absolute
    // path repeated on every line buries the part that matters.
    const displayPath = isAbsolute(event.filePath)
      ? relative(projectDir, event.filePath) || event.filePath
      : event.filePath;

    mkdirSync(dirname(logFile), { recursive: true });
    appendFileSync(
      logFile,
      formatLogLine({ ...event, filePath: displayPath }, new Date().toISOString()),
    );
  } catch {
    // Never surface a diagnostic-logging failure.
  }
  process.exit(0);
}
