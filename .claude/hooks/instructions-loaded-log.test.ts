/**
 * Behavior contract for `parseEvent` and `formatLogLine` — runs against the REAL
 * functions exported from `./instructions-loaded-log.ts` (no re-implementation).
 *
 * Runner: Node's built-in test runner through `tsx` — same pattern as
 * `architecture-checkpoint.test.ts`. Invoke via `pnpm test:hooks`.
 *
 * This hook is the VERIFICATION instrument of the `enforce-scoped-skill-discovery`
 * change: it is the only way to confirm a path-scoped rule actually fired, and
 * why (`load_reason: path_glob_match`). `InstructionsLoaded` is notification-only
 * — it cannot block or inject context — so the whole contract is "parse the event
 * and write one honest line".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatLogLine, parseEvent } from './instructions-loaded-log.ts';

const AT = '2026-07-30T12:00:00.000Z';

describe('parseEvent', () => {
  it('accepts a well-formed InstructionsLoaded payload', () => {
    const event = parseEvent(
      JSON.stringify({
        hook_event_name: 'InstructionsLoaded',
        file_path: '/repo/.claude/rules/route-eta.md',
        load_reason: 'path_glob_match',
        file_content: '# irrelevant to the log',
      }),
    );
    assert.deepEqual(event, {
      filePath: '/repo/.claude/rules/route-eta.md',
      loadReason: 'path_glob_match',
    });
  });

  it('accepts every documented load_reason', () => {
    for (const reason of [
      'session_start',
      'nested_traversal',
      'path_glob_match',
      'include',
      'compact',
    ]) {
      const event = parseEvent(
        JSON.stringify({
          hook_event_name: 'InstructionsLoaded',
          file_path: '/repo/CLAUDE.md',
          load_reason: reason,
        }),
      );
      assert.equal(event?.loadReason, reason, `rejected load_reason "${reason}"`);
    }
  });

  it('keeps an UNKNOWN load_reason rather than dropping the event', () => {
    // A future Claude Code release may add a reason. Dropping the line would make
    // the log silently incomplete, which defeats its only purpose.
    const event = parseEvent(
      JSON.stringify({
        hook_event_name: 'InstructionsLoaded',
        file_path: '/repo/CLAUDE.md',
        load_reason: 'some_future_reason',
      }),
    );
    assert.equal(event?.loadReason, 'some_future_reason');
  });

  it('rejects malformed JSON without throwing', () => {
    assert.equal(parseEvent('not json at all'), null);
    assert.equal(parseEvent(''), null);
  });

  it('rejects a payload with no file_path', () => {
    assert.equal(
      parseEvent(JSON.stringify({ hook_event_name: 'InstructionsLoaded', load_reason: 'compact' })),
      null,
    );
  });

  it('rejects a payload for a DIFFERENT hook event', () => {
    assert.equal(
      parseEvent(
        JSON.stringify({
          hook_event_name: 'PreToolUse',
          file_path: '/repo/CLAUDE.md',
          load_reason: 'session_start',
        }),
      ),
      null,
    );
  });

  it('defaults a missing load_reason to "unknown" instead of dropping the event', () => {
    const event = parseEvent(
      JSON.stringify({ hook_event_name: 'InstructionsLoaded', file_path: '/repo/CLAUDE.md' }),
    );
    assert.equal(event?.loadReason, 'unknown');
  });
});

describe('formatLogLine', () => {
  it('writes one tab-separated line: timestamp, reason, path', () => {
    const line = formatLogLine(
      { filePath: '.claude/rules/route-eta.md', loadReason: 'path_glob_match' },
      AT,
    );
    assert.equal(line, `${AT}\tpath_glob_match\t.claude/rules/route-eta.md\n`);
  });

  it('always terminates with exactly one newline, so lines never merge', () => {
    const line = formatLogLine({ filePath: 'CLAUDE.md', loadReason: 'compact' }, AT);
    assert.equal(line.endsWith('\n'), true);
    assert.equal(line.slice(0, -1).includes('\n'), false);
  });

  it('strips embedded newlines from the path so one event is always one line', () => {
    // Defensive: the log is line-oriented and grepped. A path containing a newline
    // would forge a second entry.
    const line = formatLogLine({ filePath: 'a\nb.md', loadReason: 'include' }, AT);
    assert.equal(line, `${AT}\tinclude\ta b.md\n`);
  });

  it('strips embedded tabs from BOTH fields so columns never shift', () => {
    // The log is tab-delimited: a tab inside either field would forge an extra
    // column and misalign every downstream parse.
    const line = formatLogLine({ filePath: 'a\tb.md', loadReason: 'in\tclude' }, AT);
    assert.equal(line, `${AT}\tin clude\ta b.md\n`);
    assert.equal(line.split('\t').length, 3);
  });
});
