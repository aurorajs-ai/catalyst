/**
 * render.ts — maps one `stream-json` event to a human-readable log line, and replays a whole
 * recorded session.
 *
 * Implements design.md's Testing strategy ("the watch renderer over `stream-json` events") and
 * the Observability requirement (`specs/backlog-task-dispatcher/spec.md` — `pnpm backlog:watch`
 * tails EXACTLY this rendering, written once to `run.log` per
 * `.backlog/.dispatch/<TASK_ID>/intento-<N>/`).
 *
 * `renderEvent` is exported standalone (not just `renderStream`) so `createLiveRenderer` below —
 * and through it, `watch.ts`'s live tail of `stream.jsonl` (T-30) — can render events as they
 * arrive, one at a time, without buffering a whole file first. It is the SAME function
 * `renderStream` calls per line here, so a live tail and a post-hoc `run.log` read never disagree
 * on what a given event renders as.
 *
 * Deliberately noise-reducing: a SUCCESSFUL tool result renders nothing (the preceding tool_use
 * line already says what ran; seeing its own success again adds no information), only an ERRORED
 * one surfaces — matching the probe's original human log format from Phase 0
 * (`/private/tmp/.../scratchpad/probe-metrics.py`, ported here to TypeScript with an `is_error`
 * gate added).
 */

// ── Event shape guards (untyped input: real `stream-json` lines, parsed JSON) ────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asContentBlocks(message: unknown): Array<Record<string, unknown>> {
  if (!isRecord(message) || !Array.isArray(message.content)) {
    return [];
  }
  return message.content.filter(isRecord);
}

// ── Excerpting (keeps a rendered line short and single-line) ──────────────────

const MAX_EXCERPT_CHARS = 120;

function excerpt(value: string): string {
  const singleLine = value.replace(/\s+/g, ' ').trim();
  return singleLine.length > MAX_EXCERPT_CHARS ? `${singleLine.slice(0, MAX_EXCERPT_CHARS)}…` : singleLine;
}

function excerptJson(value: unknown): string {
  try {
    return excerpt(JSON.stringify(value) ?? '');
  } catch {
    return '(unserializable)';
  }
}

/** `tool_result.content` is a string in the confirmed fixtures; guard the (documented) block-array shape too. */
function toolResultText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return excerptJson(content);
  }
  return excerptJson(content);
}

// ── Per-block-kind renderers ───────────────────────────────────────────────────

function elapsedLabel(timestamp: unknown, t0: number): string {
  if (typeof timestamp !== 'string') {
    return '+?s';
  }
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) {
    return '+?s';
  }
  return `+${Math.max(0, Math.round((parsed - t0) / 1000))}s`;
}

function renderToolUseBlock(block: Record<string, unknown>, elapsed: string): string {
  const name = typeof block.name === 'string' ? block.name : '(tool)';
  return `${elapsed}  ${name}  ${excerptJson(block.input)}`;
}

function renderTextBlock(block: Record<string, unknown>): string {
  const text = typeof block.text === 'string' ? block.text : '';
  return `text ${excerpt(text)}`;
}

/** Renders an `assistant` event's content blocks: `tool_use` and `text` render, `thinking` is silent. */
function renderAssistantEvent(event: Record<string, unknown>, t0: number): string | null {
  const elapsed = elapsedLabel(event.timestamp, t0);
  const lines = asContentBlocks(event.message)
    .map((block) => {
      if (block.type === 'tool_use') return renderToolUseBlock(block, elapsed);
      if (block.type === 'text') return renderTextBlock(block);
      return null;
    })
    .filter((line): line is string => line !== null);
  return lines.length > 0 ? lines.join('\n') : null;
}

/** Renders a `user` event's `tool_result` blocks: only an ERRORED result surfaces (noise reduction). */
function renderUserEvent(event: Record<string, unknown>): string | null {
  const lines = asContentBlocks(event.message)
    .map((block) => {
      if (block.type !== 'tool_result' || block.is_error !== true) {
        return null;
      }
      return `result ERR ${excerpt(toolResultText(block.content))}`;
    })
    .filter((line): line is string => line !== null);
  return lines.length > 0 ? lines.join('\n') : null;
}

/** Renders the terminal `result` event: subtype, turn count, cost and duration, if present. */
function renderResultEvent(event: Record<string, unknown>): string {
  const subtype = typeof event.subtype === 'string' ? event.subtype : '(unknown)';
  const turns = typeof event.num_turns === 'number' ? event.num_turns : '?';
  const parts = [`result ${subtype} turns=${turns}`];
  if (typeof event.total_cost_usd === 'number') {
    parts.push(`cost=$${event.total_cost_usd.toFixed(4)}`);
  }
  if (typeof event.duration_ms === 'number') {
    parts.push(`duration=${(event.duration_ms / 1000).toFixed(1)}s`);
  }
  return parts.join(' ');
}

// ── Entry points ────────────────────────────────────────────────────────────────

/**
 * Renders one already-parsed `stream-json` event to a human line, or `null` when the event is
 * silent (a `system` event, a successful `tool_result`, a `thinking`-only assistant message, or an
 * unrecognized/malformed shape). An assistant message with multiple renderable blocks (text AND a
 * tool_use, or several tool_use calls) returns one string with embedded newlines, one per block —
 * `renderStream` and a live tailer alike can just print the returned string as-is.
 */
export function renderEvent(event: unknown, t0: number): string | null {
  if (!isRecord(event)) {
    return null;
  }
  switch (event.type) {
    case 'assistant':
      return renderAssistantEvent(event, t0);
    case 'user':
      return renderUserEvent(event);
    case 'result':
      return renderResultEvent(event);
    default:
      // 'system' and any future/unrecognized event type: nothing worth a human line.
      return null;
  }
}

/**
 * Replays a whole recorded `stream-json` session (one JSON object per line — the raw shape
 * `stream.jsonl` stores) into its ordered human-rendered lines, per design.md's `run.log` — the
 * final, whole-session artifact `sink.finish()` (`attempt.ts`) writes once, at the end of an
 * attempt. `pnpm backlog:watch` no longer replays this batch form while a worker is running (see
 * `createLiveRenderer` below); it still applies here, to `run.log`, and to any offline replay of a
 * recorded session. The session's start time (`t0`) is taken from the first line that carries a
 * parseable `timestamp`; an unparseable line is skipped rather than aborting the whole replay (a
 * `run.log` should not go blank because one line was truncated mid-write).
 */
export function renderStream(lines: readonly string[]): string[] {
  const events = lines
    .map((line) => {
      try {
        return JSON.parse(line) as unknown;
      } catch {
        return null;
      }
    })
    .filter((event): event is unknown => event !== null);

  const t0 = findSessionStart(events);

  return events
    .map((event) => renderEvent(event, t0))
    .filter((line): line is string => line !== null);
}

function findSessionStart(events: readonly unknown[]): number {
  for (const event of events) {
    if (isRecord(event) && typeof event.timestamp === 'string') {
      const parsed = Date.parse(event.timestamp);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    }
  }
  return Date.now();
}

// ── createLiveRenderer — the incremental counterpart `watch.ts` feeds live ────────

export interface LiveRenderer {
  /**
   * Feeds one raw `stream.jsonl` line (already split off its trailing newline). Returns the
   * rendered line via `renderEvent`, or `null` when the event is silent or the line does not
   * parse as JSON — same tolerance `renderStream` has for a line truncated mid-write.
   */
  feed: (line: string) => string | null;
}

/**
 * Builds a `renderEvent`-based renderer for `pnpm backlog:watch`'s live tail of `stream.jsonl`
 * (T-30): each new line is rendered the instant it arrives, at O(1) cost per line — unlike
 * `renderStream`, it never re-renders the lines collected so far. `t0` is carried in closure state
 * and set once, from the first fed line whose `timestamp` parses — the same rule `findSessionStart`
 * applies to a whole recorded session, just derived incrementally instead of by scanning ahead.
 */
export function createLiveRenderer(): LiveRenderer {
  let t0: number | null = null;
  return {
    feed: (line) => {
      let event: unknown;
      try {
        event = JSON.parse(line);
      } catch {
        return null;
      }
      if (t0 === null && isRecord(event) && typeof event.timestamp === 'string') {
        const parsed = Date.parse(event.timestamp);
        if (!Number.isNaN(parsed)) {
          t0 = parsed;
        }
      }
      // `t0 ?? Date.now()`: the fallback never actually shapes a rendered line. `elapsedLabel`
      // (the only reader of `t0`) returns '+?s' on its OWN whenever `event.timestamp` itself fails
      // to parse — and that is the ONLY case `t0` can still be `null` here, since a parseable
      // timestamp on THIS event would already have set it, just above. A real `number` is required
      // by `renderEvent`'s signature regardless, so the fallback stays for that, not for its value.
      return renderEvent(event, t0 ?? Date.now());
    },
  };
}

// ── classifyStreamOutcome — terminal-outcome classification for `entry.ts`/`close.ts` ──────
//
// A worker's stream ends one of four ways (design.md's close diagram: "E -- needs-guidance,
// timeout, budget, crash --> SAVE"): it runs a full mechanical close (`completed`), or it never
// gets there because of a session-level failure the close's mechanical steps cannot evaluate —
// `needs-guidance` (found in the FINAL assistant text, per the executor's report-format contract),
// `budget` (the terminal `result` event reports `error_max_budget_usd`, Phase 1 spike 1.4's
// confirmed shape), or `crash` (the stream ends with no `result` event at all — task 3.19's
// crash fixture).

export const STREAM_OUTCOME = {
  COMPLETED: 'completed',
  NEEDS_GUIDANCE: 'needs-guidance',
  CRASH: 'crash',
  BUDGET: 'budget',
  /**
   * `is_error: true` with a `subtype` that itself says `'success'` (T-83, measured on T-13
   * intento-1: autocompact thrashing) — the CLI flags the result as a failure but names no
   * error-specific subtype for it. Never surface the literal `'success'` string as a failure
   * cause: a reader (the «Registro de ejecución» block, the `Blocked` comment) would read it as
   * the opposite of what happened.
   */
  UNNAMED_FAILURE: 'unnamed-failure',
} as const;

/**
 * One of the four named outcomes, or — for a terminal `result` that failed in a way this module has
 * no name for — the raw `subtype` the CLI reported. Anything other than `COMPLETED` is a failure.
 */
export type StreamOutcome = (typeof STREAM_OUTCOME)[keyof typeof STREAM_OUTCOME] | (string & {});

/** The `planClose` branch an outcome takes. The ONE place that decides what "success" means. */
export function planKindForOutcome(outcome: StreamOutcome): 'success' | 'failure' {
  return outcome === STREAM_OUTCOME.COMPLETED ? 'success' : 'failure';
}

function parseEvents(lines: readonly string[]): Array<Record<string, unknown>> {
  return lines
    .map((line) => {
      try {
        return JSON.parse(line) as unknown;
      } catch {
        return null;
      }
    })
    .filter(isRecord);
}

/** The LAST text block of the LAST assistant event — the executor's final report, if any. */
function lastAssistantText(events: readonly Record<string, unknown>[]): string {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event.type !== 'assistant') {
      continue;
    }
    const textBlocks = asContentBlocks(event.message).filter(
      (block): block is Record<string, unknown> & { text: string } => block.type === 'text' && typeof block.text === 'string',
    );
    if (textBlocks.length > 0) {
      return textBlocks[textBlocks.length - 1].text;
    }
  }
  return '';
}

/**
 * The LAST `result` event: a session emits one each time it ends a turn, also while it only waits for
 * a sub-agent, so an earlier one is neither its outcome nor its report. Measured on 14 of 94 attempts.
 */
const terminalResult = (events: ReturnType<typeof parseEvents>) =>
  events.findLast((event) => event.type === 'result');

const NEEDS_GUIDANCE_PATTERN = /status:\s*needs-guidance/i;

/**
 * Classifies a whole recorded (or live-captured) `stream-json` session into one terminal outcome.
 * `lines` is the raw, unparsed transport `renderStream` also consumes — a malformed line is
 * skipped, never aborts the classification (same resilience as `renderStream`).
 */
export function classifyStreamOutcome(lines: readonly string[]): StreamOutcome {
  const events = parseEvents(lines);
  const resultEvent = terminalResult(events);

  if (!resultEvent) {
    return STREAM_OUTCOME.CRASH;
  }
  if (resultEvent.subtype === 'error_max_budget_usd') {
    return STREAM_OUTCOME.BUDGET;
  }
  // Anything the CLI itself calls a failure is one, whatever its name: `error_max_turns` and every
  // future subtype used to fall through to COMPLETED, which sent a truncated session straight into
  // the success close (scope check, PR) instead of saving the work and blocking.
  if (resultEvent.is_error === true || (typeof resultEvent.subtype === 'string' && resultEvent.subtype !== 'success')) {
    if (typeof resultEvent.subtype !== 'string') {
      return STREAM_OUTCOME.CRASH;
    }
    // `is_error: true` but the subtype itself says 'success' (T-83): the CLI names no
    // error-specific subtype for this failure, so name it ourselves rather than echo 'success'.
    return resultEvent.subtype === 'success' ? STREAM_OUTCOME.UNNAMED_FAILURE : resultEvent.subtype;
  }
  if (NEEDS_GUIDANCE_PATTERN.test(lastAssistantText(events))) {
    return STREAM_OUTCOME.NEEDS_GUIDANCE;
  }
  return STREAM_OUTCOME.COMPLETED;
}

/**
 * The terminal `result` event's OWN `result` field — the worker's final account of what it did, as
 * opposed to `run.log`'s rendered lines (which `entry.ts`/`close.ts` never keep past the attempt).
 * T-6 measured that a `needs-guidance` close carried NO trace of this text at all: the `Blocked`
 * comment it builds had only the reason, the branch and the log path, so the worker's split summary
 * and its three design decisions survived only in `stream.jsonl`, unreadable from the board.
 *
 * `undefined` when the stream has no terminal `result` event (a crash), or that event's `result`
 * field is missing or not a string (an older or malformed capture) — a caller building a `Blocked`
 * comment then falls back to naming just the outcome, exactly as before this function existed.
 */
export function extractResultText(lines: readonly string[]): string | undefined {
  const events = parseEvents(lines);
  const resultEvent = terminalResult(events);
  return resultEvent && typeof resultEvent.result === 'string' ? resultEvent.result : undefined;
}
