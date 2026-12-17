/**
 * Coverage of the committed module-definitions sidecar mirror:
 * `packages/cli/src/templates/backend/module-definitions/` holds exactly the bounded contexts a catalog
 * package installs AND that have at least one top-level `blueprint/<bc>/*.module.yaml`, each folder
 * byte-identical to those sources. Inspects the real mirror, like `manual-sidecar-mirror.test.mjs`: a
 * source YAML that changes without a packager run fails here before `cli-template-drift-check.yml`
 * says the same in CI.
 *
 * The candidate bounded contexts are enumerated on purpose: they pin the CONTRACT (which ones ship),
 * while the comparison pins the COPY.
 *
 * Runner: `node --test scripts/packager/module-definitions-sidecar-mirror.test.mjs` (or `pnpm test:packager`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { publishSolutionTree } from './lib/publish-solution-tree.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const SIDECAR_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'module-definitions');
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

/** Top-level module definitions of a bounded context, sorted. */
const sourcesOf = (boundedContext) => {
  const dir = path.join(REPO_ROOT, 'blueprint', boundedContext);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.module.yaml'))
    .map((entry) => entry.name)
    .sort();
};

const shipped = PACKAGED_BOUNDED_CONTEXTS.filter((boundedContext) => sourcesOf(boundedContext).length > 0);

describe('the committed module-definitions sidecar', () => {
  it('has a folder for exactly the packaged bounded contexts that hold a module definition', () => {
    const present = fs.existsSync(SIDECAR_DIR) ? fs.readdirSync(SIDECAR_DIR).sort() : [];
    assert.deepEqual(present, shipped);
    assert.ok(!present.includes('storage-account'));
    assert.ok(!present.includes('authorization-code'));
  });

  for (const boundedContext of shipped) {
    it(`${boundedContext} is byte-identical to its sources`, () => {
      const sidecarDir = path.join(SIDECAR_DIR, boundedContext);
      const sources = sourcesOf(boundedContext);

      assert.deepEqual(fs.readdirSync(sidecarDir).sort(), sources);
      for (const file of sources) {
        assert.ok(
          fs
            .readFileSync(path.join(sidecarDir, file))
            .equals(fs.readFileSync(path.join(REPO_ROOT, 'blueprint', boundedContext, file))),
          `${boundedContext}/${file} differs from its source`,
        );
      }
    });
  }
});

describe('the module-definitions sidecar of a framework solution', () => {
  it('is published byte-identical into the solution tree, never into the CLI mirror', async () => {
    const solution = await publishSolutionTree('business-partner-portal');
    const sources = sourcesOf('business-partner-portal');
    const sidecarDir = path.join(solution, 'backend', 'module-definitions', 'business-partner-portal');

    assert.ok(sources.length > 0, 'business-partner-portal declares module definitions');
    assert.deepEqual(fs.readdirSync(sidecarDir).sort(), sources);
    for (const file of sources) {
      assert.ok(
        fs
          .readFileSync(path.join(sidecarDir, file))
          .equals(fs.readFileSync(path.join(REPO_ROOT, 'blueprint', 'business-partner-portal', file))),
        `business-partner-portal/${file} differs from its source`,
      );
    }
    assert.ok(!fs.existsSync(path.join(SIDECAR_DIR, 'business-partner-portal')));
  });
});
