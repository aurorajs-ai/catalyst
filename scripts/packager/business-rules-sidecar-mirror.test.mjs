/**
 * Coverage of the committed business-rules sidecar mirror: `packages/cli/src/templates/backend/business-rules/`
 * holds exactly the bounded contexts a catalog package installs AND that have rule files, each folder
 * identical to `cliter/<bc>/business-rules/` once its `### Implementa` sections are removed. Inspects the real mirror, like
 * `monorepo-mirror-artifacts.test.mjs`: a source rule that changes without a packager run fails here
 * before `cli-template-drift-check.yml` says the same in CI.
 *
 * The expected folders are enumerated on purpose. They pin the CONTRACT (which bounded contexts ship),
 * while the comparison pins the COPY; `hub` and `northwind` have rules but no package, so they must
 * stay out.
 *
 * Runner: `node --test scripts/packager/business-rules-sidecar-mirror.test.mjs` (or `pnpm test:packager`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { stripImplementaSections } from './lib/business-rules-sidecar.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const SIDECAR_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'business-rules');
const SHIPPED_BOUNDED_CONTEXTS = [
  'automation',
  'business-partner-portal',
  'common',
  'dashboard',
  'iam',
  'o-auth',
  'production-planning',
  'queue-manager',
  'reporting',
  'sap-integration',
  'tools',
];

const ruleFilesOf = (dir) => fs.readdirSync(dir).filter((name) => name.endsWith('.md')).sort();

describe('the committed business-rules sidecar', () => {
  it('has a folder for exactly the bounded contexts a package installs that hold rules', () => {
    assert.deepEqual(fs.readdirSync(SIDECAR_DIR).sort(), SHIPPED_BOUNDED_CONTEXTS);
  });

  for (const boundedContext of SHIPPED_BOUNDED_CONTEXTS) {
    it(`${boundedContext} carries the same file names as its source, without Implementa sections`, () => {
      const sourceDir = path.join(REPO_ROOT, 'cliter', boundedContext, 'business-rules');
      const sidecarDir = path.join(SIDECAR_DIR, boundedContext);
      const sourceNames = ruleFilesOf(sourceDir);

      assert.ok(sourceNames.length > 0, `${sourceDir} must hold rule files`);
      assert.deepEqual(ruleFilesOf(sidecarDir), sourceNames);
      for (const name of sourceNames) {
        assert.ok(
          fs.readFileSync(path.join(sidecarDir, name), 'utf8') ===
            stripImplementaSections(fs.readFileSync(path.join(sourceDir, name), 'utf8')),
          `${boundedContext}/${name} differs from its source without Implementa sections`,
        );
      }
    });
  }
});
