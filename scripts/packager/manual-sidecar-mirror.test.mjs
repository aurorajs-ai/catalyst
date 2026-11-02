/**
 * Coverage of the committed manual sidecar mirror: `packages/cli/src/templates/backend/manual/` holds exactly
 * the bounded contexts a catalog package installs AND that have a `cliter/<bc>/manual/` directory,
 * each folder identical to that directory. Inspects the real mirror, like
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

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const SIDECAR_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'manual');
const PACKAGED_BOUNDED_CONTEXTS = [
  'authorization-code',
  'automation',
  'business-partner-portal',
  'common',
  'fiscal',
  'hub',
  'iam',
  'o-auth',
  'production-planning',
  'queue-manager',
  'reporting',
  'sap-integration',
  'storage-account',
  'tools',
];

const manualDirOf = (boundedContext) => path.join(REPO_ROOT, 'cliter', boundedContext, 'manual');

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

const shipped = PACKAGED_BOUNDED_CONTEXTS.filter((boundedContext) => fs.existsSync(manualDirOf(boundedContext)));

describe('the committed manual sidecar', () => {
  it('has a folder for exactly the packaged bounded contexts that hold a manual', () => {
    const present = fs.existsSync(SIDECAR_DIR) ? fs.readdirSync(SIDECAR_DIR).sort() : [];
    assert.deepEqual(present, shipped);
  });

  for (const boundedContext of shipped) {
    it(`${boundedContext} is byte-identical to its source`, () => {
      const sourceDir = manualDirOf(boundedContext);
      const sidecarDir = path.join(SIDECAR_DIR, boundedContext);

      assert.deepEqual(listFiles(sidecarDir), listFiles(sourceDir));
      for (const file of listFiles(sourceDir)) {
        assert.ok(
          fs.readFileSync(path.join(sidecarDir, file)).equals(fs.readFileSync(path.join(sourceDir, file))),
          `${boundedContext}/${file} differs from its source`,
        );
      }
    });
  }
});
