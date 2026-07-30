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
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { discoverProjects } from './generate-skills-index.ts';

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
