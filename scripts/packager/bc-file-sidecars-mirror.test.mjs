/**
 * Coverage of the committed `CONTEXT.md` and `processes.yaml` sidecar mirrors:
 * `packages/cli/src/templates/backend/{context,processes}/` hold exactly the bounded contexts a
 * catalog package installs AND that have the file in `cliter/<bc>/`, each byte-identical to it.
 * Inspects the real mirror, like `manual-sidecar-mirror.test.mjs`: a source file that changes
 * without a packager run fails here before `cli-template-drift-check.yml` says the same in CI.
 *
 * Runner: `node --test scripts/packager/bc-file-sidecars-mirror.test.mjs` (or `pnpm test:packager`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BC_FILE_SIDECARS } from './lib/index.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATES_BACKEND = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend');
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

for (const { file, folder } of BC_FILE_SIDECARS) {
  const sidecarDir = path.join(TEMPLATES_BACKEND, folder);
  const shipped = PACKAGED_BOUNDED_CONTEXTS.filter((boundedContext) =>
    fs.existsSync(path.join(REPO_ROOT, 'cliter', boundedContext, file)),
  );

  describe(`the committed ${file} sidecar`, () => {
    it(`has a folder for exactly the packaged bounded contexts that hold a ${file}`, () => {
      const present = fs.existsSync(sidecarDir) ? fs.readdirSync(sidecarDir).sort() : [];
      assert.deepEqual(present, shipped);
    });

    for (const boundedContext of shipped) {
      it(`${boundedContext} is byte-identical to its source`, () => {
        const mirrored = path.join(sidecarDir, boundedContext);
        assert.deepEqual(fs.readdirSync(mirrored), [file]);
        assert.ok(
          fs
            .readFileSync(path.join(mirrored, file))
            .equals(fs.readFileSync(path.join(REPO_ROOT, 'cliter', boundedContext, file))),
          `${boundedContext}/${file} differs from its source`,
        );
      });
    }
  });
}

describe('the CONTEXT.md sidecar', () => {
  it('ships at least one bounded context, so the mirror test above cannot pass on an empty set', () => {
    const present = fs.existsSync(path.join(TEMPLATES_BACKEND, 'context'))
      ? fs.readdirSync(path.join(TEMPLATES_BACKEND, 'context'))
      : [];
    assert.ok(present.length > 0);
  });
});
