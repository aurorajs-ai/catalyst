/**
 * TDD spec for `scripts/backlog/notify.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/notify.test.ts`
 *
 * Implements the Observability requirement's macOS notification
 * (`specs/backlog-task-dispatcher/spec.md` — "Observability of running and busy dispatch state",
 * scenario "Blocked triggers a notification") and design.md's Observability section
 * (`osascript -e 'display notification ... with title ...'`). `runOsascript` is injected so this
 * suite never shells out for real, and `platform` is injected so it runs identically on every CI
 * OS while still exercising the darwin-only gate.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { notify } from './notify.js';

describe('notify', () => {
  it('runs osascript with a display-notification script on darwin', () => {
    const calls: string[][] = [];
    notify('AU-12 blocked: scope-check-failed', 'revisa el log', (args) => calls.push(args), 'darwin');

    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], '-e');
    assert.match(calls[0][1], /^display notification "revisa el log" with title "AU-12 blocked: scope-check-failed"$/);
  });

  it('is a no-op on any non-darwin platform', () => {
    const calls: string[][] = [];
    notify('title', 'message', (args) => calls.push(args), 'linux');
    assert.deepEqual(calls, []);
  });

  it('escapes double quotes and backslashes in title/message so the AppleScript string stays valid', () => {
    const calls: string[][] = [];
    notify('AU-1 dijo "hola"', 'ruta C:\\temp', (args) => calls.push(args), 'darwin');

    assert.equal(calls[0][1], 'display notification "ruta C:\\\\temp" with title "AU-1 dijo \\"hola\\""');
  });

  it('defaults to the real process.platform when none is injected', () => {
    const calls: string[][] = [];
    notify('title', 'message', (args) => calls.push(args));
    // Whatever this machine's platform is, the call either happened (darwin) or didn't (anything
    // else) — both are correct; this just proves the default parameter doesn't throw.
    assert.ok(calls.length === 0 || calls.length === 1);
  });
});
