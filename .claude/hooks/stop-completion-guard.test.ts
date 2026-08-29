/**
 * Behavior contract for the `Stop` hook `stop-completion-guard.ts` — a single
 * NUDGE per task-state when the agent tries to end its turn while the active
 * OpenSpec change (bound by `track-active-change.ts`) still has unchecked
 * tasks in its `tasks.md`. Nudge, not cage: it must NEVER trap the user, and
 * it must fire AT MOST ONCE per (change, tasksHash) pair.
 *
 * Runner: Node's built-in test runner through `tsx`, same subprocess pattern
 * as `.claude/hooks/inject-prompt-context.test.ts` (the ONLY way to observe
 * stdout + exit code together for a hook driven by stdin). Invoke via
 * `npx tsx --test .claude/hooks/stop-completion-guard.test.ts`.
 *
 * Each `it` gets its own isolated fixture repo root (package.json named
 * `aurora-catalyst`, so `findRepoRoot` resolves correctly) — never the real
 * repo's `.claude/.cache/`.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

import { extractUncheckedTasks, hashTasksContent } from './stop-completion-guard.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOK_PATH = join(__dirname, 'stop-completion-guard.ts');

describe('extractUncheckedTasks (pure)', () => {
  it('extracts lines matching the unchecked checkbox pattern', () => {
    const content = [
      '## 1. Section',
      '',
      '- [x] 1.1 Done thing',
      '- [ ] 1.2 Pending thing',
      '- [ ] 1.3 Another pending thing',
    ].join('\n');
    assert.deepEqual(extractUncheckedTasks(content), [
      '- [ ] 1.2 Pending thing',
      '- [ ] 1.3 Another pending thing',
    ]);
  });

  it('returns an empty array when every task is checked', () => {
    const content = '- [x] 1.1 Done\n- [x] 1.2 Also done\n';
    assert.deepEqual(extractUncheckedTasks(content), []);
  });

  it('tolerates leading whitespace before the dash (nested tasks)', () => {
    const content = '  - [ ] 2.1 Nested pending task\n';
    assert.deepEqual(extractUncheckedTasks(content), ['  - [ ] 2.1 Nested pending task']);
  });

  it('ignores prose lines that merely mention brackets', () => {
    const content = 'Some prose about [ ] a checkbox, not a task line.\n- [x] 1.1 Real done task\n';
    assert.deepEqual(extractUncheckedTasks(content), []);
  });
});

describe('hashTasksContent (pure)', () => {
  it('is deterministic for identical content', () => {
    const content = '- [ ] 1.1 Pending\n';
    assert.equal(hashTasksContent(content), hashTasksContent(content));
  });

  it('changes when content changes', () => {
    assert.notEqual(
      hashTasksContent('- [ ] 1.1 Pending\n'),
      hashTasksContent('- [x] 1.1 Pending\n'),
    );
  });

  it('as used by the hook: hashing the UNCHECKED-lines join is stable across unrelated tasks.md edits', () => {
    // Same unchecked SET, but surrounded by different content (a task got
    // checked off elsewhere, prose was reworded) — the hook must hash
    // `extractUncheckedTasks(...).join('\n')`, not the raw file content, so
    // this must NOT change the fingerprint.
    const before = ['## Section', '', '- [ ] 1.1 Pending', '- [x] 1.2 Done'].join('\n');
    const after = [
      '## Section (reworded)',
      '',
      '- [ ] 1.1 Pending',
      '- [x] 1.2 Done',
      '- [x] 1.3 A different task, now also checked off',
    ].join('\n');
    assert.notEqual(before, after, 'sanity: the raw content really did change');
    assert.equal(
      hashTasksContent(extractUncheckedTasks(before).join('\n')),
      hashTasksContent(extractUncheckedTasks(after).join('\n')),
    );
  });

  it('as used by the hook: a changed unchecked SET produces a different fingerprint', () => {
    const before = '- [ ] 1.1 Pending\n';
    const after = '- [ ] 1.1 Pending\n- [ ] 1.2 New pending task\n';
    assert.notEqual(
      hashTasksContent(extractUncheckedTasks(before).join('\n')),
      hashTasksContent(extractUncheckedTasks(after).join('\n')),
    );
  });
});

describe('full hook subprocess', () => {
  let root: string;

  function paths(r: string) {
    return {
      activeChange: join(r, '.claude', '.cache', 'active-change.json'),
      nudgeState: join(r, '.claude', '.cache', 'stop-guard-nudge.json'),
    };
  }

  function writeChangeFixture(
    r: string,
    changeName: string,
    tasksContent: string | null,
    archived = false,
  ): void {
    const dir = archived
      ? join(r, 'openspec', 'changes', 'archive', changeName)
      : join(r, 'openspec', 'changes', changeName);
    mkdirSync(dir, { recursive: true });
    if (tasksContent !== null) {
      writeFileSync(join(dir, 'tasks.md'), tasksContent, 'utf-8');
    }
  }

  function writeActiveChangeBinding(r: string, change: string): void {
    const { activeChange } = paths(r);
    mkdirSync(dirname(activeChange), { recursive: true });
    writeFileSync(
      activeChange,
      JSON.stringify({ change, lastTouch: new Date().toISOString() }),
      'utf-8',
    );
  }

  function runHook(input: Record<string, unknown>): { status: number | null; stdout: string; stderr: string } {
    const result = spawnSync('npx', ['tsx', HOOK_PATH], {
      input: JSON.stringify(input),
      cwd: root,
      encoding: 'utf-8',
    });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  }

  before(() => {
    root = mkdtempSync(join(tmpdir(), 'stop-guard-'));
    writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
  });

  after(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('step 1: stop_hook_active === true → allow, no output, no side effects', () => {
    writeActiveChangeBinding(root, 'never-read');
    const { status, stdout } = runHook({ stop_hook_active: true });
    assert.equal(status, 0);
    assert.equal(stdout.trim(), '');
  });

  it('step 2: no active-change.json → allow', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step2-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('step 3: change folder missing (archived or deleted) → deletes binding, allows', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step3-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const { activeChange } = paths(isolated);
      mkdirSync(dirname(activeChange), { recursive: true });
      writeFileSync(activeChange, JSON.stringify({ change: 'long-gone', lastTouch: new Date().toISOString() }));
      // The change folder was archived — moved under changes/archive/, so
      // openspec/changes/long-gone/ no longer exists.
      writeChangeFixture(isolated, 'long-gone', '- [ ] 1.1 Pending\n', /* archived */ true);

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
      assert.equal(existsSync(activeChange), false, 'stale binding must be deleted');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('step 4: tasks.md missing → allow', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step4-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'no-tasks-file');
      writeChangeFixture(isolated, 'no-tasks-file', null);

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('step 4: zero unchecked tasks → allow', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step4b-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'all-done');
      writeChangeFixture(isolated, 'all-done', '- [x] 1.1 Done\n- [x] 1.2 Also done\n');

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('step 6: unchecked tasks and no prior nudge → BLOCKS with decision+reason and persists nudge state', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step6-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'in-progress');
      const tasksContent = '- [ ] 1.1 First pending\n- [ ] 1.2 Second pending\n- [x] 1.3 Done\n';
      writeChangeFixture(isolated, 'in-progress', tasksContent);

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      const payload = JSON.parse(result.stdout) as { decision: string; reason: string };
      assert.equal(payload.decision, 'block');
      assert.match(payload.reason, /in-progress/);
      assert.match(payload.reason, /2/); // count of open tasks
      assert.match(payload.reason, /1\.1 First pending/);

      const { nudgeState } = paths(isolated);
      assert.ok(existsSync(nudgeState), 'expected the nudge state file to be written');
      const state = JSON.parse(readFileSync(nudgeState, 'utf-8')) as { change: string; tasksHash: string };
      assert.equal(state.change, 'in-progress');
      assert.equal(state.tasksHash, hashTasksContent(extractUncheckedTasks(tasksContent).join('\n')));
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('step 5: same (change, tasksHash) as a prior nudge → allow, no re-block', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-step5-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'already-nudged');
      const tasksContent = '- [ ] 1.1 Pending\n';
      writeChangeFixture(isolated, 'already-nudged', tasksContent);
      const { nudgeState } = paths(isolated);
      mkdirSync(dirname(nudgeState), { recursive: true });
      writeFileSync(
        nudgeState,
        JSON.stringify({
          change: 'already-nudged',
          tasksHash: hashTasksContent(extractUncheckedTasks(tasksContent).join('\n')),
        }),
      );

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('does NOT re-nudge when tasks.md changes but the UNCHECKED set stays the same (checking off an unrelated task, rewording prose)', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-samestate-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'same-unchecked-set');
      const originalTasks = '## Section\n\n- [ ] 1.1 Pending\n- [x] 1.2 Done\n';
      writeChangeFixture(isolated, 'same-unchecked-set', originalTasks);
      const { nudgeState } = paths(isolated);
      mkdirSync(dirname(nudgeState), { recursive: true });
      writeFileSync(
        nudgeState,
        JSON.stringify({
          change: 'same-unchecked-set',
          tasksHash: hashTasksContent(extractUncheckedTasks(originalTasks).join('\n')),
        }),
      );
      // tasks.md bytes changed (reworded section title, checked off an
      // unrelated task), but the SET of unchecked tasks (1.1 Pending) is
      // identical — must NOT re-nudge.
      const rewordedTasks =
        '## Section (reworded)\n\n- [ ] 1.1 Pending\n- [x] 1.2 Done\n- [x] 1.3 A newly checked-off task\n';
      writeChangeFixture(isolated, 'same-unchecked-set', rewordedTasks);

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('re-blocks once tasks.md changes AFTER a prior nudge (different hash)', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-rehash-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'evolving');
      const { nudgeState } = paths(isolated);
      mkdirSync(dirname(nudgeState), { recursive: true });
      writeFileSync(
        nudgeState,
        JSON.stringify({
          change: 'evolving',
          tasksHash: hashTasksContent(extractUncheckedTasks('- [ ] 1.1 Old state\n').join('\n')),
        }),
      );
      // tasks.md content has since changed (still has unchecked tasks, but a
      // DIFFERENT set) — must nudge again for this new state.
      writeChangeFixture(isolated, 'evolving', '- [ ] 1.1 Old state\n- [ ] 1.2 New pending\n');

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      const payload = JSON.parse(result.stdout) as { decision: string };
      assert.equal(payload.decision, 'block');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('never blocks on malformed stdin — exits 0, no output', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-malformed-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: '{ not json',
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('never blocks on malformed stdin even when an active change with unchecked tasks would otherwise block — allows immediately at step 0', () => {
    // The regression this fix closes: before it, malformed stdin degraded to
    // `{}` and fell through to step 6, which COULD block if a binding with
    // unchecked tasks existed. Step 0 must short-circuit before any of that
    // is ever read.
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-malformed-with-binding-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeActiveChangeBinding(isolated, 'would-otherwise-block');
      writeChangeFixture(isolated, 'would-otherwise-block', '- [ ] 1.1 Pending\n');

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: '{ not json',
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
      const { nudgeState } = paths(isolated);
      assert.equal(existsSync(nudgeState), false, 'must not have persisted a nudge state either');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });

  it('never blocks on a corrupt active-change.json — degrades to allow', () => {
    const isolated = mkdtempSync(join(tmpdir(), 'stop-guard-corrupt-'));
    try {
      writeFileSync(join(isolated, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const { activeChange } = paths(isolated);
      mkdirSync(dirname(activeChange), { recursive: true });
      writeFileSync(activeChange, '{ not json');

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ stop_hook_active: false }),
        cwd: isolated,
        encoding: 'utf-8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout.trim(), '');
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });
});
