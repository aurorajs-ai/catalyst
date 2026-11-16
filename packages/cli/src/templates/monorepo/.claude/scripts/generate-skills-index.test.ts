/**
 * Behavior contract for `discoverProjects` — runs against the REAL function
 * exported from `./generate-skills-index.ts` (no re-implementation), so a
 * regression in scope discovery makes this test fail.
 *
 * Runner: Node's built-in test runner through `tsx` for the TS source — the same
 * lightweight pattern as `.claude/hooks/architecture-checkpoint.test.ts`.
 * Invoke via `pnpm test:skills-index`.
 *
 * Pins the contract the `enforce-scoped-skill-discovery` change depends on: a
 * scope is discovered at ANY depth as long as it carries BOTH markers
 * (`.claude/` + `CLAUDE.md`). The pre-change implementation only scanned
 * immediate subdirectories of the monorepo root, which is why
 * `packages/core-back/CLAUDE.md`, `packages/core-front/CLAUDE.md` and
 * `packages/cli/CLAUDE.md` carried no injected index.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { collectSkillTriggerEntries, discoverProjects, writeSkillTriggerIndex } from './generate-skills-index.ts';

let root: string;

/** Creates a scope with both markers: `.claude/skills/<slug>/SKILL.md` + `CLAUDE.md`. */
function makeScope(relativePath: string, skillSlug: string): void {
  const dir = relativePath === '' ? root : join(root, relativePath);
  mkdirSync(join(dir, '.claude', 'skills', skillSlug), { recursive: true });
  writeFileSync(join(dir, '.claude', 'skills', skillSlug, 'SKILL.md'), '# skill\n');
  writeFileSync(join(dir, 'CLAUDE.md'), '# scope\n');
}

before(() => {
  root = mkdtempSync(join(tmpdir(), 'skills-index-'));

  makeScope('', 'root-skill'); //                      depth 0 — the monorepo root
  makeScope('frontend', 'fe-skill'); //                depth 1 — already worked
  makeScope(join('packages', 'cli'), 'cli-skill'); //  depth 2 — the regression
  makeScope(join('apps', 'web', 'admin'), 'deep'); //  depth 3 — arbitrary depth

  // Only CLAUDE.md, no `.claude/` → NOT a scope (one marker is not enough).
  mkdirSync(join(root, 'packages', 'only-claude-md'), { recursive: true });
  writeFileSync(join(root, 'packages', 'only-claude-md', 'CLAUDE.md'), '# not a scope\n');

  // Only `.claude/`, no CLAUDE.md → NOT a scope (nowhere to inject the index).
  mkdirSync(join(root, 'packages', 'only-claude-dir', '.claude', 'skills'), { recursive: true });

  // Both markers but inside node_modules → MUST be pruned.
  makeScope(join('node_modules', 'some-dep'), 'dep-skill');

  // Both markers but inside a build output dir → MUST be pruned.
  makeScope(join('frontend', 'dist', 'leftover'), 'stale-skill');

  // The CLI's codegen scaffolds carry a MIRROR of the real `.claude/` + CLAUDE.md,
  // copied verbatim by `scripts/packager/monorepo.mjs`. They are packager-owned
  // codegen INPUT, not scopes: injecting an index there would produce a spurious
  // diff in the scaffold mirror on every SessionStart.
  makeScope(join('packages', 'cli', 'src', 'templates', 'monorepo'), 'mirrored');
  makeScope(join('packages', 'cli', 'src', 'templates', 'backend', 'application'), 'mirrored');
});

after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('discoverProjects', () => {
  it('discovers the monorepo root itself', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(names.includes('root'), `expected "root" in ${JSON.stringify(names)}`);
  });

  it('discovers a depth-1 scope (frontend/backend)', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(names.includes('frontend'), `expected "frontend" in ${JSON.stringify(names)}`);
  });

  it('discovers a depth-2 scope — the packages/* regression this change fixes', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      names.includes('packages/cli'),
      `expected "packages/cli" in ${JSON.stringify(names)}`,
    );
  });

  it('discovers a scope at arbitrary depth', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      names.includes('apps/web/admin'),
      `expected "apps/web/admin" in ${JSON.stringify(names)}`,
    );
  });

  it('requires BOTH markers — a lone CLAUDE.md is not a scope', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(!names.includes('packages/only-claude-md'));
  });

  it('requires BOTH markers — a lone .claude/ is not a scope', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(!names.includes('packages/only-claude-dir'));
  });

  it('prunes node_modules', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      !names.some((n) => n.includes('node_modules')),
      `node_modules leaked into ${JSON.stringify(names)}`,
    );
  });

  it('prunes build output directories', () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      !names.some((n) => n.includes('dist')),
      `dist leaked into ${JSON.stringify(names)}`,
    );
  });

  it("prunes the CLI's codegen scaffolds — packager-owned mirrors, not scopes", () => {
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      !names.some((n) => n.startsWith('packages/cli/src/templates')),
      `scaffold mirror leaked into ${JSON.stringify(names)}`,
    );
  });

  it('still discovers packages/cli itself once it carries both markers', () => {
    // The scaffold prune must be scoped to `src/templates`, not to the package:
    // moving a skill into `packages/cli/.claude/skills/` has to make it a scope.
    makeScope(join('packages', 'cli'), 'cli-own-skill');
    const names = discoverProjects(root).map((p) => p.name);
    assert.ok(
      names.includes('packages/cli'),
      `expected "packages/cli" in ${JSON.stringify(names)}`,
    );
  });

  it('reports scope names as root-relative paths, so nested scopes are unambiguous', () => {
    const projects = discoverProjects(root);
    const cli = projects.find((p) => p.name === 'packages/cli');
    assert.ok(cli, 'packages/cli not discovered');
    assert.equal(cli.projectDir, join(root, 'packages', 'cli'));
  });

  it('returns a deterministic order (stable across runs)', () => {
    const first = discoverProjects(root).map((p) => p.name);
    const second = discoverProjects(root).map((p) => p.name);
    assert.deepEqual(first, second);
  });
});

/**
 * Behavior contract for `collectSkillTriggerEntries` / `writeSkillTriggerIndex` —
 * the `inject-skill-triggers-on-prompt` change's second generator output. Pins
 * D2 (data-driven, no allowlist of skill names or scopes), D3 (deterministic,
 * no timestamp — the file is committed AND mirrored to the CLI scaffold, so a
 * volatile byte would diff on every SessionStart), and D4 (the minimal
 * `{ name, path, triggers }` shape, not `IndexedRule`).
 */
let triggerRoot: string;

/** Writes a real SKILL.md with YAML frontmatter — declares `metadata.triggers` only if provided. */
function writeSkillMd(
  scopeDir: string,
  slug: string,
  opts: { name?: string; triggers?: string[] } = {},
): void {
  const dir = join(scopeDir, '.claude', 'skills', slug);
  mkdirSync(dir, { recursive: true });
  const name = opts.name ?? slug;
  const triggersBlock = opts.triggers
    ? `  triggers:\n${opts.triggers.map((t) => `    - ${t}`).join('\n')}\n`
    : '';
  const content = `---
name: ${name}
description: 'fixture skill'
license: MIT
metadata:
  author: aurora
  version: '1.0'
${triggersBlock}---

## Fixture body
`;
  writeFileSync(join(dir, 'SKILL.md'), content, 'utf-8');
}

before(() => {
  triggerRoot = mkdtempSync(join(tmpdir(), 'skills-triggers-'));

  // Root scope, both markers.
  mkdirSync(join(triggerRoot, '.claude'), { recursive: true });
  writeFileSync(join(triggerRoot, 'CLAUDE.md'), '# root scope\n');
  writeSkillMd(triggerRoot, 'catalyst-langs-fixture', {
    name: 'catalyst-langs-fixture',
    triggers: ['idiomas', 'switcher'],
  });
  // A SKILL.md with NO metadata.triggers field — must NOT produce an entry.
  writeSkillMd(triggerRoot, 'typescript-fixture', { name: 'typescript-fixture' });

  // Nested scope (e.g. "frontend"), also carrying both markers, ALSO declaring
  // triggers — must be indexed too: the scan is data-driven, not root-only.
  const nestedDir = join(triggerRoot, 'frontend');
  mkdirSync(nestedDir, { recursive: true });
  writeFileSync(join(nestedDir, 'CLAUDE.md'), '# nested scope\n');
  writeSkillMd(nestedDir, 'nested-fixture', {
    name: 'nested-fixture',
    triggers: ['nested term'],
  });

  // A worktree checkout under `.claude/worktrees/<branch>/` carries its OWN
  // `node_modules`, which can contain SKILL.md-shaped files inside dependency
  // packages — `scanMdFiles` must prune BOTH `worktrees/` and `node_modules/`
  // so these never repollute the generated skills-triggers-index.json.
  mkdirSync(
    join(triggerRoot, '.claude', 'worktrees', 'feature-branch', 'node_modules', 'some-dep'),
    { recursive: true },
  );
  writeFileSync(
    join(triggerRoot, '.claude', 'worktrees', 'feature-branch', 'node_modules', 'some-dep', 'SKILL.md'),
    `---
name: leaked-worktree-fixture
description: 'fixture skill'
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - leaked worktree term
---

## Fixture body
`,
    'utf-8',
  );

  // node_modules directly under `.claude/` (no worktree involved) must ALSO
  // be pruned — the two directory names are pruned independently.
  mkdirSync(join(triggerRoot, '.claude', 'node_modules', 'some-other-dep'), { recursive: true });
  writeFileSync(
    join(triggerRoot, '.claude', 'node_modules', 'some-other-dep', 'SKILL.md'),
    `---
name: leaked-node-modules-fixture
description: 'fixture skill'
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - leaked node_modules term
---

## Fixture body
`,
    'utf-8',
  );
});

after(() => {
  rmSync(triggerRoot, { recursive: true, force: true });
});

describe('collectSkillTriggerEntries', () => {
  it('indexes a SKILL.md that declares metadata.triggers, with name/path/triggers', () => {
    const entries = collectSkillTriggerEntries(triggerRoot);
    const entry = entries.find((e) => e.name === 'catalyst-langs-fixture');
    assert.ok(entry, `expected an entry for catalyst-langs-fixture in ${JSON.stringify(entries)}`);
    assert.equal(entry.path, '.claude/skills/catalyst-langs-fixture/SKILL.md');
    assert.deepEqual(entry.triggers, ['idiomas', 'switcher']);
  });

  it('does NOT index a SKILL.md with no metadata.triggers field', () => {
    const entries = collectSkillTriggerEntries(triggerRoot);
    assert.ok(!entries.some((e) => e.name === 'typescript-fixture'));
  });

  it('is data-driven: a nested-scope SKILL.md declaring triggers IS indexed, no allowlist', () => {
    const entries = collectSkillTriggerEntries(triggerRoot);
    const entry = entries.find((e) => e.name === 'nested-fixture');
    assert.ok(entry, `expected an entry for nested-fixture in ${JSON.stringify(entries)}`);
    assert.equal(entry.path, 'frontend/.claude/skills/nested-fixture/SKILL.md');
    assert.deepEqual(entry.triggers, ['nested term']);
  });

  it('prunes .claude/worktrees/** — a worktree checkout must not repollute the index', () => {
    const entries = collectSkillTriggerEntries(triggerRoot);
    assert.ok(
      !entries.some((e) => e.name === 'leaked-worktree-fixture'),
      `worktree leaked into ${JSON.stringify(entries)}`,
    );
  });

  it('prunes .claude/node_modules/** independently of the worktrees prune', () => {
    const entries = collectSkillTriggerEntries(triggerRoot);
    assert.ok(
      !entries.some((e) => e.name === 'leaked-node-modules-fixture'),
      `node_modules leaked into ${JSON.stringify(entries)}`,
    );
  });
});

/**
 * Isolated on purpose, in its OWN fixture root and its OWN `describe`, never
 * sharing a temp dir or a raw content string with any other test in this
 * file. Reason, discovered while hardening this exact test: `gray-matter`
 * caches by the RAW file string in a module-level `matter.cache`, and it
 * populates that cache entry BEFORE calling the parser that can throw — so a
 * SECOND `matter()` call on the identical malformed string returns the
 * pre-parse (empty) fallback silently instead of throwing again. Sharing the
 * broken fixture with `triggerRoot` above made this test a false negative:
 * mutating away the production `try/catch` only made the FIRST test in the
 * file (whichever happened to run first against that content) fail, while
 * every later call silently stopped throwing — the mutation went undetected
 * by any test placed after that first one. A dedicated fixture with content
 * parsed nowhere else guarantees the one real parse attempt happens here.
 */
let malformedRoot: string;

before(() => {
  malformedRoot = mkdtempSync(join(tmpdir(), 'skills-triggers-malformed-'));
  writeFileSync(join(malformedRoot, 'CLAUDE.md'), '# malformed-fixture scope\n');

  // The real shape seen in `catalyst-cross-bounded-context-ports/SKILL.md`
  // before it was rewritten: an unquoted colon inside a plain-scalar
  // `description` (here, "imports: [SomeModule]") that js-yaml parses as a
  // broken mapping pair. This ONE file must degrade in isolation — never
  // crash the whole scan.
  const brokenDir = join(malformedRoot, '.claude', 'skills', 'broken-fixture');
  mkdirSync(brokenDir, { recursive: true });
  writeFileSync(
    join(brokenDir, 'SKILL.md'),
    `---
name: broken-fixture
description: Unique marker qzx91f — text mentioning imports: [SomeModule] which breaks YAML flow.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - broken term
---

## Fixture body
`,
    'utf-8',
  );

  writeSkillMd(malformedRoot, 'well-formed-fixture', {
    name: 'well-formed-fixture',
    triggers: ['well formed term'],
  });
});

after(() => {
  rmSync(malformedRoot, { recursive: true, force: true });
});

describe('collectSkillTriggerEntries — malformed frontmatter degrades in isolation', () => {
  it('degrades a single malformed SKILL.md without throwing, and still indexes the rest', () => {
    let entries: ReturnType<typeof collectSkillTriggerEntries> = [];
    assert.doesNotThrow(() => {
      entries = collectSkillTriggerEntries(malformedRoot);
    });
    assert.ok(!entries.some((e) => e.name === 'broken-fixture'), 'malformed skill must be excluded');
    assert.ok(
      entries.some((e) => e.name === 'well-formed-fixture'),
      'the well-formed sibling must still be indexed',
    );
  });
});

describe('writeSkillTriggerIndex — determinism (D3)', () => {
  it('produces byte-identical output across two consecutive runs with no changes', () => {
    writeSkillTriggerIndex(triggerRoot);
    const first = readFileSync(join(triggerRoot, '.claude', 'skills-triggers-index.json'), 'utf-8');
    writeSkillTriggerIndex(triggerRoot);
    const second = readFileSync(join(triggerRoot, '.claude', 'skills-triggers-index.json'), 'utf-8');
    assert.equal(first, second);
  });

  it('contains no timestamp or volatile counter', () => {
    writeSkillTriggerIndex(triggerRoot);
    const raw = readFileSync(join(triggerRoot, '.claude', 'skills-triggers-index.json'), 'utf-8');
    assert.ok(!/generatedAt/i.test(raw), 'index must not contain a generatedAt field');
    assert.ok(!/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw), 'index must not contain an ISO timestamp');
  });

  it('parses back to the same entries collectSkillTriggerEntries produces', () => {
    writeSkillTriggerIndex(triggerRoot);
    const raw = readFileSync(join(triggerRoot, '.claude', 'skills-triggers-index.json'), 'utf-8');
    const parsed = JSON.parse(raw);
    const expected = collectSkillTriggerEntries(triggerRoot);
    assert.deepEqual(parsed.skills, expected);
  });
});

describe('collectSkillTriggerEntries — symlinked skill directory (OpenSpec 2.0 layout)', () => {
  it('discovers a skill whose directory is a symlink to another directory, like a real one', () => {
    const linkRoot = mkdtempSync(join(tmpdir(), 'skills-symlink-'));
    try {
      mkdirSync(join(linkRoot, '.claude', 'skills'), { recursive: true });
      writeFileSync(join(linkRoot, 'CLAUDE.md'), '# root scope\n');
      // The real skill lives outside `.claude/skills`; `writeSkillMd` nests it under `.claude/skills`.
      writeSkillMd(join(linkRoot, 'store'), 'linked-fixture', {
        name: 'linked-fixture',
        triggers: ['linked term'],
      });
      symlinkSync(
        join(linkRoot, 'store', '.claude', 'skills', 'linked-fixture'),
        join(linkRoot, '.claude', 'skills', 'linked-fixture'),
        'dir',
      );

      const entries = collectSkillTriggerEntries(linkRoot);
      assert.ok(
        entries.some((e) => e.name === 'linked-fixture' && e.path === '.claude/skills/linked-fixture/SKILL.md'),
        `symlinked skill dropped from ${JSON.stringify(entries)}`,
      );
    } finally {
      rmSync(linkRoot, { recursive: true, force: true });
    }
  });
});
