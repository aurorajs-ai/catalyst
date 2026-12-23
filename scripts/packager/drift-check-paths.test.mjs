/**
 * Guards `.github/workflows/cli-template-drift-check.yml`'s `paths:` filter against silently
 * narrowing again.
 *
 * The drift check only RUNS when its `paths:` filter matches the pull request's changed files —
 * `copyMonorepo()` (`scripts/packager/monorepo.mjs`) mirrors far more of the repository root than
 * `backend/**`/`frontend/**`/`package.json`/`pnpm-workspace.yaml`/`scripts/packager/**` (the set the
 * workflow listed before this test existed): `.claude/**`, `.husky/**`, `docs/**`,
 * `blueprint/harness-rules-index.json`, `CLAUDE.md`, etc. A PR that only edits a skill under
 * `.claude/skills/` desynchronizes the mirror and the gate never even triggers. This test resolves
 * every glob `copyMonorepo()` copies against the workflow's `paths:` list and fails if one is
 * missing, so the two cannot drift apart the way they did before. The business-rules sidecar
 * (`lib/business-rules-sidecar.mjs`) is built from `blueprint/*\/business-rules/*.md`, which is not a
 * `copyMonorepo()` glob, so its own source glob is asserted separately; so is the module-definitions
 * sidecar's (`blueprint/*\/*.module.yaml`).
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  AGENTS_SOURCE_GLOB,
  BUSINESS_RULES_SOURCE_GLOB,
  MANUAL_SOURCE_GLOB,
  MODULE_DEFINITIONS_SOURCE_GLOB,
  SIDECAR_ROOT_FILE_GLOBS,
} from './lib/index.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const MONOREPO_PACKAGER_PATH = path.join(REPO_ROOT, 'scripts', 'packager', 'monorepo.mjs');
const WORKFLOW_PATH = path.join(REPO_ROOT, '.github', 'workflows', 'cli-template-drift-check.yml');

/** Extracts the glob string literals passed to `fg([...])` inside `copyMonorepo()`. */
function extractCopyMonorepoGlobs() {
  const source = fs.readFileSync(MONOREPO_PACKAGER_PATH, 'utf8');

  const functionMatch = source.match(/async function copyMonorepo\(\)[\s\S]*?\n}/);
  assert.ok(functionMatch, 'expected to find copyMonorepo() in monorepo.mjs');

  const arrayMatch = functionMatch[0].match(/await fg\(\s*\[([\s\S]*?)\]/);
  assert.ok(arrayMatch, 'expected to find the fg([...]) glob array inside copyMonorepo()');

  return [...arrayMatch[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

/** Extracts the `paths:` list under the `pull_request:` trigger of the drift-check workflow. */
function extractWorkflowPaths() {
  const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf8');

  const pathsMatch = yaml.match(/paths:\n((?:[ \t]*-[ \t]*'[^']*'\n?)+)/);
  assert.ok(pathsMatch, 'expected to find a paths: list in the drift-check workflow');

  return [...pathsMatch[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

describe('the drift-check workflow paths: filter covers the business-rules sidecar sources', () => {
  it('lists BUSINESS_RULES_SOURCE_GLOB, so a PR that changes only a rule file runs the check', () => {
    assert.ok(
      extractWorkflowPaths().includes(BUSINESS_RULES_SOURCE_GLOB),
      `the sidecar is built from ${BUSINESS_RULES_SOURCE_GLOB}, but the workflow's paths: filter ` +
        'does not list it',
    );
  });
});

describe('the drift-check workflow covers the manual sidecar', () => {
  it('lists MANUAL_SOURCE_GLOB in paths:, so a PR that changes only a manual chapter runs the check', () => {
    assert.ok(
      extractWorkflowPaths().includes(MANUAL_SOURCE_GLOB),
      `the manual sidecar is built from ${MANUAL_SOURCE_GLOB}, but the workflow's paths: filter ` +
        'does not list it',
    );
  });
});

describe('the drift-check workflow covers the module-definitions sidecar', () => {
  it('lists MODULE_DEFINITIONS_SOURCE_GLOB in paths:, so a PR that changes only a module.yaml runs the check', () => {
    assert.ok(
      extractWorkflowPaths().includes(MODULE_DEFINITIONS_SOURCE_GLOB),
      `the module-definitions sidecar is built from ${MODULE_DEFINITIONS_SOURCE_GLOB}, but the ` +
        "workflow's paths: filter does not list it",
    );
  });
});

describe('the drift-check workflow covers the agents sidecar', () => {
  it('lists AGENTS_SOURCE_GLOB in paths:, so a PR that changes only an .agent file runs the check', () => {
    assert.ok(
      extractWorkflowPaths().includes(AGENTS_SOURCE_GLOB),
      `the agents sidecar is built from ${AGENTS_SOURCE_GLOB}, but the workflow's paths: filter ` +
        'does not list it',
    );
  });
});

describe('the drift-check workflow covers the sidecar root files', () => {
  it('lists every SIDECAR_ROOT_FILE_GLOBS entry in paths:, so a PR that changes only processes.yaml, CONTEXT.md or actions.yaml runs the check', () => {
    assert.deepEqual(SIDECAR_ROOT_FILE_GLOBS, [
      'blueprint/*/processes.yaml',
      'blueprint/*/CONTEXT.md',
      'blueprint/*/actions.yaml',
    ]);
    const workflowPaths = extractWorkflowPaths();
    const missing = SIDECAR_ROOT_FILE_GLOBS.filter((glob) => !workflowPaths.includes(glob));
    assert.deepEqual(missing, [], `the sidecar ships these sources, but paths: does not list ${missing}`);
  });
});

describe('the drift-check workflow paths: filter stays in lockstep with copyMonorepo()', () => {
  it('lists every glob copyMonorepo() copies from the repository root', () => {
    const copyMonorepoGlobs = extractCopyMonorepoGlobs();
    const workflowPaths = extractWorkflowPaths();

    assert.ok(copyMonorepoGlobs.length > 0, 'expected at least one glob in copyMonorepo()');

    const missing = copyMonorepoGlobs.filter((glob) => !workflowPaths.includes(glob));
    assert.deepEqual(
      missing,
      [],
      `copyMonorepo() copies these globs, but the drift-check workflow's paths: filter does not ` +
        `list them, so a PR touching only them never triggers the drift check: ${missing.join(', ')}`,
    );
  });
});

describe('the drift-check workflow covers the package manifests', () => {
  it("lists blueprint/packages/**, so a PR that changes only a manifest's copy paths runs the check", () => {
    assert.ok(
      extractWorkflowPaths().includes('blueprint/packages/**'),
      'the packager publishes each package from blueprint/packages/<package>.yaml, but the ' +
        "workflow's paths: filter does not list it",
    );
  });
});

describe('the drift-check workflow covers the OpenSpec skill sources', () => {
  it('lists .agents/**, so a PR that changes only the skills behind the .claude/skills symlinks runs the check', () => {
    // WHY explicit: `.agents/` is not a copyMonorepo() root; the mirror reaches it only through the
    // `.claude/skills/openspec-*` symlinks, so the lockstep test above cannot derive it.
    assert.ok(
      extractWorkflowPaths().includes('.agents/**'),
      'the packager mirrors .claude/skills/openspec-* symlinks that point into .agents/skills, but ' +
        "the workflow's paths: filter does not list .agents/**",
    );
  });
});

describe('the drift-check workflow covers the mobile template', () => {
  // WHY explicit: the mobile application is not a copyMonorepo() root, and the palette generator and
  // the dev server script that travel with it live in `scripts/`, outside every other listed glob.
  for (const watched of ['mobile/**', 'scripts/theme/**', 'scripts/mobile-dev.ts']) {
    it(`lists ${watched} in paths:, so a PR that changes only it runs the check`, () => {
      assert.ok(
        extractWorkflowPaths().includes(watched),
        `the mobile template is built from ${watched}, but the workflow's paths: filter does not list it`,
      );
    });
  }

  it('compares templates/mobile too, so a stale mobile mirror fails the check', () => {
    const yaml = fs.readFileSync(WORKFLOW_PATH, 'utf8');
    const compared = [...yaml.matchAll(/git status --porcelain -- packages\/cli\/src\/templates\/\{([^}]+)\}/g)];

    assert.ok(compared.length > 0, 'expected the mirror comparison in the workflow');
    for (const [, directories] of compared) {
      assert.ok(directories.split(',').includes('mobile'), `the comparison {${directories}} omits mobile`);
    }
  });
});
