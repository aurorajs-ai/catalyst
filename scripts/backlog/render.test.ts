/**
 * TDD spec for `scripts/backlog/render.ts` (tasks 3.13/3.14).
 *
 * Runner: `node --import tsx --test scripts/backlog/render.test.ts`
 *
 * Covers `renderEvent`'s mapping of representative `stream-json` event shapes to human-readable
 * log lines (tool call, tool result error, text, session end) and `renderStream`'s replay of a
 * whole recorded session, per design.md's Testing strategy ("the watch renderer over `stream-json`
 * events") and Observability requirement (`pnpm backlog:watch` tails this exact rendering).
 *
 * `scripts/backlog/__fixtures__/stream-success.jsonl` is a small (13-line) excerpt of a REAL
 * recorded `qwen/qwen3.8-27b` session (Phase 0 probe run 3), copied verbatim WITH its
 * `<epoch>\t<json>` prefix — the format the probe capture wrapper used, kept here so future
 * fixtures (task 3.19) stay drop-in compatible. `stripEpochPrefix` below is that "fixture helper":
 * the renderer itself only ever sees the JSON part, since each real event already carries its own
 * ISO `timestamp` field (confirmed on the raw fixture lines) — `renderEvent`'s `t0` argument is the
 * session start epoch, and elapsed time is `Date.parse(event.timestamp) - t0`, never a wall-clock
 * value the renderer would have to track itself.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  classifyStreamOutcome,
  createLiveRenderer,
  extractResultText,
  planKindForOutcome,
  renderEvent,
  renderStream,
  STREAM_OUTCOME,
} from './render.js';

const FIXTURE_PATH = path.join(import.meta.dirname, '__fixtures__', 'stream-success.jsonl');

/** Strips the probe capture wrapper's `<epoch>\t` prefix, leaving pure `stream-json` JSON lines. */
function stripEpochPrefix(rawLine: string): string {
  const tabIndex = rawLine.indexOf('\t');
  return tabIndex === -1 ? rawLine : rawLine.slice(tabIndex + 1);
}

function readFixtureLines(): string[] {
  return fs
    .readFileSync(FIXTURE_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map(stripEpochPrefix);
}

const T0 = Date.parse('2026-09-04T20:08:41.000Z');

// ── renderEvent: one representative shape per event kind ─────────────────────

describe('renderEvent', () => {
  it('renders an assistant tool_use block as "+Ns  Tool  excerpt"', () => {
    const event = {
      type: 'assistant',
      timestamp: '2026-09-04T20:08:53.000Z', // 12s after T0
      message: {
        content: [{ type: 'tool_use', id: 'toolu_1', name: 'Read', input: { file_path: '/repo/a.ts' } }],
      },
    };
    const line = renderEvent(event, T0);
    assert.ok(line);
    assert.match(line as string, /^\+12s\s+Read\s+/);
    assert.match(line as string, /file_path/);
  });

  it('renders an error tool_result as "result ERR …"', () => {
    const event = {
      type: 'user',
      timestamp: '2026-09-04T20:08:41.000Z',
      message: {
        content: [{ type: 'tool_result', tool_use_id: 'toolu_1', is_error: true, content: 'Permission denied' }],
      },
    };
    const line = renderEvent(event, T0);
    assert.ok(line);
    assert.match(line as string, /^result ERR/);
    assert.match(line as string, /Permission denied/);
  });

  it('renders nothing for a successful tool_result (noise reduction — only errors surface)', () => {
    const event = {
      type: 'user',
      timestamp: '2026-09-04T20:08:41.000Z',
      message: {
        content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'file contents here' }],
      },
    };
    assert.equal(renderEvent(event, T0), null);
  });

  it('renders an assistant text block as "text …"', () => {
    const event = {
      type: 'assistant',
      timestamp: '2026-09-04T20:09:06.000Z',
      message: { content: [{ type: 'text', text: 'Now I will add the failing test.' }] },
    };
    const line = renderEvent(event, T0);
    assert.ok(line);
    assert.match(line as string, /^text /);
    assert.match(line as string, /failing test/);
  });

  it('renders nothing for an assistant thinking-only block (no text, no tool_use)', () => {
    const event = {
      type: 'assistant',
      timestamp: '2026-09-04T20:09:06.000Z',
      message: { content: [{ type: 'thinking', thinking: 'internal reasoning' }] },
    };
    assert.equal(renderEvent(event, T0), null);
  });

  it('renders a result event as "result <subtype> turns=<n> …"', () => {
    const event = {
      type: 'result',
      subtype: 'success',
      num_turns: 8,
      total_cost_usd: 0.199,
      duration_ms: 250564,
      is_error: false,
    };
    const line = renderEvent(event, T0);
    assert.ok(line);
    assert.match(line as string, /^result success turns=8/);
  });

  it('renders nothing for a system init event', () => {
    const event = { type: 'system', subtype: 'init', cwd: '/repo', session_id: 'abc' };
    assert.equal(renderEvent(event, T0), null);
  });

  it('renders nothing for an unrecognized event type', () => {
    assert.equal(renderEvent({ type: 'something-future' }, T0), null);
  });

  it('renders nothing for a non-object event', () => {
    assert.equal(renderEvent(null, T0), null);
    assert.equal(renderEvent('not an event', T0), null);
  });

  it('combines multiple blocks in one assistant message into multiple lines', () => {
    const event = {
      type: 'assistant',
      timestamp: '2026-09-04T20:09:06.000Z',
      message: {
        content: [
          { type: 'text', text: 'About to read a file.' },
          { type: 'tool_use', id: 'toolu_2', name: 'Read', input: { file_path: '/repo/b.ts' } },
        ],
      },
    };
    const line = renderEvent(event, T0);
    assert.ok(line);
    const rendered = line as string;
    assert.match(rendered, /text .*About to read a file/);
    assert.match(rendered, /Read/);
    assert.equal(rendered.split('\n').length, 2);
  });
});

// ── renderStream: replays a whole recorded session ────────────────────────────

describe('renderStream', () => {
  it('renders the fixture into a non-empty, ordered sequence of human lines, filtering nulls', () => {
    const lines = readFixtureLines();
    const rendered = renderStream(lines);

    assert.ok(rendered.length > 0);
    // The fixture's first renderable event is a tool_use (system init renders nothing).
    assert.match(rendered[0], /^\+\d+s\s+\w+/);
    // The fixture ends with a `result` event.
    assert.match(rendered[rendered.length - 1], /^result /);
  });

  it('skips unparseable lines instead of throwing', () => {
    const lines = ['not json at all', ...readFixtureLines().slice(0, 3)];
    assert.doesNotThrow(() => renderStream(lines));
  });
});

// ── createLiveRenderer: the incremental renderer `watch.ts` feeds one line at a time ──
//
// T-30: `pnpm backlog:watch <id>` must show new lines AS the worker produces them, tailing
// `stream.jsonl` instead of waiting for `run.log` (written once, at the very end, by
// `sink.finish()`). `createLiveRenderer` is the piece that makes that cost O(1) per line: it
// keeps `t0` in closure state and renders one event at a time, rather than `renderStream`'s
// batch replay — a per-line write must never re-render the whole session collected so far.

describe('createLiveRenderer', () => {
  it('renders the SAME lines as a batch renderStream, fed one at a time', () => {
    const lines = readFixtureLines();
    const renderer = createLiveRenderer();
    const fed = lines.map((line) => renderer.feed(line)).filter((line): line is string => line !== null);
    assert.deepEqual(fed, renderStream(lines));
  });

  it('derives t0 from the first line carrying a parseable timestamp, like renderStream', () => {
    const renderer = createLiveRenderer();
    // No timestamp at all: silent event, t0 still unset.
    assert.equal(renderer.feed(JSON.stringify({ type: 'system', subtype: 'init' })), null);
    const first = renderer.feed(
      JSON.stringify({
        type: 'assistant',
        timestamp: '2026-09-04T20:08:41.000Z',
        message: { content: [{ type: 'tool_use', name: 'Read', input: {} }] },
      }),
    );
    assert.match(first as string, /^\+0s/);
    const second = renderer.feed(
      JSON.stringify({
        type: 'assistant',
        timestamp: '2026-09-04T20:08:53.000Z', // 12s after the first event, which set t0
        message: { content: [{ type: 'tool_use', name: 'Read', input: {} }] },
      }),
    );
    assert.match(second as string, /^\+12s/);
  });

  it('returns null for a line that fails to parse as JSON, without throwing', () => {
    const renderer = createLiveRenderer();
    assert.doesNotThrow(() => {
      assert.equal(renderer.feed('not json at all'), null);
    });
  });

  it('keeps rendering later valid lines after an unparseable one', () => {
    const renderer = createLiveRenderer();
    renderer.feed('not json at all');
    const line = renderer.feed(
      JSON.stringify({
        type: 'assistant',
        timestamp: '2026-09-04T20:08:41.000Z',
        message: { content: [{ type: 'text', text: 'still works' }] },
      }),
    );
    assert.ok(line);
    assert.match(line as string, /still works/);
  });
});

// ── classifyStreamOutcome: a failure that is not one of the three named shapes ─────

describe('classifyStreamOutcome — unrecognized terminal failures', () => {
  const resultLine = (fields: Record<string, unknown>): string[] => [JSON.stringify({ type: 'result', ...fields })];

  it('reports the raw subtype of a result that is neither success nor a named failure', () => {
    assert.equal(classifyStreamOutcome(resultLine({ subtype: 'error_max_turns', is_error: true })), 'error_max_turns');
  });

  it('treats is_error:true as a failure even when the subtype says success, and never names the cause "success"', () => {
    assert.equal(
      classifyStreamOutcome(resultLine({ subtype: 'success', is_error: true })),
      STREAM_OUTCOME.UNNAMED_FAILURE,
    );
  });

  it('still recognizes the budget stop by its own name', () => {
    assert.equal(
      classifyStreamOutcome(resultLine({ subtype: 'error_max_budget_usd', is_error: true })),
      STREAM_OUTCOME.BUDGET,
    );
  });

  // A session emits one `result` each time it ends a turn, also while it waits for a sub-agent.
  // Measured on T-81: two turns that succeeded, then the usage limit — read as COMPLETED.
  it('reads the last result, so a session that ended on a usage limit is a failure', () => {
    assert.equal(
      classifyStreamOutcome([
        ...resultLine({ subtype: 'success', is_error: false, result: 'Espero al sub-agente.' }),
        ...resultLine({ subtype: 'success', is_error: true, api_error_status: 429 }),
      ]),
      STREAM_OUTCOME.UNNAMED_FAILURE,
    );
  });

  it('maps every non-completed outcome to a failure plan, completed to a success one', () => {
    assert.equal(planKindForOutcome(STREAM_OUTCOME.COMPLETED), 'success');
    assert.equal(planKindForOutcome('error_max_turns'), 'failure');
    assert.equal(planKindForOutcome(STREAM_OUTCOME.CRASH), 'failure');
  });
});

// ── extractResultText: the terminal `result` event's OWN report ───────────────
//
// T-6 measured a `Blocked` comment with no trace of the worker's report at all — only the reason,
// the branch and the log path. This is the read `close.ts`'s `needsGuidanceQuestion` builds on.

describe('extractResultText', () => {
  const resultLine = (fields: Record<string, unknown>): string[] => [JSON.stringify({ type: 'result', ...fields })];

  it('returns the terminal result event\'s own `result` string', () => {
    assert.equal(
      extractResultText(resultLine({ subtype: 'success', is_error: false, result: 'status: needs-guidance (see questions)' })),
      'status: needs-guidance (see questions)',
    );
  });

  // Measured on T-54 (attempt 1): the first of five results was a waiting message, and the report
  // with the question never reached the board.
  it('returns the last result, not the message of an earlier turn', () => {
    assert.equal(
      extractResultText([
        ...resultLine({ subtype: 'success', result: 'Sigo a la espera del sub-agente.' }),
        ...resultLine({ subtype: 'success', result: 'status: needs-guidance' }),
      ]),
      'status: needs-guidance',
    );
  });

  it('returns undefined when the stream has no terminal result event (a crash)', () => {
    assert.equal(extractResultText(['{"type":"assistant","message":{"role":"assistant","content":[]}}']), undefined);
  });

  it('returns undefined when the result event carries no `result` field, or not a string', () => {
    assert.equal(extractResultText(resultLine({ subtype: 'success' })), undefined);
    assert.equal(extractResultText(resultLine({ subtype: 'success', result: 42 })), undefined);
  });

  it('skips an unparseable line rather than throwing', () => {
    assert.equal(extractResultText(['not json at all', ...resultLine({ subtype: 'success', result: 'ok' })]), 'ok');
  });

  it('extracts the real needs-guidance fixture\'s terse result string', () => {
    const lines = fs
      .readFileSync(path.join(import.meta.dirname, '__fixtures__', 'stream-needs-guidance.jsonl'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '');
    assert.equal(extractResultText(lines), 'status: needs-guidance (ver preguntas en el texto)');
  });

  it('extracts the prose-only variant\'s full report, not just a terse placeholder', () => {
    const lines = fs
      .readFileSync(path.join(import.meta.dirname, '__fixtures__', 'stream-needs-guidance-prose.jsonl'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '');
    const result = extractResultText(lines);
    assert.ok(result?.includes('He creado cinco subtareas'), 'must carry the actual prose report, not a summary of it');
    assert.match(result ?? '', /status: needs-guidance/);
  });
});
