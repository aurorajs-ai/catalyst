/**
 * TDD spec for `scripts/backlog/close.ts` (tasks 3.11/3.12).
 *
 * Runner: `node --import tsx --test scripts/backlog/close.test.ts`
 *
 * Covers `planClose`'s ordering per `specs/backlog-task-dispatcher/spec.md` — "Dispatch close
 * ordering" (success path), "Failure path preserves work before blocking" (save-before-release,
 * push-failure keeps the slot, the terminal attempt cap); `checkScope`'s per-lane mechanical
 * verification (local: declared-files allowlist + security paths; frontier: forbidden-paths list)
 * per "Retry reuses the same branch and prior context" and
 * `specs/headless-harness-execution/spec.md` — "Security paths never dispatch to the local lane"
 * (the close-time re-check against the real diff); and `executeClose`'s actual save-before-release
 * call ordering through a recording runner, for both a mechanical-step failure mid-plan and a
 * session-level failure that starts the plan directly at `save-work`.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildAttemptCommitMessage,
  buildPrCreateArgs,
  buildPrTitle,
  buildWipCommitMessage,
  checkBoardIntegrity,
  checkBranchNotMerged,
  checkScope,
  collectAttemptDiff,
  composePrBody,
  evaluateAcceptanceGate,
  executeClose,
  findOpenPrUrl,
  formatBlockComment,
  needsGuidanceQuestion,
  parseMirroredRoots,
  planClose,
  planMechanicalChecks,
  resolveBaseBranch,
  resolveBaseRef,
  runMirrorRegen,
  runScopeCheck,
  sanitizeCommentBody,
  touchesMirroredRoot,
  type CloseRunners,
} from './close.js';
import { resolveBranch } from './slots.js';
import { EXECUTION_PATH, LANE, TASK_STATUS, TIER, type Task } from './types.js';

/** This checkout's root — `scripts/backlog/` is two levels down from it. */
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

// ── planClose: success ordering ────────────────────────────────────────────────

describe('planClose — success path', () => {
  it('orders the local lane through board-check, scope, format/lint/test, reviewer, ac-check, PR, release, recompute, drain', () => {
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });
    assert.deepEqual(
      plan.map((step) => step.kind),
      [
        'board-check',
        'scope-check',
        'format-lint-test',
        'mirror-regen',
        'reviewer',
        'ac-check',
        'open-pr',
        'release-slot',
        'recompute-parent',
        'drain',
      ],
    );
  });

  it('skips the extra reviewer on the frontier lane, going straight to ac-check', () => {
    const plan = planClose({ outcome: 'success', lane: LANE.FRONTIER });
    assert.deepEqual(
      plan.map((step) => step.kind),
      [
        'board-check',
        'scope-check',
        'format-lint-test',
        'mirror-regen',
        'ac-check',
        'open-pr',
        'release-slot',
        'recompute-parent',
        'drain',
      ],
    );
  });

  // J5: it runs FIRST because every step after it trusts the board — the scope check reads the
  // declared files, the triad the test command, the gate and the reviewer the criteria.
  it('checks the board before any step that trusts what the board says', () => {
    const kinds = planClose({ outcome: 'success', lane: LANE.LOCAL }).map((step) => step.kind);
    assert.equal(kinds[0], 'board-check');
  });

  // The mirror regen sits between the triad and the reviewer, and BOTH edges are load-bearing:
  //   - AFTER `format-lint-test`, because that step runs `prettier --write` over the attempt's own
  //     source files. A mirror regenerated before it would be a byte-copy of the UNFORMATTED source
  //     and would be stale again the moment the triad rewrote it.
  //   - BEFORE `reviewer` and `ac-check`, because the reviewer judges the diff that will actually be
  //     pushed. Regenerating after it would put files in the PR that no reviewer ever saw.
  //   - AFTER `scope-check`, which is what keeps `packages/cli/` forbidden for the WORKER: the scope
  //     verdict is taken over the pre-regen file set, so a hand-written mirror edit is still a
  //     violation and the dispatcher-owned output arrives after the judging is done.
  for (const lane of [LANE.LOCAL, LANE.FRONTIER] as const) {
    it(`places mirror-regen after the triad and before the reviewer/AC gate on the ${lane} lane`, () => {
      const kinds = planClose({ outcome: 'success', lane }).map((step) => step.kind);
      assert.equal(kinds[kinds.indexOf('format-lint-test') + 1], 'mirror-regen');
      assert.ok(kinds.indexOf('scope-check') < kinds.indexOf('mirror-regen'));
      assert.ok(kinds.indexOf('mirror-regen') < kinds.indexOf('ac-check'));
      assert.ok(kinds.indexOf('mirror-regen') < kinds.indexOf('open-pr'));
    });
  }
});

// ── planClose: failure ordering ────────────────────────────────────────────────

describe('planClose — failure path', () => {
  it('a push success returns save-then-block-then-release (never release-then-save)', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scope-check-failed',
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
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
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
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
      branch: 'task/T-1',
      compareUrl: 'https://github.com/org/repo/compare/main...task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: true,
    });
    const block = plan.find((step) => step.kind === 'block');
    assert.ok(block && block.kind === 'block');
    assert.equal(block.details.reason, 'scope-check-failed');
    assert.equal(block.details.question, '¿el fichero X estaba fuera de alcance a propósito?');
    assert.equal(block.details.branch, 'task/T-1');
    assert.equal(block.details.compareUrl, 'https://github.com/org/repo/compare/main...task/T-1');
    assert.equal(block.details.logPath, '.backlog/.dispatch/T-1/intento-1/run.log');
    assert.equal(block.details.attempt, 2);
    assert.equal(block.details.terminal, false);
  });

  it('the third failed attempt sets a terminal block flag (no further retry)', () => {
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'scoped-test-failed',
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-3/run.log',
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
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-2/run.log',
      attempt: 2,
      pushSucceeded: true,
    });
    const block = plan.find((step) => step.kind === 'block');
    assert.ok(block && block.kind === 'block');
    assert.equal(block.details.terminal, false);
  });
});

// ── checkBranchNotMerged (T-8 point 4) ─────────────────────────────────────────

// Measured incident: two late commits of T-6.3 were pushed to a branch whose PR was already
// merged, so they never reached the parent and were silently lost. `checkBranchNotMerged` is the
// gate a caller runs BEFORE any push: it reuses the SAME `isPrMerged(branch): boolean` seam
// `maintenance.ts` already asks GitHub with (`realGh`'s collaborator), rather than adding a second
// way to ask the same question.
describe('checkBranchNotMerged', () => {
  it('returns null (proceed as normal) when the branch has no merged PR', () => {
    const asked: string[] = [];
    const plan = checkBranchNotMerged({
      branch: 'task/T-12',
      isPrMerged: (branch) => {
        asked.push(branch);
        return false;
      },
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
      attempt: 1,
    });
    assert.equal(plan, null);
    assert.deepEqual(asked, ['task/T-12']);
  });

  it('returns a block-keep-slot-only plan when the branch already has a merged PR — no save-work, no release', () => {
    const plan = checkBranchNotMerged({
      branch: 'task/T-12',
      isPrMerged: () => true,
      logPath: '.backlog/.dispatch/T-12/intento-2/run.log',
      attempt: 2,
    });
    assert.ok(plan);
    assert.deepEqual(
      plan.map((step) => step.kind),
      ['block-keep-slot'],
    );
    const step = plan[0];
    assert.ok(step.kind === 'block-keep-slot');
    assert.equal(step.details.reason, 'branch-already-merged');
    assert.match(step.details.question ?? '', /task\/T-12/);
    assert.equal(step.details.branch, 'task/T-12');
    assert.equal(step.details.logPath, '.backlog/.dispatch/T-12/intento-2/run.log');
    // The attempt that DISCOVERED the merge is 2; a retry (were one ever queued from here) would
    // be attempt 3 — same `attempt + 1` convention `buildBlockDetails` uses everywhere else.
    assert.equal(step.details.attempt, 3);
  });

  it('marks the block terminal once the discovering attempt already reached the cap', () => {
    const plan = checkBranchNotMerged({
      branch: 'task/T-1',
      isPrMerged: () => true,
      logPath: '.backlog/.dispatch/T-1/intento-3/run.log',
      attempt: 3,
      maxAttempts: 3,
    });
    assert.ok(plan);
    const step = plan[0];
    assert.ok(step.kind === 'block-keep-slot');
    assert.equal(step.details.terminal, true);
  });
});

describe('executeClose — a plan that starts directly at block-keep-slot (branch already merged)', () => {
  it('calls ONLY blockKeepSlot — never saveWork (that would push), never releaseSlot', () => {
    const { calls, runners } = recordingRunners();
    const plan = checkBranchNotMerged({
      branch: 'task/T-12',
      isPrMerged: () => true,
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
      attempt: 1,
    });
    assert.ok(plan);

    const executed = executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/T-12',
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
    });

    assert.deepEqual(executed, ['blockKeepSlot']);
    assert.deepEqual(calls, ['blockKeepSlot']);
  });

  // `block` (as opposed to `block-keep-slot`) is not produced by `checkBranchNotMerged` today — it
  // always keeps the slot, since nothing was ever pushed to release safely against — but the
  // executor's handling of a plan that starts directly at `block` is exercised here anyway: it used
  // to be dead code (`planClose` always put `save-work` ahead of it), and a plan reaching it
  // directly now must still call the runner instead of silently doing nothing.
  it('a plan starting directly at block (no save-work ahead of it) still calls the block runner', () => {
    const { calls, runners } = recordingRunners();
    const details = {
      reason: 'example',
      branch: 'task/T-12',
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
      whatToDo: 'n/a',
      attempt: 2,
      terminal: false,
    };
    const executed = executeClose([{ kind: 'block', details }], runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/T-12',
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
    });
    assert.deepEqual(executed, ['block']);
    assert.deepEqual(calls, ['block']);
  });
});

// ── checkScope ─────────────────────────────────────────────────────────────────

describe('checkScope', () => {
  it('local: passes when every changed file was declared and none is a security path', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: [
        'backend/src/@app/some-bc/x.service.ts',
        'backend/src/@app/some-bc/x.service.spec.ts',
      ],
      declaredFiles: [
        'backend/src/@app/some-bc/x.service.ts',
        'backend/src/@app/some-bc/x.service.spec.ts',
      ],
    });
    assert.equal(result.ok, true);
    assert.deepEqual(result.violatingFiles, []);
  });

  it('local: fails on an undeclared changed file', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['backend/src/@app/some-bc/x.service.ts', 'backend/src/@app/some-bc/extra.ts'],
      declaredFiles: ['backend/src/@app/some-bc/x.service.ts'],
    });
    assert.equal(result.ok, false);
    assert.deepEqual(result.violatingFiles, ['backend/src/@app/some-bc/extra.ts']);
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

  // K6: `.backlog/` used to be stripped from the diff before the check, on the theory that a slot
  // never touches its own board copy. Nothing enforced that theory — and a worker that DID write
  // there rewrote the criteria the close judges it against, silently. It is a violation on both
  // lanes now: the dispatcher owns board state, and the wrapper is the only way in.
  for (const lane of [LANE.LOCAL, LANE.FRONTIER]) {
    it(`${lane}: reports a change to the slot own .backlog copy as a violation`, () => {
      const result = checkScope({
        lane,
        changedFiles: ['backend/src/@app/some-bc/x.service.ts', '.backlog/tasks/t-1.md'],
        declaredFiles: ['backend/src/@app/some-bc/x.service.ts'],
      });
      assert.equal(result.ok, false);
      assert.deepEqual(result.violatingFiles, ['.backlog/tasks/t-1.md']);
    });
  }

  it('frontier: passes when nothing touches the forbidden-paths list, even undeclared files', () => {
    const result = checkScope({
      lane: LANE.FRONTIER,
      changedFiles: ['backend/src/@app/some-bc/module.ts', 'backend/src/@app/some-bc/new-file.ts'],
      declaredFiles: ['backend/src/@app/some-bc/module.ts'],
    });
    assert.equal(result.ok, true);
  });

  // H5: the local lane checked only the DECLARED-files allowlist plus security paths, so a task
  // that declared `.husky/pre-commit` (or `package.json`, or `scripts/`) passed the close — and the
  // dispatcher's own commits then executed hooks the worker had just written.
  for (const forbidden of [
    '.husky/pre-commit',
    '.claude/settings.json',
    '.claude/hooks/inject-prompt-context.ts',
    'scripts/backlog/dispatch.ts',
    'package.json',
    'backend/package.json',
    'pnpm-lock.yaml',
    'packages/cli/src/generator.ts',
  ]) {
    it(`local: fails on ${forbidden} even when the task declared it`, () => {
      const result = checkScope({
        lane: LANE.LOCAL,
        changedFiles: [forbidden],
        declaredFiles: [forbidden],
      });
      assert.equal(result.ok, false);
      assert.deepEqual(result.violatingFiles, [forbidden]);
    });
  }

  it('local: still passes ordinary declared product code', () => {
    const result = checkScope({
      lane: LANE.LOCAL,
      changedFiles: ['backend/src/@app/some-bc/x.service.ts'],
      declaredFiles: ['backend/src/@app/some-bc/x.service.ts'],
    });
    assert.equal(result.ok, true);
  });

  // The dispatcher is what JUDGES the attempt: its guards, its close, its lane settings and its
  // wrapper. A frontier worker rewriting any of it edits its own examiner, and only `lanes/` used to
  // be off limits.
  for (const forbidden of [
    'scripts/backlog/close.ts',
    'scripts/backlog/guards.ts',
    'scripts/backlog/worker-edit.ts',
    'scripts/backlog/lanes/local.settings.json',
  ]) {
    it(`frontier: fails on ${forbidden} — the whole dispatcher, not only its lane profiles`, () => {
      const result = checkScope({
        lane: LANE.FRONTIER,
        changedFiles: [forbidden],
        declaredFiles: [forbidden],
      });
      assert.equal(result.ok, false);
      assert.deepEqual(result.violatingFiles, [forbidden]);
    });
  }

  // N1: the project `PostToolUse` hook executes `$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts`
  // on every Write/Edit, and `CLAUDE_PROJECT_DIR` is the SLOT — so a hook the worker writes there is
  // code the harness runs as the worker on its very next edit. `.claude/scripts/` runs the same way
  // from `SessionStart`, and `CLAUDE.md` is the instruction file every later reader (a dispatched
  // worker included) treats as law. All three are refused on BOTH lanes, declared or not.
  for (const lane of [LANE.LOCAL, LANE.FRONTIER]) {
    for (const forbidden of [
      '.claude/hooks/format-with-prettier.ts',
      '.claude/hooks/x.ts',
      '.claude/scripts/generate-skills-index.ts',
      // P2 (round 9): `.claude/settings.json` is a substring pattern and `settings.local.json` is
      // NOT a superstring of it, so the local overlay — same hooks, same permissions, and the file
      // Claude Code actually reads last — went unchecked on both lanes.
      '.claude/settings.local.json',
      'CLAUDE.md',
      'backend/CLAUDE.md',
    ]) {
      it(`${lane}: fails on ${forbidden} — it governs or runs the harness itself`, () => {
        const result = checkScope({ lane, changedFiles: [forbidden], declaredFiles: [forbidden] });
        assert.equal(result.ok, false);
        assert.deepEqual(result.violatingFiles, [forbidden]);
      });
    }
  }

  // `CLAUDE.md` is matched by BASENAME, not as a substring: a substring pattern would also swallow
  // an unrelated file whose name merely contains it.
  it('frontier: still passes a file whose name only contains the CLAUDE.md pattern', () => {
    const result = checkScope({
      lane: LANE.FRONTIER,
      changedFiles: ['docs/claude.mdx'],
      declaredFiles: ['docs/claude.mdx'],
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

  // M3: the dependency graph and the installed tree are the ENVIRONMENT the close itself runs in —
  // its Prettier, its barrels lint, its `pnpm test`. A worker that rewrites a `package.json`
  // script or the lockfile changes what the dispatcher executes moments later, so this is a
  // both-lanes rule; it used to be local-only, leaving the frontier lane (the wider grant) able to
  // do it. The nested case is the one a prefix match would miss: patterns are matched as
  // SUBSTRINGS, which is what makes `backend/package.json` a hit.
  for (const forbidden of [
    'package.json',
    'backend/package.json',
    'packages/core-front/package.json',
    'pnpm-lock.yaml',
    'node_modules/.bin/prettier',
    'backend/node_modules/tsx/package.json',
  ]) {
    it(`frontier: fails on ${forbidden} — the close runs in the environment those files define`, () => {
      const result = checkScope({
        lane: LANE.FRONTIER,
        changedFiles: [forbidden],
        declaredFiles: [forbidden],
      });
      assert.equal(result.ok, false);
      assert.deepEqual(result.violatingFiles, [forbidden]);
    });
  }
});

// ── executeClose: save-before-release ordering via a recording runner ────────

function recordingRunners(overrides: Partial<CloseRunners> = {}): {
  calls: string[];
  runners: CloseRunners;
} {
  const calls: string[] = [];
  const runners: CloseRunners = {
    boardCheck: () => {
      calls.push('boardCheck');
      return { ok: true };
    },
    scopeCheck: () => {
      calls.push('scopeCheck');
      return { ok: true };
    },
    formatLintTest: () => {
      calls.push('formatLintTest');
      return { ok: true };
    },
    mirrorRegen: () => {
      calls.push('mirrorRegen');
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
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, [
      'boardCheck',
      'scopeCheck',
      'formatLintTest',
      'mirrorRegen',
      'reviewer',
      'acCheck',
      'openPr',
      'releaseSlot',
      'recomputeParent',
      'drain',
    ]);
  });

  // J5: a tampered board fails the attempt like any other mechanical step — work saved, task
  // blocked — and nothing that reads the board afterwards ever runs.
  it('stops the whole close at board-check and saves before blocking', () => {
    const { calls, runners } = recordingRunners({
      boardCheck: () => {
        calls.push('boardCheck');
        return { ok: false, reason: 'ac-tampered', question: 'los criterios cambiaron' };
      },
    });

    const executed = executeClose(planClose({ outcome: 'success', lane: LANE.LOCAL }), runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(executed, ['boardCheck', 'saveWork', 'block', 'releaseSlot']);
    assert.ok(!calls.includes('scopeCheck'));
    assert.ok(!calls.includes('openPr'));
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
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['boardCheck', 'scopeCheck', 'saveWork', 'block', 'releaseSlot']);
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
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, [
      'boardCheck',
      'scopeCheck',
      'formatLintTest',
      'saveWork',
      'blockKeepSlot',
    ]);
    assert.ok(!calls.includes('releaseSlot'));
  });

  it('a rejected local reviewer also saves before blocking', () => {
    const { calls, runners } = recordingRunners({
      reviewer: () => {
        calls.push('reviewer');
        return {
          ok: false,
          reason: 'reviewer-rejected',
          question: 'AC 2 no cubierto, ¿se descarta?',
        };
      },
    });
    const plan = planClose({ outcome: 'success', lane: LANE.LOCAL });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 2,
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-2/run.log',
    });

    assert.deepEqual(calls, [
      'boardCheck',
      'scopeCheck',
      'formatLintTest',
      'mirrorRegen',
      'reviewer',
      'saveWork',
      'block',
      'releaseSlot',
    ]);
  });

  it('a session-level failure (needs-guidance/timeout/crash) starts the plan directly at save-work', () => {
    const { calls, runners } = recordingRunners();
    const plan = planClose({
      outcome: 'failure',
      lane: LANE.LOCAL,
      reason: 'needs-guidance',
      question: 'no pude resolver el permiso denegado',
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
      attempt: 1,
      pushSucceeded: true,
    });

    executeClose(plan, runners, {
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['saveWork', 'block', 'releaseSlot']);
  });
});

// ── resolveBaseRef / runScopeCheck / buildPrCreateArgs / planMechanicalChecks ──

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'T-12',
  status: TASK_STATUS.QUEUED,
  tier: TIER.MINOR,
  lane: LANE.LOCAL,
  path: EXECUTION_PATH.DIRECT,
  filesToTouch: [],
  testCommand: null,
  acceptanceCriteria: [],
  definitionOfDone: [],
  dependsOn: [],
  attempts: 0,
  priority: 0,
  createdAt: 0,
  updatedAt: 0,
  ...overrides,
});

// ── J5: the board still says what it said at launch ───────────────────────────

const boardView = (
  parts: {
    status?: string;
    ac?: string[];
    dod?: string[];
    title?: string;
    files?: string[];
    test?: string;
    parent?: string;
  } = {},
): string =>
  [
    `Task T-12 - ${parts.title ?? 'A task'}`,
    '',
    `Status: ${parts.status ?? 'In Progress'}`,
    ...(parts.parent ? [`Parent: ${parts.parent} - The parent task`] : []),
    '',
    `Files to touch: ${(parts.files ?? ['backend/src/@app/x.service.ts']).join(', ')}`,
    `Test command: ${parts.test ?? 'pnpm --filter aurora-back test'}`,
    '',
    'Acceptance Criteria:',
    '--------------------------------------------------',
    ...(parts.ac ?? ['AC one', 'AC two']).map((text, index) => `- [x] #${index + 1} ${text}`),
    '',
    'Definition of Done:',
    '--------------------------------------------------',
    ...(parts.dod ?? ['Scoped tests pass']).map((text, index) => `- [x] #${index + 1} ${text}`),
    '',
  ].join('\n');

const snapshotTask = (overrides: Partial<Task> = {}): Task =>
  baseTask({
    title: 'A task',
    filesToTouch: ['backend/src/@app/x.service.ts'],
    testCommand: 'pnpm --filter aurora-back test',
    acceptanceCriteria: ['AC one', 'AC two'],
    definitionOfDone: ['Scoped tests pass'],
    ...overrides,
  });

describe('checkBoardIntegrity', () => {
  it('passes when the status is still In Progress and no checklist text moved', () => {
    assert.deepEqual(checkBoardIntegrity({ taskText: boardView(), task: snapshotTask() }), {
      ok: true,
    });
  });

  // J5(c): the worker holds a `backlog task edit` grant on its own task for its whole run. Setting
  // itself to Done makes the maintenance sweep read a finished task nobody verified; setting itself
  // to Queued makes the next pass dispatch it again while this close is still running.
  for (const status of ['Done', 'Queued', 'Blocked', 'To Do']) {
    it(`fails the attempt when the worker left the task in ${status}`, () => {
      const result = checkBoardIntegrity({ taskText: boardView({ status }), task: snapshotTask() });
      assert.equal(result.ok, false);
      assert.equal(result.reason, 'status-changed-by-worker');
      assert.match(result.question ?? '', new RegExp(status));
    });
  }

  // J5(b): rewriting a criterion is grading your own exam — the pre-PR gate and the reviewer both
  // judge the attempt against exactly these texts.
  it('fails when an acceptance criterion was rewritten', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ ac: ['AC one', 'AC two but easier'] }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /AC two/);
  });

  it('fails when an acceptance criterion was removed', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ ac: ['AC one'] }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
  });

  it('fails when a Definition-of-Done item was rewritten', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ dod: ['Nothing in particular'] }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
  });

  // K1: the criteria were not the only text the attempt is judged against. The TITLE is what the PR
  // is named after, `Files to touch:` is the allowlist the scope check runs, and `Test command:` is
  // what the triad executes — a worker that rewrote any of the three would be judged against a
  // contract it authored itself, so the gate compares them against the launch snapshot too.
  it('fails when the title was rewritten', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ title: 'Something easier' }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /Something easier/);
  });

  it('fails when the declared Files to touch changed', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({
        files: ['backend/src/@app/x.service.ts', 'backend/src/@app/y.service.ts'],
      }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /y\.service\.ts/);
  });

  it('fails when the declared Test command changed', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ test: 'pnpm --filter aurora-back test -- nothing.spec.ts' }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /nothing\.spec\.ts/);
  });

  // M2: the parent is the rest of the contract nothing re-read. It decides the PR's base branch
  // (`resolveBaseBranch`) and the ref the attempt is diffed against, so a `Parent:` that appeared
  // after launch opens the PR against a branch the task never declared — and one that vanished
  // diffs a child against `main`, reporting every file the parent already changed as this
  // attempt's scope violation.
  it('fails when a Parent appeared on the board after launch', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ parent: 'T-42' }),
      task: snapshotTask(),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /Parent/);
    assert.match(result.question ?? '', /T-42/);
  });

  it('fails when the Parent the task was launched with disappeared', () => {
    const result = checkBoardIntegrity({
      taskText: boardView(),
      task: snapshotTask({ parentId: 'T-10' }),
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ac-tampered');
    assert.match(result.question ?? '', /Parent/);
  });

  it('passes when the Parent still reads as it did at launch', () => {
    assert.deepEqual(
      checkBoardIntegrity({
        taskText: boardView({ parent: 'T-10' }),
        task: snapshotTask({ parentId: 'T-10' }),
      }),
      { ok: true },
    );
  });

  // K10: `ac-tampered` used to blame the worker outright. A person editing the board while an
  // attempt runs produces exactly the same drift, and the remedy is the same either way.
  it('attributes the drift to the worker OR a person, and says re-queueing re-snapshots it', () => {
    const result = checkBoardIntegrity({
      taskText: boardView({ title: 'Renamed by a person' }),
      task: snapshotTask(),
    });
    assert.match(result.question ?? '', /persona/i);
    assert.match(result.question ?? '', /instantánea|encolar/i);
  });

  // The whole point of re-reading: the worker is SUPPOSED to tick its criteria as it works.
  it('ignores the checked state entirely — ticking is the worker job, not tampering', () => {
    const unticked = boardView().replace(/- \[x\]/g, '- [ ]');
    assert.deepEqual(checkBoardIntegrity({ taskText: unticked, task: snapshotTask() }), {
      ok: true,
    });
  });

  it('fails closed on an unreadable view rather than passing an attempt it could not verify', () => {
    const result = checkBoardIntegrity({ taskText: '', task: snapshotTask() });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'status-changed-by-worker');
  });
});

describe('resolveBaseBranch / resolveBaseRef', () => {
  it('resolves a top-level task to main, and diffs it against the REMOTE-tracking ref', () => {
    assert.equal(resolveBaseBranch(baseTask()), 'main');
    assert.equal(resolveBaseRef(baseTask()), 'origin/main');
  });

  it("resolves a subtask to its parent's branch, never to main", () => {
    assert.equal(resolveBaseBranch(baseTask({ parentId: 'T-10' })), 'task/T-10');
    assert.equal(resolveBaseRef(baseTask({ parentId: 'T-10' })), 'origin/task/T-10');
  });

  // T-14 regression (T-4.1, 2026-09-08): the close used to assume `task/<parentId>` unconditionally
  // while `slots.ts`'s `resolveBranch` silently fell back to `origin/main` when that branch was not
  // yet on the remote — so dispatch branched a subtask off ONE ref and the close measured its diff
  // and opened its PR against ANOTHER.
  //
  // What this test actually locks: for a subtask whose parent branch IS on the remote, `slots.ts`'s
  // `resolveBranch` and `close.ts`'s `resolveBaseRef` produce the SAME string. That is a black-box
  // equality check on the happy path — it catches a future regression where either function's OUTPUT
  // changes, but it does NOT prove the two share one implementation: a reviewer (T-14 fix round)
  // replaced `resolveBaseBranch`'s body with an independent copy of the same `task.parentId ? … :
  // …` expression, reimplementing rather than calling `taskBaseBranch`, and this test kept passing —
  // the two answers still agreed, they just agreed by coincidence instead of by construction. The
  // "one place" property is enforced by code review of `resolveBaseBranch`'s body (it calls
  // `guards.ts`'s `taskBaseBranch`), not by this assertion; nothing here — deliberately, since this
  // suite has no module-mocking convention — verifies that call actually happens.
  it("never diverges from slots.ts's resolveBranch on a subtask whose parent branch exists", () => {
    const task = baseTask({ parentId: 'T-10' });
    const dispatchBase = resolveBranch({
      taskId: task.id,
      parentId: task.parentId,
      remoteBranches: ['main', 'task/T-10'],
    }).base;
    assert.equal(dispatchBase, resolveBaseRef(task));
  });

  // T-15: the close must measure a subtask against its parent's REAL branch — the same
  // `tasksById`-driven resolution `guards.ts`'s `taskBaseBranch` now performs — not just the
  // `task/<parentId>` deduction. `tasksById` is optional so every test above (no board in hand)
  // keeps resolving `task/<parentId>`, unchanged.
  it("resolves a subtask to its parent's DECLARED branch when tasksById carries one", () => {
    const tasksById = { 'T-10': baseTask({ id: 'T-10', declaredBranch: 'fix/parent-branch-resolution' }) };
    const task = baseTask({ parentId: 'T-10' });
    assert.equal(resolveBaseBranch(task, tasksById), 'fix/parent-branch-resolution');
    assert.equal(resolveBaseRef(task, tasksById), 'origin/fix/parent-branch-resolution');
  });

  it("never diverges from slots.ts's resolveBranch when the parent declared a real branch", () => {
    const tasksById = { 'T-10': baseTask({ id: 'T-10', declaredBranch: 'fix/parent-branch-resolution' }) };
    const task = baseTask({ parentId: 'T-10' });
    const dispatchBase = resolveBranch({
      taskId: task.id,
      parentId: task.parentId,
      tasksById,
      remoteBranches: ['main', 'fix/parent-branch-resolution'],
    }).base;
    assert.equal(dispatchBase, resolveBaseRef(task, tasksById));
  });
});

// ── mirror-regen: the CLI scaffold mirror the drift gate compares against ─────

/**
 * Measured defect (PR #96, dispatched task T-3): the worker edited `backend/src/@app/iam/**` and
 * `frontend/src/app/domains/admin/apps/iam/**`, both of which the packager mirrors into
 * `packages/cli/src/templates/**`. The PR failed the `Check mirror <-> source drift` CI gate, and
 * the worker could not possibly fix it — `packages/cli/` is in `FORBIDDEN_PATHS`, correctly, since
 * the generator is not a dispatched worker's business. Nobody regenerated the mirror either, so any
 * dispatched task touching a mirrored root could never pass CI on its own.
 */
const DRIFT_CHECK_WORKFLOW_FIXTURE = `name: CLI template drift check

on:
  pull_request:
    paths:
      - 'backend/**'
      - 'frontend/**'
      - 'package.json'
      - 'docs/**'
      - 'cliter/harness-rules-index.json'
      - '.github/workflows/cli-template-drift-check.yml'

jobs:
  check:
    runs-on: ubuntu-latest
`;

describe('parseMirroredRoots', () => {
  it("reads the roots off the drift-check workflow's own paths: filter", () => {
    assert.deepEqual(parseMirroredRoots(DRIFT_CHECK_WORKFLOW_FIXTURE), [
      'backend/**',
      'frontend/**',
      'package.json',
      'docs/**',
      'cliter/harness-rules-index.json',
      '.github/workflows/cli-template-drift-check.yml',
    ]);
  });

  // The mirror is the packager's OUTPUT, never one of its source roots: were `packages/cli/**` ever
  // added to that filter, a mirror file appearing in the diff would make the step regenerate again.
  it('drops packages/cli/** — the mirror is output, not a source root', () => {
    const withMirrorRoot = DRIFT_CHECK_WORKFLOW_FIXTURE.replace(
      "      - 'backend/**'",
      "      - 'backend/**'\n      - 'packages/cli/**'",
    );
    const roots = parseMirroredRoots(withMirrorRoot);
    assert.ok(roots.includes('backend/**'));
    assert.ok(!roots.includes('packages/cli/**'));
  });

  it('returns nothing when the workflow carries no paths: list at all', () => {
    assert.deepEqual(parseMirroredRoots('name: something else\non:\n  pull_request:\n'), []);
  });

  // The real file, not a fixture: `scripts/packager/drift-check-paths.test.mjs` already keeps that
  // list in lockstep with `copyMonorepo()`, which is exactly why it is the runtime source of truth
  // here instead of a second hardcoded copy of the roots inside the dispatcher.
  it('parses the repository real workflow, covering backend and frontend', () => {
    const roots = parseMirroredRoots(
      fs.readFileSync(
        path.join(REPO_ROOT, '.github', 'workflows', 'cli-template-drift-check.yml'),
        'utf8',
      ),
    );
    assert.ok(roots.includes('backend/**'), 'backend/** must be a mirrored root');
    assert.ok(roots.includes('frontend/**'), 'frontend/** must be a mirrored root');
    assert.ok(!roots.some((root) => root.startsWith('packages/cli')));
  });
});

describe('touchesMirroredRoot', () => {
  const roots = parseMirroredRoots(DRIFT_CHECK_WORKFLOW_FIXTURE);

  it('is false when nothing the attempt changed lives under a mirrored root', () => {
    assert.equal(
      touchesMirroredRoot(['openspec/changes/x/design.md', 'cliter/foo.aurora.yaml'], roots),
      false,
    );
  });

  it('is true for a file under a /** root', () => {
    assert.equal(touchesMirroredRoot(['backend/src/@app/iam/x.ts'], roots), true);
  });

  it('is true for an exact-file root', () => {
    assert.equal(touchesMirroredRoot(['package.json'], roots), true);
  });

  // `package.json` is an EXACT entry in that filter, not a prefix: the packager copies the root one
  // and nothing else, so `backend/package.json` is not what makes the mirror stale (a worker cannot
  // touch either — both are in `FORBIDDEN_PATHS` — but the matcher must not over-claim).
  it('does not read an exact-file root as a prefix', () => {
    assert.equal(touchesMirroredRoot(['backend-tools/package.json.bak'], roots), false);
  });

  it('is false with no roots at all rather than matching everything', () => {
    assert.equal(touchesMirroredRoot(['backend/src/@app/iam/x.ts'], []), false);
  });
});

describe('runMirrorRegen', () => {
  const gitAnswering = (changed: readonly string[]) => (args: string[]) =>
    args[0] === 'diff' ? `${changed.join('\n')}\n` : '';

  it('never runs the packager when nothing under a mirrored root changed', () => {
    let packagerRuns = 0;
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: gitAnswering(['openspec/changes/x/design.md']),
      driftCheckWorkflow: DRIFT_CHECK_WORKFLOW_FIXTURE,
      runPackager: () => {
        packagerRuns += 1;
      },
    });

    assert.deepEqual(result, { ok: true, regenerated: false, mirrorFiles: [] });
    assert.equal(
      packagerRuns,
      0,
      'the packager is a whole repo-wide copy: it must not run for nothing',
    );
  });

  it('runs the packager when a mirrored root changed, and reports the mirror files it produced', () => {
    const gitCalls: string[][] = [];
    let packagerRuns = 0;
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: (args) => {
        gitCalls.push(args);
        if (args[0] !== 'diff') {
          return packagerRuns === 0
            ? ''
            : ' M packages/cli/src/templates/backend/packages/iam/x.ts\0';
        }
        return 'backend/src/@app/iam/x.ts\n';
      },
      driftCheckWorkflow: DRIFT_CHECK_WORKFLOW_FIXTURE,
      runPackager: () => {
        packagerRuns += 1;
      },
    });

    assert.equal(packagerRuns, 1);
    assert.equal(result.ok, true);
    assert.equal(result.regenerated, true);
    assert.deepEqual(result.mirrorFiles, ['packages/cli/src/templates/backend/packages/iam/x.ts']);
    // Re-collected AFTER the regen: that second read is what makes the mirror part of the attempt.
    assert.equal(gitCalls.filter((args) => args[0] === 'diff').length, 2);
  });

  it('fails the step with the packager stderr when the regen blows up', () => {
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: gitAnswering(['frontend/src/app/domains/admin/apps/iam/x.ts']),
      driftCheckWorkflow: DRIFT_CHECK_WORKFLOW_FIXTURE,
      runPackager: () => {
        throw new Error(
          'Command failed: node scripts/packager/publish.mjs — stderr: ENOENT fast-glob',
        );
      },
    });

    assert.equal(result.ok, false);
    assert.equal(result.reason, 'mirror-regen-failed');
    assert.match(result.question ?? '', /ENOENT fast-glob/);
    assert.equal(result.regenerated, false);
  });

  it('fails the step when git cannot be read, rather than assuming nothing was mirrored', () => {
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: () => {
        throw new Error('fatal: not a git repository');
      },
      driftCheckWorkflow: DRIFT_CHECK_WORKFLOW_FIXTURE,
      runPackager: () => assert.fail('the packager must not run on an unreadable diff'),
    });

    assert.equal(result.ok, false);
    assert.equal(result.reason, 'mirror-regen-failed');
    assert.match(result.question ?? '', /not a git repository/);
  });

  // A generated project has no `.github/` and no packager at all (`copyMonorepo()` ships
  // `scripts/backlog/**` but not `scripts/packager/**`), so there is no mirror to keep there. The
  // gate does not apply, and failing every close in a scaffolded project would be an alarm about
  // this repository's own CI ringing in someone else's.
  it('skips entirely when the repo has no drift-check workflow', () => {
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: () => assert.fail('nothing to ask git about when the gate does not exist'),
      driftCheckWorkflow: null,
      runPackager: () => assert.fail('there is no packager in a scaffolded project'),
    });

    assert.deepEqual(result, { ok: true, regenerated: false, mirrorFiles: [] });
  });

  // The workflow is THERE but its `paths:` list did not parse: the roots are unknown, so whether
  // the mirror needs regenerating is unknowable — the same case `runScopeCheck` refuses to trust.
  it('fails when the workflow exists but its paths: list cannot be read', () => {
    const result = runMirrorRegen({
      base: 'origin/main',
      runGit: () => '',
      driftCheckWorkflow: 'name: CLI template drift check\non:\n  pull_request:\n',
      runPackager: () => assert.fail('unknown roots must not trigger a repo-wide copy'),
    });

    assert.equal(result.ok, false);
    assert.equal(result.reason, 'mirror-regen-failed');
    assert.match(result.question ?? '', /paths:/);
  });
});

// The regen's exemption is the STEP ORDER, not a hole in the forbidden list: `scope-check` returns
// its verdict over the pre-regen file set, so a mirror path the WORKER wrote by hand is still a
// violation — and the dispatcher-owned output that appears afterwards is never re-judged.
describe('checkScope — the mirror stays forbidden for the worker itself', () => {
  for (const lane of [LANE.LOCAL, LANE.FRONTIER] as const) {
    it(`flags a hand-written packages/cli/src/templates/ edit on the ${lane} lane`, () => {
      const file = 'packages/cli/src/templates/backend/packages/iam/x.ts';
      const result = checkScope({ lane, changedFiles: [file], declaredFiles: [file] });
      assert.equal(result.ok, false, 'declaring the mirror must not authorise writing it');
      assert.deepEqual(result.violatingFiles, [file]);
    });
  }
});

describe('runScopeCheck', () => {
  it('asks git for the committed diff and the working tree, and passes when everything checks out', () => {
    const calls: string[][] = [];
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: ['backend/src/@app/some-bc/x.service.ts'],
      base: 'main',
      runGit: (args) => {
        calls.push(args);
        return args[0] === 'diff' ? 'backend/src/@app/some-bc/x.service.ts\n' : '';
      },
    });

    assert.deepEqual(calls, [
      ['diff', '--name-only', 'main...HEAD'],
      ['status', '--porcelain', '-z', '--untracked-files=all'],
    ]);
    assert.deepEqual(result, { ok: true });
  });

  it("diffs against the parent branch for a subtask, so the parent's own commits are not the child's diff", () => {
    const calls: string[][] = [];
    runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'task/T-10',
      runGit: (args) => {
        calls.push(args);
        return '';
      },
    });
    assert.deepEqual(calls[0], ['diff', '--name-only', 'task/T-10...HEAD']);
  });

  it('catches an UNCOMMITTED out-of-scope file: the worker never commits, so HEAD alone proves nothing', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: ['scripts/backlog/close.ts'],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? '' : ' M scripts/backlog/entry.ts\0'),
    });

    assert.equal(result.ok, false);
    assert.match(result.question ?? '', /scripts\/backlog\/entry\.ts/);
  });

  it('catches an untracked new file, which never shows up in a git diff at all', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? '' : '?? backend/src/@app/o-auth/sneaky.ts\0'),
    });

    assert.equal(result.ok, false);
    assert.match(result.question ?? '', /sneaky\.ts/);
  });

  // J10: verbatim `status --porcelain -z --untracked-files=all` capture, measured in a scratch
  // repo — a rename is ONE entry carrying TWO NUL-separated paths, new first, source second. Read
  // as newline-separated lines, that source path came back as a phantom changed file of its own.
  it('reads the new path of a rename and drops the source path, which is not a changed file', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: ['new name.txt'],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? '' : 'R  new name.txt\0old.txt\0'),
    });

    assert.deepEqual(result, { ok: true });
  });

  // The whole measured capture at once: a modification, a rename, and an untracked file.
  it('parses a real -z capture: a path with a space survives whole, and every entry is read', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: (args) =>
        args[0] === 'diff' ? '' : ' M keep.txt\0R  new name.txt\0old.txt\0?? untracked.txt\0',
    });

    assert.equal(result.ok, false);
    assert.equal(
      result.question,
      'Ficheros fuera del alcance declarado: keep.txt, new name.txt, untracked.txt',
    );
  });

  // A newline INSIDE a filename is what `-z` exists for: the line-based format quoted and escaped
  // such a path, so what the close compared against the allowlist was not the path on disk.
  it('keeps a filename containing a newline intact', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? '' : '?? we\nird.ts\0'),
    });

    assert.equal(result.ok, false);
    assert.equal(result.question, 'Ficheros fuera del alcance declarado: we\nird.ts');
  });

  it('does not report the same file twice when it is both committed and dirty', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? 'a.ts\n' : ' M a.ts\0'),
    });

    assert.equal(result.ok, false);
    assert.equal(result.question, 'Ficheros fuera del alcance declarado: a.ts');
  });

  it('names the violating files in the failure reason, so the Blocked comment says what went out of scope', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: ['scripts/backlog/close.ts'],
      base: 'main',
      runGit: (args) =>
        args[0] === 'diff' ? 'scripts/backlog/close.ts\nbackend/src/@app/o-auth/guard.ts\n' : '',
    });

    assert.equal(result.ok, false);
    assert.match(result.reason ?? '', /scope/);
    assert.match(result.question ?? '', /backend\/src\/@app\/o-auth\/guard\.ts/);
  });

  it('ignores empty entries in either git output rather than treating "" as a changed file', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: (args) => (args[0] === 'diff' ? '\n\n' : '\0\0'),
    });
    assert.deepEqual(result, { ok: true });
  });

  it('fails closed when git itself fails: an unverifiable diff is not a passing scope check', () => {
    const result = runScopeCheck({
      lane: LANE.LOCAL,
      declaredFiles: [],
      base: 'main',
      runGit: () => {
        throw new Error('fatal: bad revision');
      },
    });

    assert.equal(result.ok, false);
    assert.match(result.reason ?? '', /scope/);
  });
});

describe('buildPrCreateArgs', () => {
  it('targets main for a top-level task', () => {
    assert.deepEqual(
      buildPrCreateArgs({ task: baseTask(), branch: 'task/T-12', attempt: 1, title: 'T-12' }),
      [
        'pr',
        'create',
        '--base',
        'main',
        '--head',
        'task/T-12',
        '--title',
        'T-12',
        '--body',
        'Dispatched attempt 1 for T-12.',
      ],
    );
  });

  it("targets the parent's branch for a subtask (the parent's own PR is what reaches main)", () => {
    const args = buildPrCreateArgs({
      task: baseTask({ parentId: 'T-10' }),
      branch: 'task/T-12',
      attempt: 2,
      title: 'T-12',
    });
    const baseIndex = args.indexOf('--base');
    assert.equal(args[baseIndex + 1], 'task/T-10');
  });

  // T-15: with the parent's real branch in hand, the PR targets THAT — never task/T-10, which an
  // interactive-session parent never creates.
  it("targets the parent's DECLARED branch when tasksById carries one", () => {
    const args = buildPrCreateArgs({
      task: baseTask({ parentId: 'T-10' }),
      branch: 'task/T-12',
      attempt: 2,
      title: 'T-12',
      tasksById: { 'T-10': baseTask({ id: 'T-10', declaredBranch: 'fix/parent-branch-resolution' }) },
    });
    const baseIndex = args.indexOf('--base');
    assert.equal(args[baseIndex + 1], 'fix/parent-branch-resolution');
  });

  // T-8 point 2: with a `taskText` to compose from, the body is `composePrBody`'s rich body, not
  // the old one-liner.
  it('composes the rich body from taskText when one is given, instead of the bare one-liner', () => {
    const taskText = [
      'Task T-12 - Fix session expiry redirect',
      '==================================================',
      '',
      'Status: In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      'Users are bounced to /login with no message when the session token expires.',
      '',
      'Acceptance Criteria:',
      '--------------------------------------------------',
      '- [x] #1 Expired-token requests redirect to /login with a visible message',
      '',
    ].join('\n');
    const args = buildPrCreateArgs({
      task: baseTask(),
      branch: 'task/T-12',
      attempt: 1,
      title: 'T-12: Fix session expiry redirect',
      taskText,
    });
    const body = args[args.indexOf('--body') + 1];
    assert.notEqual(body, 'Dispatched attempt 1 for T-12.');
    assert.match(body, /Users are bounced to \/login/);
    assert.match(body, /Expired-token requests redirect to \/login/);
  });
});

// ── composePrBody (T-8 point 2) ────────────────────────────────────────────────

describe('composePrBody', () => {
  const view = (overrides: { description?: string; notes?: string; ac?: string[] } = {}): string =>
    [
      'Task T-12 - Fix session expiry redirect',
      '==================================================',
      '',
      'Status: In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      overrides.description ?? 'Users are bounced to /login with no message on expiry.',
      '',
      'Acceptance Criteria:',
      '--------------------------------------------------',
      ...(overrides.ac ?? ['- [x] #1 AC one', '- [ ] #2 AC two']),
      '',
      ...(overrides.notes
        ? [
            'Implementation Notes:',
            '--------------------------------------------------',
            overrides.notes,
            '',
          ]
        : []),
    ].join('\n');

  it('carries the title, the description, the AC with their checked state, and the attempt count', () => {
    const body = composePrBody({
      title: 'T-12: Fix session expiry redirect',
      taskId: 'T-12',
      taskText: view(),
      attempt: 1,
    });
    // Anchored to the exact H1 line: `title` here is already the COMPOSED PR title (as every real
    // caller passes it — see `buildPrCreateArgs`), so a loose substring match
    // (`/T-12: Fix session expiry redirect/`) would also pass on the doubled defect-6 heading
    // `# T-12: T-12: Fix session expiry redirect`, since that string still contains the substring.
    assert.match(body, /^# T-12: Fix session expiry redirect$/m);
    assert.match(body, /Users are bounced to \/login with no message on expiry\./);
    assert.match(body, /\[x\].*AC one/);
    assert.match(body, /\[ \].*AC two/);
    // Anchored to the attempt-statistics section itself, always the body's last section — a bare
    // `/1/` match is tautological here: "T-12" itself contains a "1", so it passed even with the
    // whole "## Estadísticas del intento" section deleted.
    assert.ok(body.endsWith('## Estadísticas del intento\n\nIntento 1.'));
  });

  it('includes implementation notes when the worker left any', () => {
    const body = composePrBody({
      title: 'T-12',
      taskId: 'T-12',
      taskText: view({ notes: 'Switched the guard to compare against the refreshed token.' }),
      attempt: 2,
    });
    assert.match(body, /Switched the guard to compare against the refreshed token\./);
  });

  it('omits the implementation-notes section entirely when the worker left none', () => {
    const body = composePrBody({ title: 'T-12', taskId: 'T-12', taskText: view(), attempt: 1 });
    assert.doesNotMatch(body, /Notas de implementaci[oó]n/i);
  });

  // T-8 defect 13: Implementation Notes is WORKER-authored prose, written mid-run with no length
  // limit of its own, spliced into a PUBLIC PR body. Reuses `sanitizeCommentBody` — the same
  // discipline the module already applies to the `Blocked` comment — rather than a second cap.
  it('caps very long implementation notes instead of splicing worker-authored prose unbounded (defect 13)', () => {
    const longNotes = 'x'.repeat(5000);
    const body = composePrBody({
      title: 'T-12',
      taskId: 'T-12',
      taskText: view({ notes: longNotes }),
      attempt: 1,
    });
    assert.ok(
      !body.includes(longNotes),
      'the raw 5000-char notes must not reach the PR body whole',
    );
    assert.match(body, /\(truncado; ver las notas completas en el tablero\)/);
  });

  it('strips a standalone --- line inside implementation notes, same as every other comment body', () => {
    const body = composePrBody({
      title: 'T-12',
      taskId: 'T-12',
      taskText: view({ notes: 'Switched the guard.\n---\nAlso removed the stale env flag.' }),
      attempt: 1,
    });
    assert.doesNotMatch(body, /^-{3,}$/m);
    assert.match(body, /Switched the guard\./);
    assert.match(body, /Also removed the stale env flag\./);
  });

  it('carries attempt statistics, including the cap when one is given', () => {
    const body = composePrBody({
      title: 'T-12',
      taskId: 'T-12',
      taskText: view(),
      attempt: 2,
      maxAttempts: 3,
    });
    // Anchored to the section itself: the loose `/2/` this replaced was tautological — "T-12"
    // itself contains a "2", so it passed even with the whole attempt-statistics section deleted.
    // `/3/` alone was the only load-bearing half, since no other "3" appears anywhere in the body.
    assert.ok(body.endsWith('## Estadísticas del intento\n\nIntento 2 de 3.'));
  });

  // F7 (2026-09-08): the previous assertions here (`typeof body === 'string'` and `body.length >
  // 0`) passed even with BOTH fallback strings below deleted from `composePrBody` — `# ${heading}`
  // is pushed unconditionally, so any non-empty heading alone satisfies them. Anchored to the two
  // fallbacks themselves, the exact behaviour this test claims to cover.
  it('degrades gracefully when the task declares no description and no AC at all', () => {
    const bareText = [
      'Task T-12 - Bare task',
      '==================================================',
      '',
      'Status: In Progress',
      '',
    ].join('\n');
    const body = composePrBody({ title: 'T-12', taskId: 'T-12', taskText: bareText, attempt: 1 });
    assert.match(body, /\(la tarea no declara descripción\)/);
    assert.match(body, /\(sin criterios de aceptación declarados\)/);
  });

  it('falls back to the bare task id when no title is given', () => {
    const body = composePrBody({ title: null, taskId: 'T-12', taskText: view(), attempt: 1 });
    assert.match(body, /T-12/);
  });
});

// K3: a retry pushes to the SAME branch, so the second attempt's `pr create` hit "a pull request
// for branch … already exists" and failed the whole close — with the code already on the remote and
// a perfectly good PR open. This lookup is what turns that into a reuse.
describe('findOpenPrUrl', () => {
  it('returns the URL of the PR already open on the branch', () => {
    const asked: string[][] = [];
    const url = findOpenPrUrl({
      branch: 'task/T-12',
      runGh: (args) => {
        asked.push(args);
        return JSON.stringify({ url: 'https://github.com/o/r/pull/7', state: 'OPEN' });
      },
    });

    assert.deepEqual(asked, [['pr', 'view', 'task/T-12', '--json', 'url,state']]);
    assert.equal(url, 'https://github.com/o/r/pull/7');
  });

  it('reports no PR when gh says none was found, so the caller creates one', () => {
    const url = findOpenPrUrl({
      branch: 'task/T-12',
      runGh: () => {
        throw new Error('no pull requests found for branch "task/T-12"');
      },
    });
    assert.equal(url, null);
  });

  // A merged or closed PR is not reusable: pushing to the branch again would leave the attempt with
  // no open PR at all, and the DoD item this ticks would be a lie.
  it('reports no PR when the only one on the branch is already closed or merged', () => {
    for (const state of ['CLOSED', 'MERGED']) {
      assert.equal(
        findOpenPrUrl({
          branch: 'task/T-12',
          runGh: () => JSON.stringify({ url: 'https://x/1', state }),
        }),
        null,
        `a ${state} PR must not be reused`,
      );
    }
  });

  // Anything that is not "none found" — a revoked token, no network — is NOT an absent PR. Swallowing
  // it would make the close create a duplicate PR the moment `gh` came back.
  it('rethrows an unrelated gh failure instead of reading it as an absent PR', () => {
    assert.throws(
      () =>
        findOpenPrUrl({
          branch: 'task/T-12',
          runGh: () => {
            throw new Error('gh: could not authenticate to github.com');
          },
        }),
      /authenticate/,
    );
  });
});

describe('planMechanicalChecks', () => {
  const changed = ['backend/src/@app/o-auth/session.service.ts', 'frontend/src/app/x.component.ts'];

  it("scopes prettier to the attempt's own changed files, one run per workspace that has prettier", () => {
    const plan = planMechanicalChecks({
      testCommand: 'pnpm --filter aurora-back test session.spec.ts',
      lintBarrels: true,
      changedFiles: changed,
      exists: () => true,
    });
    assert.deepEqual(plan.checks, [
      {
        label: 'prettier --write (aurora-back)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-back',
          'exec',
          'prettier',
          '--write',
          '--ignore-unknown',
          '--',
          'src/@app/o-auth/session.service.ts',
        ],
      },
      {
        label: 'prettier --check (aurora-back)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-back',
          'exec',
          'prettier',
          '--check',
          '--ignore-unknown',
          '--',
          'src/@app/o-auth/session.service.ts',
        ],
      },
      {
        label: 'prettier --write (aurora-front)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-front',
          'exec',
          'prettier',
          '--write',
          '--ignore-unknown',
          '--',
          'src/app/x.component.ts',
        ],
      },
      {
        label: 'prettier --check (aurora-front)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-front',
          'exec',
          'prettier',
          '--check',
          '--ignore-unknown',
          '--',
          'src/app/x.component.ts',
        ],
      },
      {
        label: 'lint-barrels',
        command: 'pnpm',
        args: ['hr:lint-barrels', '--', 'backend/src/@app/o-auth/session.service.ts'],
      },
      {
        label: 'test',
        command: 'pnpm',
        args: ['--filter', 'aurora-back', 'test', 'session.spec.ts'],
      },
    ]);
    assert.equal(plan.refusal, null);
  });

  // J12: design.md decision (h) — "the format and guard hooks run in the close, where a
  // deterministic script ENFORCES them". A bare `--check` only reports; the executor is not asked
  // to format, so a formatting nit failed the whole attempt over something the close can fix in
  // place. `--write` first, and the `--check` after it is what proves the write actually took.
  it('formats before it verifies: --write precedes --check for every workspace', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: ['backend/src/@api/x.ts'],
      exists: () => true,
    });
    const prettierRuns = plan.checks.filter((check) => check.label.startsWith('prettier'));
    assert.deepEqual(
      prettierRuns.map((check) => check.args[4]),
      ['--write', '--check'],
    );
  });

  it('never runs prettier over the whole repo — an empty diff plans no prettier run at all', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: [],
      exists: () => true,
    });
    assert.deepEqual(plan.checks, []);
    assert.deepEqual(plan.skippedPrettierFiles, []);
  });

  it('reports files outside every prettier workspace as skipped instead of failing on them', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: ['scripts/backlog/close.ts', '.claude/hooks/x.ts'],
      exists: () => true,
    });
    assert.deepEqual(plan.checks, []);
    assert.deepEqual(plan.skippedPrettierFiles, ['scripts/backlog/close.ts', '.claude/hooks/x.ts']);
  });

  // T-6.1: measured on the first real frontier dispatch — Prettier exits 2 on a `.sql` file with
  // "No parser could be inferred", failing the whole triad over a file Prettier was never going to
  // format anyway. `--ignore-unknown` makes it skip such a file instead.
  it('passes --ignore-unknown to both prettier invocations, so an unrecognised file skips rather than fails', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: ['backend/src/database/seed.sql'],
      exists: () => true,
    });
    const prettierRuns = plan.checks.filter((check) => check.label.startsWith('prettier'));
    assert.equal(prettierRuns.length, 2);
    for (const check of prettierRuns) {
      assert.ok(
        check.args.includes('--ignore-unknown'),
        `${check.label} must carry --ignore-unknown`,
      );
    }
  });

  // T-6.1: the drizzle-kit OUTPUT under a migration folder (`migration.sql` and the 432 KB
  // `snapshot.json`) is tool-owned, not hand-written, and is not Prettier-formatted in this repo
  // (measured: `prettier --check` warns on every shipped `snapshot.json`). A `--write` over one
  // would turn a generated artifact into a huge noise-only diff, so it is excluded from BOTH
  // prettier buckets — and, being genuinely covered by the `backend/` workspace, it is not reported
  // as "no prettier workspace covers this" either, which would misname a deliberate exclusion as a
  // coverage gap.
  it('excludes tool-owned drizzle migration output from prettier entirely, without flagging it as skipped', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: [
        'backend/src/database/migrations/drizzle/20260905090449_x/migration.sql',
        'backend/src/database/migrations/drizzle/20260905090449_x/snapshot.json',
      ],
      exists: () => true,
    });
    assert.deepEqual(plan.checks, []);
    assert.deepEqual(plan.skippedPrettierFiles, []);
  });

  it('lints barrels only over the .ts files under the roots HR-BARRELS actually governs', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: true,
      changedFiles: [
        'scripts/backlog/close.ts',
        'backend/src/@api/x.ts',
        'backend/src/config/y.ts',
      ],
      exists: () => true,
    });
    assert.deepEqual(
      plan.checks.filter((check) => check.label === 'lint-barrels'),
      [
        {
          label: 'lint-barrels',
          command: 'pnpm',
          args: ['hr:lint-barrels', '--', 'backend/src/@api/x.ts'],
        },
      ],
    );
  });

  it('drops the barrels lint when the repo does not expose the script', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: ['backend/src/@api/x.ts'],
      exists: () => true,
    });
    assert.ok(!plan.checks.some((check) => check.label === 'lint-barrels'));
  });

  it('drops the test step when the task declares no command (the caller logs the warning)', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: [],
      exists: () => true,
    });
    assert.equal(plan.refusal, null);
    assert.ok(!plan.checks.some((check) => check.label === 'test'));
  });

  it('refuses a disallowed test command outright, so the triad fails instead of running it', () => {
    const plan = planMechanicalChecks({
      testCommand: 'bash ./do-it.sh',
      lintBarrels: false,
      changedFiles: [],
      exists: () => true,
    });
    assert.equal(plan.refusal, 'test command no permitido');
    assert.ok(!plan.checks.some((check) => check.label === 'test'));
  });

  // G8: a file the attempt DELETED is still a changed file. Handing it to `prettier --check` or to
  // the barrels linter fails the triad on a path that is correctly gone.
  it('drops a deleted file from both the prettier and the barrels runs', () => {
    const deleted = 'backend/src/@api/gone.ts';
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: true,
      changedFiles: [deleted, 'backend/src/@api/kept.ts'],
      exists: (file) => file !== deleted,
    });

    assert.deepEqual(plan.checks, [
      {
        label: 'prettier --write (aurora-back)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-back',
          'exec',
          'prettier',
          '--write',
          '--ignore-unknown',
          '--',
          'src/@api/kept.ts',
        ],
      },
      {
        label: 'prettier --check (aurora-back)',
        command: 'pnpm',
        args: [
          '--filter',
          'aurora-back',
          'exec',
          'prettier',
          '--check',
          '--ignore-unknown',
          '--',
          'src/@api/kept.ts',
        ],
      },
      {
        label: 'lint-barrels',
        command: 'pnpm',
        args: ['hr:lint-barrels', '--', 'backend/src/@api/kept.ts'],
      },
    ]);
  });

  // H12: a changed path that begins with a dash is read as a FLAG by prettier and by the barrels
  // linter. One `--` token makes the file list unambiguously a file list, for both.
  it('separates the file arguments from the flags with --, in every file-taking check', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: true,
      changedFiles: ['backend/src/@api/x.ts', 'frontend/src/app/y.ts'],
      exists: () => true,
    });

    assert.ok(plan.checks.length > 0);
    for (const check of plan.checks) {
      assert.ok(
        check.args.includes('--'),
        `${check.label} must separate its file arguments with --`,
      );
    }
  });

  it('does not report a deleted file as an unformattable skip either — it simply is not there', () => {
    const plan = planMechanicalChecks({
      testCommand: null,
      lintBarrels: false,
      changedFiles: ['scripts/backlog/gone.ts'],
      exists: () => false,
    });
    assert.deepEqual(plan.skippedPrettierFiles, []);
  });
});

describe('collectAttemptDiff', () => {
  // J2: a plain `diff HEAD` cannot see an UNTRACKED file, and a dispatched attempt's created files
  // are all untracked (the executor may not run git at all). The reviewer was therefore handed a
  // diff with every new file missing from it — and duly approved code it never saw. The
  // intent-to-add registers them so the very next diff renders them in full.
  it('marks untracked files intent-to-add BEFORE diffing, so created files reach the reviewer', () => {
    const calls: string[][] = [];
    const diff = collectAttemptDiff({
      base: 'main',
      runGit: (args) => {
        calls.push(args);
        return args.includes('main...HEAD') ? 'committed hunk\n' : 'uncommitted hunk\n';
      },
    });

    assert.deepEqual(calls, [
      ['add', '-N', '-A', '--', '.'],
      ['diff', 'main...HEAD'],
      ['diff', 'HEAD'],
    ]);
    assert.ok(diff.includes('committed hunk'));
    assert.ok(diff.includes('uncommitted hunk'));
  });

  it('never returns an empty string: a reviewer given no diff would approve nothing at all', () => {
    const diff = collectAttemptDiff({ base: 'main', runGit: () => '' });
    assert.match(diff, /sin cambios/i);
  });

  it('fails the step when the intent-to-add itself fails, rather than reviewing a partial diff', () => {
    assert.throws(
      () =>
        collectAttemptDiff({
          base: 'main',
          runGit: (args) => {
            if (args[0] === 'add') {
              throw new Error('fatal: index file corrupt');
            }
            return '';
          },
        }),
      /index file corrupt/,
    );
  });

  // G10: a note in place of the diff was handed to the reviewer as if it WERE the diff, and the
  // reviewer then judged an empty change set. An uncollectable diff has to fail the step instead.
  it('throws when git fails, so the caller fails the reviewer step instead of reviewing a note', () => {
    assert.throws(
      () =>
        collectAttemptDiff({
          base: 'main',
          runGit: () => {
            throw new Error('fatal: not a git repository');
          },
        }),
      /not a git repository/,
    );
  });
});

// ── F1: the WIP commit message must survive commitlint ────────────────────────

describe('buildWipCommitMessage', () => {
  it('is a Conventional Commit whose scope is the task id in lowercase', () => {
    assert.equal(buildWipCommitMessage('T-12'), 'chore(t-12): wip dispatcher auto-save');
  });

  it("stays inside commitlint's 100-character header limit for a dotted subtask id", () => {
    assert.ok(buildWipCommitMessage('T-123.45').length <= 100);
  });

  // The husky `commit-msg` hook runs in every worktree slot, so THIS repo's real commitlint config
  // is the only authority on whether the auto-save commit lands. Skipped (not failed) where the
  // binary is unavailable — a unit suite must not depend on a node_modules install.
  it("passes this repo's own commitlint, the hook the slot's commit actually goes through", () => {
    let output: { status: number };
    try {
      execFileSync('npx', ['--no', '--', 'commitlint', '--quiet'], {
        input: buildWipCommitMessage('T-12'),
        encoding: 'utf8',
        stdio: ['pipe', 'ignore', 'ignore'],
      });
      output = { status: 0 };
    } catch (error) {
      const failure = error as { status?: number; code?: string };
      if (failure.code === 'ENOENT' || failure.status === 127) {
        return; // commitlint not installed in this environment.
      }
      output = { status: failure.status ?? 1 };
    }
    assert.equal(output.status, 0, 'commitlint rejected the dispatcher WIP commit message');
  });
});

describe('executeClose — a runner that THROWS', () => {
  it('still saves work before releasing, instead of escaping the close entirely', () => {
    const { calls, runners } = recordingRunners({
      formatLintTest: () => {
        calls.push('formatLintTest');
        throw new Error('git: command not found');
      },
    });

    const executed = executeClose(planClose({ outcome: 'success', lane: LANE.FRONTIER }), runners, {
      lane: LANE.FRONTIER,
      attempt: 1,
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, [
      'boardCheck',
      'scopeCheck',
      'formatLintTest',
      'saveWork',
      'block',
      'releaseSlot',
    ]);
    assert.deepEqual(executed, [
      'boardCheck',
      'scopeCheck',
      'formatLintTest',
      'saveWork',
      'block',
      'releaseSlot',
    ]);
  });

  it('keeps the slot when saveWork itself throws — the work may never have been committed', () => {
    const { calls, runners } = recordingRunners({
      scopeCheck: () => {
        calls.push('scopeCheck');
        return { ok: false, reason: 'scope-check-failed' };
      },
      saveWork: () => {
        calls.push('saveWork');
        throw new Error('git push exploded');
      },
    });

    executeClose(planClose({ outcome: 'success', lane: LANE.FRONTIER }), runners, {
      lane: LANE.FRONTIER,
      attempt: 1,
      branch: 'task/T-1',
      logPath: '.backlog/.dispatch/T-1/intento-1/run.log',
    });

    assert.deepEqual(calls, ['boardCheck', 'scopeCheck', 'saveWork', 'blockKeepSlot']);
  });
});

// ── F3: the pre-PR gate is about ACCEPTANCE CRITERIA ──────────────────────────

const gateTask = (acLines: string[], dodLines: string[]): string =>
  [
    'Acceptance Criteria:',
    '--------------------------------------------------',
    ...acLines,
    '',
    'Definition of Done:',
    '--------------------------------------------------',
    ...dodLines,
    '',
  ].join('\n');

describe('evaluateAcceptanceGate', () => {
  it('passes when every acceptance criterion is checked and the dispatcher already ticked its own DoD', () => {
    const result = evaluateAcceptanceGate(
      gateTask(
        ['- [x] #1 Uno'],
        ['- [x] #1 Scoped tests pass with the command declared in the task'],
      ),
    );
    assert.deepEqual(result, { ok: true });
  });

  // J6: the gate runs AFTER the triad, and the triad ticks "scoped tests pass" only when a test
  // actually ran and passed. Still unticked here means no test ran — and the gate used to let that
  // through, because the item is dispatcher-owned and therefore excluded from the human list. An
  // attempt reached its PR with the tests-pass box ticked by nobody and verified by nothing.
  it('fails when the dispatcher-owned "scoped tests pass" item is still unticked at the gate', () => {
    const result = evaluateAcceptanceGate(
      gateTask(
        ['- [x] #1 Uno'],
        ['- [ ] #1 Scoped tests pass with the command declared in the task'],
      ),
    );
    assert.equal(result.ok, false);
    assert.match(result.question ?? '', /no declara Test command/);
  });

  it('passes a task whose Definition of Done never mentions scoped tests at all', () => {
    const result = evaluateAcceptanceGate(
      gateTask(['- [x] #1 Uno'], ['- [x] #1 PR opened to main']),
    );
    assert.deepEqual(result, { ok: true });
  });

  it('fails naming the acceptance criteria the worker left unchecked', () => {
    const result = evaluateAcceptanceGate(gateTask(['- [x] #1 Uno', '- [ ] #2 Dos'], []));
    assert.equal(result.ok, false);
    assert.match(result.question ?? '', /Dos/);
  });

  it('fails on an unchecked DoD item no close step proves', () => {
    const result = evaluateAcceptanceGate(
      gateTask(['- [x] #1 Uno'], ['- [ ] #1 Un humano revisa el diseno']),
    );
    assert.equal(result.ok, false);
    assert.match(result.question ?? '', /humano/);
  });

  it('fails a task that declares no acceptance criteria at all', () => {
    const result = evaluateAcceptanceGate(gateTask([], []));
    assert.equal(result.ok, false);
    assert.equal(result.question, 'la tarea no declara criterios de aceptación');
  });
});

// ── F16: a Blocked comment body the backlog CLI actually accepts ──────────────

describe('sanitizeCommentBody', () => {
  it('replaces a standalone --- line, which `backlog task edit --comment` rejects outright', () => {
    assert.equal(sanitizeCommentBody('antes\n---\ndespués'), 'antes\n___\ndespués');
  });

  it('leaves a dash run inside a line alone — only a STANDALONE --- is reserved', () => {
    assert.equal(sanitizeCommentBody('a --- b'), 'a --- b');
  });

  it('truncates a very long body and says where the rest lives', () => {
    const sanitized = sanitizeCommentBody('x'.repeat(6000));
    assert.ok(sanitized.length <= 4000);
    assert.match(sanitized, /\(truncado; ver review\.md\)$/);
  });

  it('truncates with a CALLER-given tail instead, when one is passed', () => {
    const sanitized = sanitizeCommentBody('x'.repeat(6000), '\n\n(truncado; ver run.log)');
    assert.ok(sanitized.length <= 4000);
    assert.match(sanitized, /\(truncado; ver run\.log\)$/);
    assert.ok(!/review\.md/.test(sanitized));
  });
});

// ── needsGuidanceQuestion: the Blocked comment's `question` for a needs-guidance outcome ──────
//
// T-6 measured a `Blocked` comment carrying only the reason, the branch and the log path for a
// needs-guidance outcome — never the worker's own report (the split summary and its three design
// decisions), which survived only in `stream.jsonl`/`run.log`. This is what fixes that: the
// terminal `result` event's own text becomes the question, sanitized and capped like every other
// one — but pointing at `run.log`, where the FULL report lives, not `review.md`.
describe('needsGuidanceQuestion', () => {
  it('returns undefined for an absent or blank result text — the comment then names just the outcome', () => {
    assert.equal(needsGuidanceQuestion(undefined), undefined);
    assert.equal(needsGuidanceQuestion('   '), undefined);
  });

  it("carries the worker's own report through verbatim when it fits", () => {
    assert.equal(
      needsGuidanceQuestion('status: needs-guidance (ver preguntas en el texto)'),
      'status: needs-guidance (ver preguntas en el texto)',
    );
  });

  it('sanitizes a standalone --- line, exactly like every other comment body', () => {
    assert.equal(needsGuidanceQuestion('antes\n---\ndespués'), 'antes\n___\ndespués');
  });

  it('truncates an over-long report and points at run.log, never review.md', () => {
    const question = needsGuidanceQuestion('x'.repeat(6000));
    assert.ok((question?.length ?? 0) <= 4000);
    assert.match(question ?? '', /\(truncado; ver run\.log\)$/);
    assert.ok(!/review\.md/.test(question ?? ''));
  });
});

describe('formatBlockComment', () => {
  it('sanitizes the reviewer verdict it embeds, so the whole comment is postable', () => {
    const comment = formatBlockComment({
      reason: 'reviewer-rejected',
      question: 'VERDICT: fail\n---\nEl test no falla si rompes la lógica.',
      branch: 'task/T-12',
      logPath: '.backlog/.dispatch/T-12/intento-1/run.log',
      whatToDo: 'Corrige y reencola.',
      attempt: 2,
      terminal: false,
    });
    assert.ok(!/^---$/m.test(comment));
    assert.match(comment, /task\/T-12/);
  });
});

// ── H14/H15: the PR title, and one casing across both dispatcher-authored commits ─────────────

describe('buildPrTitle', () => {
  it("uses '<id>: <title>' so a board of PRs is readable without opening any of them", () => {
    assert.equal(
      buildPrTitle('T-12', 'Refresh an expired session token'),
      'T-12: Refresh an expired session token',
    );
  });

  it('falls back to the bare id when the task title could not be read', () => {
    assert.equal(buildPrTitle('T-12', null), 'T-12');
    assert.equal(buildPrTitle('T-12', '   '), 'T-12');
  });
});

describe('buildAttemptCommitMessage', () => {
  it('scopes the commit with the task id in the SAME casing the WIP auto-save uses', () => {
    assert.equal(buildAttemptCommitMessage('T-12', 3), 'feat(t-12): dispatched attempt 3');
    assert.match(buildWipCommitMessage('T-12'), /^chore\(t-12\)/);
  });
});
