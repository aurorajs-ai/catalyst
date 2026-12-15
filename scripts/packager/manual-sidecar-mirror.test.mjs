/**
 * Coverage of the committed manual sidecar mirror: `packages/cli/src/templates/backend/manual/` holds exactly
 * the bounded contexts a catalog package installs AND that have a `blueprint/<bc>/manual/` directory,
 * a `processes.yaml` or a `CONTEXT.md`, each folder identical to those sources (the manual tree plus
 * the root files that exist). Inspects the real mirror, like
 * `business-rules-sidecar-mirror.test.mjs`: a source chapter that changes without a packager run
 * fails here before `cli-template-drift-check.yml` says the same in CI.
 *
 * The candidate bounded contexts are enumerated on purpose: they pin the CONTRACT (which ones ship),
 * while the comparison pins the COPY. A bounded context outside the list that gains a manual must
 * stay out of the sidecar.
 *
 * Runner: `node --test scripts/packager/manual-sidecar-mirror.test.mjs` (or `pnpm test:packager`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SIDECAR_ROOT_FILES } from './lib/index.mjs';
import { publishSolutionTree } from './lib/publish-solution-tree.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const SIDECAR_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'manual');
const PACKAGED_BOUNDED_CONTEXTS = [
  'auditing',
  'authorization-code',
  'automation',
  'common',
  'dashboard',
  'fiscal',
  'hub',
  'iam',
  'o-auth',
  'queue-manager',
  'reporting',
  'sap-integration',
  'storage-account',
  'tools',
];

const manualDirOf = (boundedContext) => path.join(REPO_ROOT, 'blueprint', boundedContext, 'manual');
const rootFilesOf = (boundedContext) =>
  SIDECAR_ROOT_FILES.filter((file) => fs.existsSync(path.join(REPO_ROOT, 'blueprint', boundedContext, file)));

/** Every file the sidecar of a bounded context must hold, as sidecar-relative path -> source path. */
function expectedSidecar(boundedContext) {
  const files = new Map();
  const manualDir = manualDirOf(boundedContext);
  if (fs.existsSync(manualDir)) {
    for (const file of listFiles(manualDir)) files.set(file, path.join(manualDir, file));
  }
  for (const file of rootFilesOf(boundedContext)) {
    files.set(file, path.join(REPO_ROOT, 'blueprint', boundedContext, file));
  }
  return files;
}

function listFiles(dir, base = dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.join(dir, entry.name), base)
        : [path.relative(base, path.join(dir, entry.name))],
    )
    .sort();
}

const shipped = PACKAGED_BOUNDED_CONTEXTS.filter((boundedContext) => expectedSidecar(boundedContext).size > 0);

describe('the committed manual sidecar', () => {
  it('has a folder for exactly the packaged bounded contexts that hold a manual, a processes.yaml or a CONTEXT.md', () => {
    const present = fs.existsSync(SIDECAR_DIR) ? fs.readdirSync(SIDECAR_DIR).sort() : [];
    assert.deepEqual(present, shipped);
  });

  it('ships the process catalog of tools, the one that has a processes.yaml', () => {
    assert.ok(fs.existsSync(path.join(SIDECAR_DIR, 'tools', 'processes.yaml')));
  });

  it('carries the guided-action catalog as a root file, never inside a manual folder', () => {
    assert.ok(SIDECAR_ROOT_FILES.includes('actions.yaml'));
    assert.ok(fs.existsSync(path.join(SIDECAR_DIR, 'tools', 'actions.yaml')));
    assert.ok(!fs.existsSync(path.join(REPO_ROOT, 'blueprint', 'tools', 'manual', 'actions.yaml')));
  });

  for (const boundedContext of shipped) {
    it(`${boundedContext} is byte-identical to its source`, () => {
      const expected = expectedSidecar(boundedContext);
      const sidecarDir = path.join(SIDECAR_DIR, boundedContext);

      assert.deepEqual(listFiles(sidecarDir), [...expected.keys()].sort());
      for (const [file, source] of expected) {
        assert.ok(
          fs.readFileSync(path.join(sidecarDir, file)).equals(fs.readFileSync(source)),
          `${boundedContext}/${file} differs from its source`,
        );
      }
    });
  }
});

describe('the manual sidecar of a framework solution', () => {
  it('is published byte-identical into the solution tree, never into the CLI mirror', async () => {
    const solution = await publishSolutionTree('business-partner-portal');
    const expected = expectedSidecar('business-partner-portal');
    const sidecarDir = path.join(solution, 'backend', 'manual', 'business-partner-portal');

    assert.ok(expected.size > 0, 'business-partner-portal must have manual sources');
    assert.deepEqual(listFiles(sidecarDir), [...expected.keys()].sort());
    for (const [file, source] of expected) {
      assert.ok(
        fs.readFileSync(path.join(sidecarDir, file)).equals(fs.readFileSync(source)),
        `business-partner-portal/${file} differs from its source`,
      );
    }
    assert.ok(!fs.existsSync(path.join(SIDECAR_DIR, 'business-partner-portal')));
  });
});
