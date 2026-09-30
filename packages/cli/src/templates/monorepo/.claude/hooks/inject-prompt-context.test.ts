/**
 * Behavior contract for the `UserPromptSubmit` hook `inject-prompt-context.ts` —
 * added by `inject-skill-triggers-on-prompt` for its third block (skill
 * pointers) and the non-regression pin on the pre-existing BR/HR blocks.
 *
 * Runner: Node's built-in test runner through `tsx`, same pattern as
 * `.claude/hooks/architecture-checkpoint.test.ts`. Invoke via `pnpm test:hooks`.
 *
 * Two testing strategies, deliberately:
 *   - BR/HR non-regression + skill scoring/content: call the exported block
 *     builders DIRECTLY with an explicit `repoRoot` (fixture or real) — these
 *     functions already take `repoRoot` as a parameter, so no subprocess is
 *     needed and no real file gets mutated.
 *   - Fail-open stderr contract + block ORDER: spawn the REAL hook script as a
 *     subprocess (matching how Claude Code actually invokes it), because that
 *     is the only way to observe stdout/stderr/exit-code together.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';
import type { SkillTrigger } from '../../scripts/_catalog-runtime/types.ts';
import {
  buildBusinessRulesBlock,
  buildHarnessRulesBlock,
  buildHookOutput,
  buildSkillPointersBlock,
  buildTaskBlock,
  isDispatchedRun,
  isTaskCommand,
  resolveBoardRoot,
  scoreKeywords,
} from './inject-prompt-context.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOK_PATH = join(__dirname, 'inject-prompt-context.ts');
const REPO_ROOT = findRepoRoot(process.cwd());
const BASELINE_PATH = join(__dirname, '__fixtures__', 'br-hr-regression-baseline.txt');
const BR_HR_PROMPT = 'necesito ayuda con el proveedor y el barrel import de este modulo';

interface HookSpecificOutput {
  hookEventName: string;
  additionalContext?: string;
  sessionTitle?: string;
}

function parseHookOutput(stdout: string): HookSpecificOutput {
  return (JSON.parse(stdout) as { hookSpecificOutput: HookSpecificOutput }).hookSpecificOutput;
}

function runHook(input: { prompt?: string; cwd?: string }): {
  stdout: string;
  stderr: string;
  status: number | null;
} {
  const result = spawnSync('npx', ['tsx', HOOK_PATH], {
    input: JSON.stringify(input),
    cwd: REPO_ROOT,
    encoding: 'utf-8',
  });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

describe('BR/HR non-regression (written before touching scoreRule — D8)', () => {
  it('buildBusinessRulesBlock + buildHarnessRulesBlock stay byte-identical to the captured baseline', () => {
    const promptLower = BR_HR_PROMPT.toLowerCase();
    const br = buildBusinessRulesBlock(REPO_ROOT, promptLower) ?? '';
    const hr = buildHarnessRulesBlock(REPO_ROOT, promptLower) ?? '';
    const combined = br + hr;
    const baseline = readFileSync(BASELINE_PATH, 'utf-8');
    assert.equal(combined, baseline);
  });
});

describe('scoreKeywords (extracted primitive — D5)', () => {
  it('adds +3 per matching keyword (>= 4 chars)', () => {
    assert.equal(scoreKeywords(['proveedor'], 'necesito un proveedor nuevo'), 3);
  });

  it('ignores keywords shorter than 4 characters (noise floor)', () => {
    assert.equal(scoreKeywords(['ojo'], 'ojo con esto'), 0);
  });

  it('sums across multiple matching keywords', () => {
    assert.equal(scoreKeywords(['idiomas', 'switcher'], 'el switcher de idiomas falla'), 6);
  });

  it('is case-insensitive on the keyword side (prompt is expected pre-lowercased)', () => {
    assert.equal(scoreKeywords(['CommonLang'], 'algo de commonlang aqui'), 3);
  });

  it('returns 0 when nothing matches', () => {
    assert.equal(scoreKeywords(['idiomas', 'switcher'], 'esto no tiene relacion'), 0);
  });
});

/** Writes a fixture `.claude/skills-triggers-index.json` at `root` with the given skills. */
function writeSkillIndexFixture(root: string, skills: SkillTrigger[]): void {
  mkdirSync(join(root, '.claude'), { recursive: true });
  writeFileSync(join(root, '.claude', 'skills-triggers-index.json'), JSON.stringify({ skills }), 'utf-8');
}

let fixtureRoot: string;

before(() => {
  fixtureRoot = mkdtempSync(join(tmpdir(), 'skill-pointers-'));
});

after(() => {
  rmSync(fixtureRoot, { recursive: true, force: true });
});

describe('buildSkillPointersBlock — scoring (D5)', () => {
  it('a declared trigger term contributes to the score and produces a pointer', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] },
    ]);
    const block = buildSkillPointersBlock(fixtureRoot, 'el switcher no muestra idiomas nuevos');
    assert.ok(block, 'expected a block to be emitted');
    assert.match(block, /catalyst-langs\/SKILL\.md/);
  });

  it('mentioning the skill name literally ranks it first, above term-only matches', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'catalyst-query-dsl', path: '.claude/skills/catalyst-query-dsl/SKILL.md', triggers: ['where clause', 'aggregation dsl'] },
      { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] },
    ]);
    // Prompt mentions catalyst-langs BY NAME (+50) but only a vocabulary term for query-dsl (+3).
    const block = buildSkillPointersBlock(
      fixtureRoot,
      'necesito usar catalyst-langs, y también un where clause',
    );
    assert.ok(block);
    const langsIdx = block.indexOf('catalyst-langs/SKILL.md');
    const dslIdx = block.indexOf('catalyst-query-dsl/SKILL.md');
    assert.ok(langsIdx !== -1 && dslIdx !== -1, 'expected both skills in the block');
    assert.ok(langsIdx < dslIdx, 'the literal name match must rank first');
  });

  it('a trigger term shorter than 4 characters contributes nothing', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'fixture-skill', path: '.claude/skills/fixture-skill/SKILL.md', triggers: ['ojo'] },
    ]);
    const block = buildSkillPointersBlock(fixtureRoot, 'ojo con esto, por favor');
    assert.equal(block, null);
  });

  it('caps the block at 3 pointers, ordered by descending score, when more than 3 skills match', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'skill-a', path: '.claude/skills/skill-a/SKILL.md', triggers: ['alpha term'] },
      { name: 'skill-b', path: '.claude/skills/skill-b/SKILL.md', triggers: ['beta term', 'beta extra'] },
      { name: 'skill-c', path: '.claude/skills/skill-c/SKILL.md', triggers: ['gamma term'] },
      { name: 'skill-d', path: '.claude/skills/skill-d/SKILL.md', triggers: ['delta term'] },
    ]);
    const block = buildSkillPointersBlock(
      fixtureRoot,
      'alpha term, beta term, beta extra, gamma term, delta term',
    );
    assert.ok(block);
    const mentioned = ['skill-a', 'skill-b', 'skill-c', 'skill-d'].filter((n) => block.includes(n));
    assert.equal(mentioned.length, 3, `expected exactly 3 pointers, got ${JSON.stringify(mentioned)}`);
    // skill-b scores highest (two matching terms): must appear first.
    assert.ok(block.indexOf('skill-b') < block.indexOf('skill-a'));
  });
});

describe('buildSkillPointersBlock — fail-open contract (D7)', () => {
  it('returns null when the index file does not exist', () => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'skill-pointers-empty-'));
    try {
      assert.equal(buildSkillPointersBlock(emptyDir, 'idiomas'), null);
    } finally {
      rmSync(emptyDir, { recursive: true, force: true });
    }
  });

  it('returns null on corrupt JSON', () => {
    const corruptDir = mkdtempSync(join(tmpdir(), 'skill-pointers-corrupt-'));
    try {
      mkdirSync(join(corruptDir, '.claude'), { recursive: true });
      writeFileSync(join(corruptDir, '.claude', 'skills-triggers-index.json'), '{ not json', 'utf-8');
      assert.equal(buildSkillPointersBlock(corruptDir, 'idiomas'), null);
    } finally {
      rmSync(corruptDir, { recursive: true, force: true });
    }
  });

  it('returns null on a structurally invalid index (missing skills array)', () => {
    const invalidDir = mkdtempSync(join(tmpdir(), 'skill-pointers-invalid-'));
    try {
      mkdirSync(join(invalidDir, '.claude'), { recursive: true });
      writeFileSync(join(invalidDir, '.claude', 'skills-triggers-index.json'), JSON.stringify({ oops: true }), 'utf-8');
      assert.equal(buildSkillPointersBlock(invalidDir, 'idiomas'), null);
    } finally {
      rmSync(invalidDir, { recursive: true, force: true });
    }
  });

  it('returns null when no indexed skill scores above zero', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] },
    ]);
    assert.equal(buildSkillPointersBlock(fixtureRoot, 'esto no tiene relacion alguna'), null);
  });
});

describe('buildSkillPointersBlock — content is a pointer, never a body (D6)', () => {
  it('emits the SKILL.md path, the matched terms, and the read-before-answering instruction — never file content', () => {
    writeSkillIndexFixture(fixtureRoot, [
      { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas', 'switcher'] },
    ]);
    const block = buildSkillPointersBlock(fixtureRoot, 'el switcher no muestra idiomas nuevos');
    assert.ok(block);
    assert.match(block, /\.claude\/skills\/catalyst-langs\/SKILL\.md/);
    assert.match(block, /idiomas/);
    assert.match(block, /switcher/);
    assert.match(block, /antes de responder|before answering/i);
    // Never a real SKILL.md body line (e.g. its "## " headings) — the block
    // only carries the constructed pointer text, not file content.
    assert.ok(!block.includes('## When to Use'));
  });
});

/** Writes a fixture `.backlog/config.yml` at `root` declaring the given `task_prefix`. */
function writeBacklogConfigFixture(root: string, taskPrefix: string): void {
  mkdirSync(join(root, '.backlog'), { recursive: true });
  writeFileSync(join(root, '.backlog', 'config.yml'), `task_prefix: "${taskPrefix}"\n`, 'utf-8');
}

let taskFixtureRoot: string;

before(() => {
  taskFixtureRoot = mkdtempSync(join(tmpdir(), 'task-block-'));
  writeBacklogConfigFixture(taskFixtureRoot, 't');
});

after(() => {
  rmSync(taskFixtureRoot, { recursive: true, force: true });
});

describe('buildTaskBlock — matching (task 7.1)', () => {
  it('returns null when the prompt names no task at all', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'necesito ayuda con este modulo', () => {
      throw new Error('viewTask must not be called when there is no match');
    });
    assert.equal(result, null);
  });

  it('matches the configured prefix case-insensitively', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-12 por favor', (id) => {
      assert.equal(id, 'T-12');
      return 'Title: Fix the thing\nStatus: To Do';
    });
    assert.equal(result?.taskId, 'T-12');
  });

  it('keeps a dotted subtask suffix whole (T-3.1 is not T-3)', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-3.1', (id) => {
      assert.equal(id, 'T-3.1');
      return 'Title: Child task\nStatus: To Do';
    });
    assert.equal(result?.taskId, 'T-3.1');
  });

  it('is word-bounded — a prefix glued to a preceding letter is not a match', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'algo-et-12 no es una tarea', () => {
      throw new Error('viewTask must not be called on a non-word-boundary match');
    });
    assert.equal(result, null);
  });

  it('reads task_prefix from config — a different prefix matches its own ids, not t-', () => {
    const customRoot = mkdtempSync(join(tmpdir(), 'task-block-custom-'));
    try {
      writeBacklogConfigFixture(customRoot, 'ac');
      const noMatch = buildTaskBlock(customRoot, 'trabajemos t-12', () => {
        throw new Error('T- must not match the "ac" prefix');
      });
      assert.equal(noMatch, null);

      const match = buildTaskBlock(customRoot, 'trabajemos ac-7', (id) => {
        assert.equal(id, 'AC-7');
        return 'Title: Something\nStatus: To Do';
      });
      assert.equal(match?.taskId, 'AC-7');
    } finally {
      rmSync(customRoot, { recursive: true, force: true });
    }
  });
});

describe('buildTaskBlock — fail-open contract (task 7.1)', () => {
  it('returns null when the task view runner reports the task absent', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-999', () => {
      throw new Error('backlog task view: task T-999 not found');
    });
    assert.equal(result, null);
  });

  it('returns null on CLI failure or timeout (viewTask throws)', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'continua t-1', () => {
      throw new Error('ETIMEDOUT');
    });
    assert.equal(result, null);
  });

  it('returns null when the config cannot be read (no task_prefix to match against)', () => {
    const noConfigRoot = mkdtempSync(join(tmpdir(), 'task-block-no-config-'));
    try {
      const result = buildTaskBlock(noConfigRoot, 'trabajemos t-1', () => {
        throw new Error('viewTask must not be called without a resolvable prefix');
      });
      assert.equal(result, null);
    } finally {
      rmSync(noConfigRoot, { recursive: true, force: true });
    }
  });
});

// L3: the board lives ONLY in the main checkout. A dispatched worker runs in a worktree slot whose
// own `.backlog/` copy holds no tasks, so a hook that derives the board root from its cwd finds no
// `task_prefix`, matches nothing, and injects no task block at all.
describe('resolveBoardRoot — BACKLOG_CWD wins over the derived repo root', () => {
  it('uses BACKLOG_CWD when the caller set it', () => {
    assert.equal(resolveBoardRoot('/slots/dispatch-a', { BACKLOG_CWD: '/main/checkout' }), '/main/checkout');
  });

  it('falls back to the derived repo root when it is absent or blank', () => {
    assert.equal(resolveBoardRoot('/slots/dispatch-a', {}), '/slots/dispatch-a');
    assert.equal(resolveBoardRoot('/slots/dispatch-a', { BACKLOG_CWD: '   ' }), '/slots/dispatch-a');
  });
});

describe('isDispatchedRun', () => {
  it('is true only for the dispatcher own sentinel value', () => {
    assert.equal(isDispatchedRun({ BACKLOG_DISPATCH_ACTIVE: '1' }), true);
    assert.equal(isDispatchedRun({ BACKLOG_DISPATCH_ACTIVE: '0' }), false);
    assert.equal(isDispatchedRun({}), false);
  });
});

// L3: in a dispatched run the Task Gate has already been walked by the dispatcher — it set the task
// `In Progress` before the worker existed, and the worker may not write the status at all. Pointing
// a headless worker at the interactive gate invites exactly the write the close then fails it for.
describe('buildTaskBlock — the footer depends on who is reading it', () => {
  const view = (): string => 'Title: Fix the thing\nStatus: In Progress';

  it('interactive: points at the Task Gate for the intent judgment', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-12', view, false);
    assert.ok(result);
    const { block } = result;
    assert.match(block, /Task Gate/);
    assert.ok(!/despachada/i.test(block));
  });

  it('dispatched: states the fact and forbids the status write instead', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-12', view, true);
    assert.ok(result);
    const { block } = result;
    assert.match(block, /Ejecución despachada/);
    assert.match(block, /no cambies su estado/);
    assert.ok(!/Task Gate/.test(block), 'a headless worker has no interactive gate to follow');
  });
});

describe('buildTaskBlock — content and truncation (task 7.1)', () => {
  it('emits the task id and its text under a dedicated heading', () => {
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-12', () =>
      'Title: Fix the thing\nStatus: To Do\nDescription: details here',
    );
    assert.ok(result);
    const { block } = result;
    assert.match(block, /T-12/);
    assert.match(block, /Fix the thing/);
  });

  it('truncates the task text at MAX_TASK_BLOCK_CHARS', () => {
    const longText = 'x'.repeat(10_000);
    const result = buildTaskBlock(taskFixtureRoot, 'trabajemos t-12', () => longText);
    assert.ok(result);
    const { block } = result;
    // The block carries heading/footer text besides the task body, so assert
    // it is meaningfully shorter than the untruncated 10,000-char body rather
    // than pin an exact byte count.
    assert.ok(block.length < 6000, `expected a truncated block, got ${block.length} chars`);
    assert.match(block, /truncat/i);
  });
});

describe('buildHookOutput — one JSON object, or nothing (T-223)', () => {
  it('returns null when there is neither context nor a title', () => {
    assert.equal(buildHookOutput('', null), null);
  });

  it('carries the context in additionalContext and omits sessionTitle when there is no title', () => {
    const out = buildHookOutput('some context\n', null);
    assert.ok(out);
    const parsed = JSON.parse(out) as { hookSpecificOutput: Record<string, unknown> };
    assert.deepEqual(parsed.hookSpecificOutput, {
      hookEventName: 'UserPromptSubmit',
      additionalContext: 'some context\n',
    });
    assert.ok(!('sessionTitle' in parsed.hookSpecificOutput));
  });

  it('sets sessionTitle next to additionalContext', () => {
    const out = buildHookOutput('ctx', 'T-12');
    assert.ok(out);
    const parsed = JSON.parse(out) as { hookSpecificOutput: Record<string, unknown> };
    assert.deepEqual(parsed.hookSpecificOutput, {
      hookEventName: 'UserPromptSubmit',
      additionalContext: 'ctx',
      sessionTitle: 'T-12',
    });
  });

  it('still emits the title when the context is empty', () => {
    const out = buildHookOutput('', 'T-3.1');
    assert.ok(out);
    const parsed = JSON.parse(out) as { hookSpecificOutput: Record<string, unknown> };
    assert.equal(parsed.hookSpecificOutput.sessionTitle, 'T-3.1');
  });
});

describe('isTaskCommand — only the /task command titles the session (T-223)', () => {
  it('accepts /task followed by an id, case-insensitively and with surrounding whitespace', () => {
    assert.equal(isTaskCommand('/task T-12'), true);
    assert.equal(isTaskCommand('  /TASK t-3.1  '), true);
  });

  it('rejects prompts that merely name a task or use another command', () => {
    assert.equal(isTaskCommand('hablemos de T-12'), false);
    assert.equal(isTaskCommand('trabajemos /task T-12'), false);
    assert.equal(isTaskCommand('/tasks T-12'), false);
    assert.equal(isTaskCommand('/task'), false);
  });
});

describe('Full hook subprocess — fail-open stderr contract + block order', () => {
  it('index absent: exits 0 and writes no stderr notice about skills', () => {
    // Never touch the REAL versioned `.claude/skills-triggers-index.json` —
    // mount the minimum tree `findRepoRoot` needs (a `package.json` named
    // `aurora-catalyst`) in an isolated temp dir instead, so the hook resolves
    // ITS repo root to a place that genuinely has no skill index, without
    // renaming anything in this worktree.
    const tempRoot = mkdtempSync(join(tmpdir(), 'hook-index-absent-'));
    try {
      writeFileSync(join(tempRoot, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      const { status, stderr } = runHook({ prompt: 'idiomas y switcher', cwd: tempRoot });
      assert.equal(status, 0);
      assert.ok(!/skill/i.test(stderr), `expected no skill-related stderr notice, got: ${stderr}`);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('emits blocks in order business rules, then harness rules, then skills, when all three match', () => {
    const prompt = 'necesito ayuda con el proveedor, el barrel import, y el switcher de idiomas';
    const { stdout: raw, status } = runHook({ prompt, cwd: REPO_ROOT });
    assert.equal(status, 0);
    const output = parseHookOutput(raw);
    const stdout = output.additionalContext ?? '';
    assert.ok(!('sessionTitle' in output), 'no task in the prompt: no session title');
    const brIdx = stdout.indexOf('Business rules potencialmente relevantes');
    const hrIdx = stdout.indexOf('Harness rules que gobiernan este trabajo');
    const skillsIdx = stdout.indexOf('Skills relevantes para este prompt');
    assert.ok(brIdx !== -1, 'expected a BR block');
    assert.ok(hrIdx !== -1, 'expected an HR block');
    assert.ok(skillsIdx !== -1, 'expected a skills block');
    assert.ok(brIdx < hrIdx && hrIdx < skillsIdx, 'expected order BR -> HR -> skills');
  });

  it('emits the task block before the skill block (task 7.2)', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'hook-task-order-'));
    const binDir = join(tempRoot, 'fakebin');
    try {
      writeFileSync(join(tempRoot, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeBacklogConfigFixture(tempRoot, 't');
      writeSkillIndexFixture(tempRoot, [
        { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] },
      ]);
      mkdirSync(binDir, { recursive: true });
      const fakeBacklogPath = join(binDir, 'backlog');
      writeFileSync(
        fakeBacklogPath,
        [
          '#!/bin/sh',
          'if [ "$1" = "task" ] && [ "$2" = "view" ] && [ "$3" = "T-1" ] && [ "$4" = "--plain" ]; then',
          '  echo "Title: Test task"',
          '  echo "Status: To Do"',
          '  exit 0',
          'fi',
          'exit 1',
          '',
        ].join('\n'),
        { mode: 0o755 },
      );

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ prompt: 'trabajemos t-1, y necesito ayuda con idiomas', cwd: tempRoot }),
        cwd: tempRoot,
        encoding: 'utf-8',
        env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
      });

      assert.equal(result.status, 0);
      const output = parseHookOutput(result.stdout);
      assert.ok(!('sessionTitle' in output), `a plain prompt naming a task sets no title, got: ${result.stdout}`);
      const context = output.additionalContext ?? '';
      const taskIdx = context.indexOf('T-1');
      const skillsIdx = context.indexOf('Skills relevantes para este prompt');
      assert.ok(taskIdx !== -1, `expected the task block, got: ${result.stdout}`);
      assert.ok(skillsIdx !== -1, `expected the skills block, got: ${result.stdout}`);
      assert.ok(taskIdx < skillsIdx, 'expected the task block before the skill block');
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('/task <id> with an existing task: sets sessionTitle to the verified id and keeps the task block', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'hook-task-command-'));
    const binDir = join(tempRoot, 'fakebin');
    try {
      writeFileSync(join(tempRoot, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeBacklogConfigFixture(tempRoot, 't');
      mkdirSync(binDir, { recursive: true });
      writeFileSync(
        join(binDir, 'backlog'),
        ['#!/bin/sh', 'echo "Title: Test task"', 'echo "Status: To Do"', ''].join('\n'),
        { mode: 0o755 },
      );

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ prompt: '/task t-1', cwd: tempRoot }),
        cwd: tempRoot,
        encoding: 'utf-8',
        env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
      });

      assert.equal(result.status, 0);
      const output = parseHookOutput(result.stdout);
      assert.equal(output.sessionTitle, 'T-1');
      assert.match(output.additionalContext ?? '', /El prompt nombra la tarea T-1/);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('task view fails: the emitted output carries no sessionTitle (AC3)', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'hook-task-fail-'));
    const binDir = join(tempRoot, 'fakebin');
    try {
      writeFileSync(join(tempRoot, 'package.json'), JSON.stringify({ name: 'aurora-catalyst' }), 'utf-8');
      writeBacklogConfigFixture(tempRoot, 't');
      writeSkillIndexFixture(tempRoot, [
        { name: 'catalyst-langs', path: '.claude/skills/catalyst-langs/SKILL.md', triggers: ['idiomas'] },
      ]);
      mkdirSync(binDir, { recursive: true });
      writeFileSync(join(binDir, 'backlog'), ['#!/bin/sh', 'exit 1', ''].join('\n'), { mode: 0o755 });

      const result = spawnSync('npx', ['tsx', HOOK_PATH], {
        input: JSON.stringify({ prompt: '/task t-1 idiomas', cwd: tempRoot }),
        cwd: tempRoot,
        encoding: 'utf-8',
        env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
      });

      assert.equal(result.status, 0);
      const output = parseHookOutput(result.stdout);
      assert.ok(!('sessionTitle' in output), `expected no sessionTitle, got: ${result.stdout}`);
      assert.match(output.additionalContext ?? '', /Skills relevantes/, 'the other blocks still flow');
          } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
