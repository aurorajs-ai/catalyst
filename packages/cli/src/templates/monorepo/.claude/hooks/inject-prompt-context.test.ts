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
  buildSkillPointersBlock,
  scoreKeywords,
} from './inject-prompt-context.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOK_PATH = join(__dirname, 'inject-prompt-context.ts');
const REPO_ROOT = findRepoRoot(process.cwd());
const BASELINE_PATH = join(__dirname, '__fixtures__', 'br-hr-regression-baseline.txt');
const BR_HR_PROMPT = 'necesito ayuda con el proveedor y el barrel import de este modulo';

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
    const { stdout, status } = runHook({ prompt, cwd: REPO_ROOT });
    assert.equal(status, 0);
    const brIdx = stdout.indexOf('Business rules potencialmente relevantes');
    const hrIdx = stdout.indexOf('Harness rules que gobiernan este trabajo');
    const skillsIdx = stdout.indexOf('Skills relevantes para este prompt');
    assert.ok(brIdx !== -1, 'expected a BR block');
    assert.ok(hrIdx !== -1, 'expected an HR block');
    assert.ok(skillsIdx !== -1, 'expected a skills block');
    assert.ok(brIdx < hrIdx && hrIdx < skillsIdx, 'expected order BR -> HR -> skills');
  });
});
