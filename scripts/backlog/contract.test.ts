/**
 * TDD spec for the fixture contract (task 3.19).
 *
 * Runner: `node --import tsx --test scripts/backlog/contract.test.ts`
 *
 * Replays four recorded `stream-json` sessions under `__fixtures__/` — derived from the real
 * Phase 0 probe logs (`/private/tmp/.../scratchpad/probe-run.jsonl`), trimmed to <= 40 lines and
 * edited only at the terminal `result` event / final assistant text, per design.md's Testing
 * strategy — through BOTH `renderStream` (never throws, always returns human lines) and
 * `classifyStreamOutcome` + `planClose` (the classified outcome must produce the plan `entry.ts`
 * would actually build for it): `completed` -> a success plan starting at `board-check`;
 * `needs-guidance`/`crash`/`budget` -> a failure plan starting at `save-work` (a session-level
 * failure with no mechanical step attempted, exactly as `close.test.ts`'s
 * "starts the plan directly at save-work" case already covers for a hand-built input).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { planClose } from './close.js';
import { classifyStreamOutcome, planKindForOutcome, renderStream, STREAM_OUTCOME, type StreamOutcome } from './render.js';
import { LANE } from './types.js';

const FIXTURES_DIR = path.join(import.meta.dirname, '__fixtures__');

function readFixtureLines(name: string): string[] {
  const content = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
  return content.split('\n').filter((line) => line.trim().length > 0);
}

/**
 * `expectedPlan` is written out per fixture rather than read from `planKindForOutcome`: an
 * expectation computed by the function under test agrees with any bug that function has, so the
 * whole table would keep passing if a failure subtype were re-mapped to `success`.
 */
const FIXTURES: Array<{ file: string; expectedOutcome: StreamOutcome; expectedPlan: 'success' | 'failure' }> = [
  { file: 'stream-success.jsonl', expectedOutcome: STREAM_OUTCOME.COMPLETED, expectedPlan: 'success' },
  { file: 'stream-needs-guidance.jsonl', expectedOutcome: STREAM_OUTCOME.NEEDS_GUIDANCE, expectedPlan: 'failure' },
  { file: 'stream-crash.jsonl', expectedOutcome: STREAM_OUTCOME.CRASH, expectedPlan: 'failure' },
  { file: 'stream-budget.jsonl', expectedOutcome: STREAM_OUTCOME.BUDGET, expectedPlan: 'failure' },
  { file: 'stream-max-turns.jsonl', expectedOutcome: 'error_max_turns', expectedPlan: 'failure' },
];

// This suite checks the FIXTURE FILES themselves, not the code: a fixture that lost its content
// would make every suite below pass vacuously, and one that grew past design.md's 40-line budget
// stops being a readable record of a session.
describe('fixture hygiene — every recorded session is non-empty and within its line budget', () => {
  for (const { file } of FIXTURES) {
    it(`${file} is non-empty and stays within the <= 40 line budget`, () => {
      const lines = readFixtureLines(file);
      assert.ok(lines.length > 0, `${file} must not be empty`);
      assert.ok(lines.length <= 40, `${file} has ${lines.length} lines, over the 40-line budget`);
    });
  }
});

describe('classifyStreamOutcome — recorded fixtures', () => {
  for (const { file, expectedOutcome } of FIXTURES) {
    it(`classifies ${file} as ${expectedOutcome}`, () => {
      const lines = readFixtureLines(file);
      assert.equal(classifyStreamOutcome(lines), expectedOutcome);
    });
  }
});

describe('renderStream — recorded fixtures never throw, always render something', () => {
  for (const { file } of FIXTURES) {
    it(`renders ${file} without throwing`, () => {
      const lines = readFixtureLines(file);
      const rendered = renderStream(lines);
      assert.ok(Array.isArray(rendered));
      assert.ok(rendered.length > 0, `${file} rendered zero lines`);
    });
  }

  it('the success fixture renders its final result line', () => {
    const rendered = renderStream(readFixtureLines('stream-success.jsonl'));
    assert.ok(rendered.some((line) => line.startsWith('result success')));
  });

  it('the budget fixture renders its error_max_budget_usd result line', () => {
    const rendered = renderStream(readFixtureLines('stream-budget.jsonl'));
    assert.ok(rendered.some((line) => line.startsWith('result error_max_budget_usd')));
  });

  it('the crash fixture renders no result line at all (the stream simply stops)', () => {
    const rendered = renderStream(readFixtureLines('stream-crash.jsonl'));
    assert.ok(!rendered.some((line) => line.startsWith('result ')));
  });

  it('the needs-guidance fixture renders the final assistant text carrying the questions block', () => {
    const rendered = renderStream(readFixtureLines('stream-needs-guidance.jsonl'));
    assert.ok(rendered.some((line) => line.includes('needs-guidance')));
  });
});

describe('classified outcome -> the plan entry.ts would actually build', () => {
  // `planKindForOutcome` IS the mapping `entry.ts` applies, so it is the value UNDER TEST here —
  // the expectation comes from the FIXTURES table instead. A new failure subtype the mapping forgot
  // then shows up as a red test, not as a success plan both sides agree on.
  for (const { file, expectedOutcome, expectedPlan } of FIXTURES) {
    it(`${expectedOutcome} -> a ${expectedPlan} plan`, () => {
      const outcome = classifyStreamOutcome(readFixtureLines(file));
      assert.equal(outcome, expectedOutcome);
      assert.equal(planKindForOutcome(outcome), expectedPlan);

      const plan =
        expectedPlan === 'success'
          ? planClose({ outcome: 'success', lane: LANE.LOCAL })
          : planClose({
              outcome: 'failure',
              lane: LANE.LOCAL,
              reason: outcome,
              branch: 'task/AU-1',
              logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
              attempt: 1,
              pushSucceeded: true,
            });

      assert.equal(plan[0].kind, expectedPlan === 'success' ? 'board-check' : 'save-work');
    });
  }
});
