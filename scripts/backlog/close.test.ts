/**
 * TDD spec for `scripts/backlog/close.ts` (tasks 3.11/3.12).
 *
 * Runner: `node --import tsx --test scripts/backlog/close.test.ts`
 *
 * Covers `planClose`'s ordering per `specs/backlog-task-dispatcher/spec.md` — "Dispatch close
 * ordering" (success path), "Failure path preserves work before blocking" (save-before-release,
 * push-failure keeps the slot, the 3-attempt terminal cap); `checkScope`'s per-lane mechanical
 * verification (local: declared-files allowlist + security paths; frontier: forbidden-paths list)
 * per "Retry reuses the same branch and prior context" and
 * `specs/headless-harness-execution/spec.md` — "Security paths never dispatch to the local lane"
 * (the close-time re-check against the real diff); and `executeClose`'s actual save-before-release
 * call ordering through a recording runner, for both a mechanical-step failure mid-plan and a
 * session-level failure that starts the plan directly at `save-work`.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  checkScope,
  executeClose,
  FORBIDDEN_PATHS,
  planClose,
  type CloseRunners,
} from './close.js';
import { SECURITY_PATH_PATTERNS } from './guards.js';
import { LANE } from './types.js';

// ── planClose: success ordering ────────────────────────────────────────────────

describe('planClose — success path', () => {
  it('orders the local lane through scope-check, format/lint/test, reviewer, ac-check, PR, release, recompute, drain', () => {
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });
    assert.deepEqual(
      plan.map((step) => step.kind),
      ['scope-check', 'format-lint-test', 'reviewer', 'ac-check', 'open-pr', 'release-slot', 'recompute-parent', 'drain'],
    );
  });

  it('skips the extra reviewer on the frontier lane, going straight to ac-check', () => {
    const plan = planClose({ outcome: 'success', lane: LANE.FRONTIER });
    assert.deepEqual(
      plan.map((step) => step.kind),
      ['scope-check', 'format-lint-test', 'ac-check', 'open-pr', 'release-slot', 'recompute-parent', 'drain'],
    );
  });
});

// ── planClose: failure ordering ────────────────────────────────────────────────

describe('planClose — failure path', () => {
  it('a push success returns save-then-block-then-release (never release-then-save)', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scope-check-failed',
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: true,
    });
    assert.deepEqual(
      plan.map((step) => step.kind),
      ['save-work', 'block', 'release-slot'],
    );
  });

  it('a failed push keeps the slot held: save-work then block-keep-slot, no release-slot at all', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scope-check-failed',
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: false,
    });
    assert.deepEqual(
      plan.map((step) => step.kind),
      ['save-work', 'block-keep-slot'],
    );
    assert.ok(!plan.some((step) => step.kind === 'release-slot'));
  });

  it('carries the block comment fields: reason, branch, compareUrl, logPath, whatToDo, attempt+1', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scope-check-failed',
      question: '¿el fichero X estaba fuera de alcance a propósito?',
      branch: 'task/AU-1',
      compareUrl: 'https://github.com/org/repo/compare/main...task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: true,
    });
    const block = plan.find((step) => step.kind === 'block');
    assert.ok(block && block.kind === 'block');
    assert.equal(block.details.reason, 'scope-check-failed');
    assert.equal(block.details.question, '¿el fichero X estaba fuera de alcance a propósito?');
    assert.equal(block.details.branch, 'task/AU-1');
    assert.equal(block.details.compareUrl, 'https://github.com/org/repo/compare/main...task/AU-1');
    assert.equal(block.details.logPath, '.backlog/.dispatch/AU-1/intento-1/run.log');
    assert.equal(block.details.attempt, 2);
    assert.equal(block.details.terminal, false);
  });

  it('the third failed attempt sets a terminal block flag (no further retry)', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scoped-test-failed',
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-3/run.log',
      attempt: 3,
      pushSucceeded: true,
    });
    const block = plan.find((step) => step.kind === 'block');
    assert.ok(block && block.kind === 'block');
    assert.equal(block.details.terminal, true);
  });

  it('an attempt below the cap is not terminal', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scoped-test-failed',
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-2/run.log',
      attempt: 2,
      pushSucceeded: true,
    });
    const block = plan.find((step) => step.kind === 'block');
    assert.ok(block && block.kind === 'block');
    assert.equal(block.details.terminal, false);
  });
});

// ── checkScope ─────────────────────────────────────────────────────────────────

describe('checkScope', () => {
  it('local: passes when every changed file was declared and none is a security path', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['scripts/backlog/launch.ts', 'scripts/backlog/launch.test.ts'],
      declaredFiles: ['scripts/backlog/launch.ts', 'scripts/backlog/launch.test.ts'],
    });
    assert.equal(result.ok, true);
    assert.deepEqual(result.violatingFiles, []);
  });

  it('local: fails on an undeclared changed file', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['scripts/backlog/launch.ts', 'scripts/backlog/extra.ts'],
      declaredFiles: ['scripts/backlog/launch.ts'],
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.violatingFiles, ['scripts/backlog/extra.ts']);
  });

  it('local: fails on a declared-but-security-path file (close-time re-check)', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['backend/src/@app/o-auth/module.ts'],
      declaredFiles: ['backend/src/@app/o-auth/module.ts'],
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.violatingFiles, ['backend/src/@app/o-auth/module.ts']);
  });

  it('local: excludes .backlog/** from the check entirely', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['scripts/backlog/launch.ts', '.backlog/tasks/au-1.md'],
      declaredFiles: ['scripts/backlog/launch.ts'],
    });
    assert.equal(result.ok, true);
  });

  it('frontier: passes when nothing touches the forbidden-paths list, even undeclared files', () => {
    const result = checkScope({
      lane: LANE.FRONTIER,
      changedFiles: ['backend/src/@app/some-bc/module.ts', 'backend/src/@app/some-bc/new-file.ts'],
      declaredFiles: ['backend/src/@app/some-bc/module.ts'],
    });
    assert.equal(result.ok, true);
  });

  it('frontier: fails when a changed file matches the forbidden-paths list', () => {
    const result = checkScope({
      lane: LANE.FRONTIER,
      changedFiles: ['packages/cli/src/generator.ts'],
      declaredFiles: ['packages/cli/src/generator.ts'],
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.violatingFiles, ['packages/cli/src/generator.ts']);
  });

  it('FORBIDDEN_PATHS documents the frontier forbidden-paths list', () => {
    assert.deepEqual(FORBIDDEN_PATHS, [
      '.backlog/',
      'packages/cli/',
      '.claude/settings.json',
      '.husky/',
      'scripts/backlog/lanes/',
    ]);
  });

  it('reuses guards.ts SECURITY_PATH_PATTERNS for the local security re-check (single source of truth)', () => {
    assert.ok(SECURITY_PATH_PATTERNS.includes('o-auth/'));
  });
});

// ── executeClose: save-before-release ordering via a recording runner ────────

function recordingRunners(overrides: Partial<CloseRunners> = {}): { calls: string[]; runners: CloseRunners } {
  const calls: string[] = [];
  const runners: CloseRunners = {
    scopeCheck: () => {
      calls.push('scopeCheck');
      return { ok: true };
    },
    formatLintTest: () => {
      calls.push('formatLintTest');
      return { ok: true };
    },
    reviewer: () => {
      calls.push('reviewer');
      return { ok: true };
    },
    acCheck: () => {
      calls.push('acCheck');
      return { ok: true };
    },
    openPr: () => {
      calls.push('openPr');
      return { ok: true };
    },
    releaseSlot: () => {
      calls.push('releaseSlot');
    },
    recomputeParent: () => {
      calls.push('recomputeParent');
    },
    drain: () => {
      calls.push('drain');
    },
    saveWork: () => {
      calls.push('saveWork');
      return { pushSucceeded: true };
    },
    block: () => {
      calls.push('block');
    },
    blockKeepSlot: () => {
      calls.push('blockKeepSlot');
    },
    ...overrides,
  };
  return { calls, runners };
}

describe('executeClose', () => {
  it('runs the full happy path in order when every mechanical step passes', () => {
    const { calls, runners } = recordingRunners();
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
    });

    assert.deepEqual(calls, [
      'scopeCheck',
      'formatLintTest',
      'reviewer',
      'acCheck',
      'openPr',
      'releaseSlot',
      'recomputeParent',
      'drain',
    ]);
  });

  it('saves work BEFORE releasing when a mechanical step fails mid-plan (never release-then-save)', () => {
    const { calls, runners } = recordingRunners({
      scopeCheck: () => {
        calls.push('scopeCheck');
        return { ok: false, reason: 'scope-check-failed' };
      },
    });
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['scopeCheck', 'saveWork', 'block', 'releaseSlot']);
  });

  it('keeps the slot held when the WIP push fails (no releaseSlot call at all)', () => {
    const { calls, runners } = recordingRunners({
      formatLintTest: () => {
        calls.push('formatLintTest');
        return { ok: false, reason: 'lint-failed' };
      },
      saveWork: () => {
        calls.push('saveWork');
        return { pushSucceeded: false };
      },
    });
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['scopeCheck', 'formatLintTest', 'saveWork', 'blockKeepSlot']);
    assert.ok(!calls.includes('releaseSlot'));
  });

  it('a rejected local reviewer also saves before blocking', () => {
    const { calls, runners } = recordingRunners({
      reviewer: () => {
        calls.push('reviewer');
        return { ok: false, reason: 'reviewer-rejected', question: 'AC 2 no cubierto, ¿se descarta?' };
      },
    });
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 2,
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-2/run.log',
    });

    assert.deepEqual(calls, ['scopeCheck', 'formatLintTest', 'reviewer', 'saveWork', 'block', 'releaseSlot']);
  });

  it('a session-level failure (needs-guidance/timeout/crash) starts the plan directly at save-work', () => {
    const { calls, runners } = recordingRunners();
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'needs-guidance',
      question: 'no pude resolver el permiso denegado',
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: true,
    });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/AU-1',
      logPath: '.backlog/.dispatch/AU-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['saveWork', 'block', 'releaseSlot']);
  });
});
