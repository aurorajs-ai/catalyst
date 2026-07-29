/**
 * Spec for the monorepo root template the packager publishes into
 * `packages/cli/src/templates/monorepo`.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`)
 *
 * It drives the packager's own `editPackageJson` / `editPnpmWorkspace` over a copy of the REAL
 * root files, then reads the result back. Both halves matter: fabricated fixtures would only prove
 * the transforms work on input someone invented, and the failure this guards against is someone
 * adding monorepo-only wiring to a root file and the packager shipping it into every scaffolded
 * app — where `pnpm --filter` over a package that does not exist prints "No projects matched the
 * filters" and exits 0, so `pnpm core:test` reports success having run nothing.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { editPackageJson, editPnpmWorkspace } from './monorepo.mjs';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');

// Los editores del packager escriben su progreso por consola. Bajo `node --test` con varios
// ficheros en paralelo esa salida se cuela en el canal IPC del runner y lo rompe con
// "Unable to deserialize cloned data" — el fichero pasa en aislamiento y falla en la suite.
// Silenciarlos aquí mantiene el test hermético sin tocar el comportamiento de producción.
console.log = () => {};

/** Root scripts that only make sense in this repository — see the deletes in `editPackageJson`. */
const MONOREPO_ONLY_SCRIPTS = [
  'core:dev',
  'core:test',
  'core:build',
  'cli:build',
  'cli:test',
  'test:boundary',
  'test:peer-singleton',
  'release:core-back',
  'release:core-front',
  'release:cli',
  'test:release-helpers',
  // Point at scripts/ subtrees copyMonorepo() does not copy — see
  // monorepo-script-paths.test.mjs, which is what actually caught these.
  'dev:wt',
  'hr:check',
  'hr:generate',
  'hr:lint-barrels',
  'hr:validate',
  'release',
  'test:bump-version',
  'test:catalog',
  'test:packager',
  'test:theme',
  'theme:adapt',
];

/** Copies the real root files into a temp publish dir and runs the packager's edits over them. */
const emitTemplate = async () => {
  const publishDir = fs.mkdtempSync(path.join(os.tmpdir(), 'packager-monorepo-test-'));

  fs.copyFileSync(path.join(repoRoot, 'package.json'), path.join(publishDir, 'package.json'));
  fs.copyFileSync(
    path.join(repoRoot, 'pnpm-workspace.yaml'),
    path.join(publishDir, 'pnpm-workspace.yaml'),
  );

  await editPackageJson(publishDir);
  await editPnpmWorkspace(publishDir);

  return {
    packageJson: JSON.parse(fs.readFileSync(path.join(publishDir, 'package.json'), 'utf8')),
    workspaceYaml: fs.readFileSync(path.join(publishDir, 'pnpm-workspace.yaml'), 'utf8'),
  };
};

// ── The emitted package.json ──────────────────────────────────────────────────

describe('the package.json the packager emits into the CLI template', () => {
  it('carries no reference to the framework workspace package', async () => {
    const { packageJson } = await emitTemplate();

    assert.doesNotMatch(
      JSON.stringify(packageJson, null, 2),
      /@aurorajs\.dev\/core-back/,
      'a scaffolded app has no core-back workspace package; `pnpm --filter` over it exits 0 ' +
        'having run nothing, so the failure would be silent',
    );
  });

  it('drops both release entry points and the shared release-helpers test', async () => {
    // Unlike core-back, the root package.json never contains the literal string
    // "@aurorajs.dev/core-front" (only "core-back" is named there, via core:dev/core:test/
    // core:build) — a `doesNotMatch(..., /@aurorajs\.dev\/core-front/)` assertion would pass
    // whether or not `editPackageJson` does anything for core-front. Assert instead on the script
    // names that DO reference either package and DO need stripping.
    const { packageJson } = await emitTemplate();

    assert.equal(packageJson.scripts['release:core-back'], undefined);
    assert.equal(packageJson.scripts['release:core-front'], undefined);
    assert.equal(packageJson.scripts['test:release-helpers'], undefined);
  });

  it('drops every monorepo-only script', async () => {
    const { packageJson } = await emitTemplate();

    for (const scriptName of MONOREPO_ONLY_SCRIPTS) {
      assert.equal(
        packageJson.scripts[scriptName],
        undefined,
        `"${scriptName}" targets this repository only and must not reach a scaffolded app`,
      );
    }
  });

  it('leaves no surviving script invoking a dropped one', async () => {
    const { packageJson } = await emitTemplate();

    for (const [name, command] of Object.entries(packageJson.scripts)) {
      for (const dropped of MONOREPO_ONLY_SCRIPTS) {
        assert.ok(
          !command.includes(`pnpm ${dropped}`) && !command.includes(`pnpm run ${dropped}`),
          `"${name}" still invokes the removed script "${dropped}": ${command}`,
        );
      }
    }
  });

  it('keeps the scripts a scaffolded app does need', async () => {
    const { packageJson } = await emitTemplate();

    assert.ok(packageJson.scripts['back:dev'], 'the backend dev script must survive');
    assert.ok(packageJson.scripts['front:dev'], 'the frontend dev script must survive');
    assert.match(packageJson.scripts.dev, /back:dev/);
    assert.match(packageJson.scripts.dev, /front:dev/);
  });
});

// ── The emitted pnpm-workspace.yaml ───────────────────────────────────────────

describe('the pnpm-workspace.yaml the packager emits into the CLI template', () => {
  it('declares no packages/ workspace entry, glob or explicit path', async () => {
    // Asserts on the INTENT (no workspace entry may point under `packages/`), not on the literal
    // string `packages/*`: the root once listed that glob, then switched to explicit paths
    // (`packages/core-back`, `packages/core-front`) for an unrelated reason, and a string-literal
    // assertion missed those — they leaked into the scaffolded template because it does not have a
    // `packages/` directory at all.
    const { workspaceYaml } = await emitTemplate();

    const entries = [...workspaceYaml.matchAll(/^[ \t]*-[ \t]*"([^"]+)"/gm)].map((match) => match[1]);
    assert.ok(entries.length > 0, 'expected at least one workspace entry to inspect');

    for (const entry of entries) {
      assert.ok(
        !entry.startsWith('packages/'),
        `a scaffolded app has no packages/ directory; "${entry}" would match nothing`,
      );
    }
  });

  it('carries no reference to a guard script the packager does not copy', async () => {
    const { workspaceYaml } = await emitTemplate();

    assert.doesNotMatch(workspaceYaml, /check-peer-singleton/);
  });

  it('keeps the workspace entries a scaffolded app does need', async () => {
    const { workspaceYaml } = await emitTemplate();

    assert.match(workspaceYaml, /- "backend"/);
    assert.match(workspaceYaml, /- "frontend"/);
    assert.match(workspaceYaml, /^overrides:/m);
    assert.match(workspaceYaml, /rxjs: "7\.8\.2"/);
  });
});
