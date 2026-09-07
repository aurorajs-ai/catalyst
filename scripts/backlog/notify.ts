/**
 * notify.ts — the macOS notification helper.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Observability of running and busy dispatch
 * state" (scenario "Blocked triggers a notification") and design.md's Observability section: a
 * dispatch fires `osascript -e 'display notification "<message>" with title "<title>"'` when its
 * task becomes `Blocked` and when it opens a PR. Wired into the real `onBlock`/`openPr` runners
 * built by `dispatch.ts` — not called from any pure planner module directly, so `guards.ts`,
 * `maintenance.ts`, and `close.ts` stay free of process-spawning side effects.
 *
 * `runOsascript` is injected (never a real `child_process` call in this module) so this is
 * unit-testable on any OS; `platform` is injected too, defaulting to `process.platform`, so the
 * darwin-only gate itself is testable without actually running on a Mac.
 */

export type OsascriptRunner = (args: string[]) => void;

/**
 * Escapes `"` and `\` so the value stays a single valid AppleScript string literal, and turns any
 * line ending into the two-character `\n` escape. A RAW newline is not a formatting nuisance here:
 * it terminates the literal mid-script, so `osascript` fails and the notification is lost — and the
 * bodies passed in are `Blocked` comments and reviewer verdicts, which are routinely multi-line.
 */
function escapeForAppleScript(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r\n|[\n\r]/g, '\\n');
}

/**
 * Fires a macOS notification via `osascript`. A no-op on any platform other than `darwin` — this
 * repo's dispatcher may run its unit tests or even a real pass on a non-Mac CI runner, and a
 * missing `osascript` binary must never fail the pass over a notification.
 */
export function notify(
  title: string,
  message: string,
  runOsascript: OsascriptRunner,
  platform: NodeJS.Platform = process.platform,
): void {
  if (platform !== 'darwin') {
    return;
  }
  const script = `display notification "${escapeForAppleScript(message)}" with title "${escapeForAppleScript(title)}"`;
  runOsascript(['-e', script]);
}
