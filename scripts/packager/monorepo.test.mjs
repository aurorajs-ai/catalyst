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
import { parse as parseYaml } from 'yaml';
import {
  editMcpConfig,
  editPackageJson,
  editPnpmWorkspace,
  removeMobileHarness,
} from './monorepo.mjs';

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
  // monorepo-script-paths.test.mjs, which is what actually caught these. The `hr:*` scripts and
  // `test:catalog` are NOT monorepo-only any more: their subtrees ship, and
  // monorepo-mirror-artifacts.test.mjs asserts they survive.
  'test:dev-ports',
  'release',
  'test:bump-version',
  'test:contracts',
  'test:packager',
  'test:theme',
  'theme:adapt',
  'theme:mobile',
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
  });

  it('emits dev and dev:wt exactly as the root declares them, so a worktree gets its own ports', async () => {
    // `dev` links the worktree's gitignored artifacts, compiles the manual (the backend reads the
    // compiled index only at boot) and starts `scripts/dev.ts`, which derives the port pair.
    const { packageJson } = await emitTemplate();
    const rootPackageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));

    assert.equal(packageJson.scripts.dev, rootPackageJson.scripts.dev);
    assert.match(packageJson.scripts.dev, /worktree-link\.sh/);
    assert.match(packageJson.scripts.dev, /manual:compile/);
    assert.match(packageJson.scripts.dev, /tsx scripts\/dev\.ts/);
    assert.equal(packageJson.scripts['dev:wt'], rootPackageJson.scripts['dev:wt']);
    assert.doesNotMatch(
      packageJson.scripts.dev,
      /core:dev/,
      'the core pane is decided inside dev.ts from the presence of the script, never in `dev`',
    );
  });

  it('keeps the harness scripts, whose subtrees now ship', async () => {
    // Asserted here as well as on the committed mirror, because this drives the editors in
    // isolation: the delete-list cannot re-drop them silently without regenerating the mirror.
    const { packageJson } = await emitTemplate();

    for (const scriptName of ['hr:generate', 'hr:validate', 'hr:check', 'hr:lint-barrels']) {
      assert.ok(packageJson.scripts[scriptName], `"${scriptName}" must survive for a scaffolded app`);
    }
    assert.ok(packageJson.scripts['test:catalog'], 'the catalog-runtime suite must survive');
  });

  it('declares fast-glob, which the copied scripts/ tree imports', async () => {
    const { packageJson } = await emitTemplate();

    assert.ok(packageJson.devDependencies['fast-glob']);
    assert.equal(packageJson.devDependencies['fs-extra'], undefined);
    assert.ok(packageJson.devDependencies['ts-morph']);
  });
});

// ── The emitted pnpm-workspace.yaml ───────────────────────────────────────────

describe('the pnpm-workspace.yaml the packager emits into the CLI template', () => {
  it('declares no packages/ workspace entry, glob or explicit path', async () => {
    // Asserts on the INTENT (no workspace entry may point under `packages/`), not on the literal
    // string `packages/*`: the root once listed that glob, then switched to explicit paths
    // (`packages/core-back`, `packages/core-front`) for D8 (`packages/cli` is deliberately kept
    // OUT of workspace membership — see `openspec/changes/consolidate-cli-into-monorepo/design.md`
    // D8), and a string-literal assertion missed those — they leaked into the scaffolded template
    // because it does not have a `packages/` directory at all. Quote-agnostic on purpose: matches
    // an entry regardless of double quotes, single quotes, or no quotes at all.
    const { workspaceYaml } = await emitTemplate();

    const entries = [...workspaceYaml.matchAll(/^[ \t]*-[ \t]*(.+?)[ \t]*$/gm)].map((match) =>
      match[1].replace(/^["']|["']$/g, ''),
    );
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

  it('carries no reference to the D8 packages/cli exclusion rationale comment', async () => {
    // A scaffolded app has no packages/cli directory and no
    // openspec/changes/consolidate-cli-into-monorepo to point at.
    const { workspaceYaml } = await emitTemplate();

    assert.doesNotMatch(workspaceYaml, /packages\/cli/);
    assert.doesNotMatch(workspaceYaml, /consolidate-cli-into-monorepo/);
  });

  it('keeps the workspace entries a scaffolded app does need', async () => {
    const { workspaceYaml } = await emitTemplate();

    assert.match(workspaceYaml, /- "backend"/);
    assert.match(workspaceYaml, /- "frontend"/);
    assert.match(workspaceYaml, /^overrides:/m);
    assert.match(workspaceYaml, /rxjs: "7\.8\.2"/);
  });

  it('strips a packages/ entry regardless of its quoting style', async () => {
    // Fabricated fixture, not the real root file: the real pnpm-workspace.yaml only ever used
    // double quotes, which is exactly why a double-quote-only regex went undetected for as long as
    // it did — proven live: adding `- packages/cli-plugin` (bare) and `- 'packages/other'` (single
    // quotes) to the real root file leaked both into the emitted template while every existing test
    // stayed green. This fixture pins all three quoting styles in one file so the fix can be tested
    // without depending on the real root ever using them.
    const publishDir = fs.mkdtempSync(path.join(os.tmpdir(), 'packager-workspace-quoting-test-'));
    const fixture = [
      'packages:',
      '  - "backend"',
      '  - packages/cli-plugin',
      "  - 'packages/other'",
      '  - "packages/core-back"',
      'overrides:',
      '  rxjs: "7.8.2"',
      '',
    ].join('\n');
    fs.writeFileSync(path.join(publishDir, 'pnpm-workspace.yaml'), fixture, 'utf8');

    await editPnpmWorkspace(publishDir);

    const edited = fs.readFileSync(path.join(publishDir, 'pnpm-workspace.yaml'), 'utf8');
    assert.doesNotMatch(edited, /packages\/cli-plugin/, 'bare (unquoted) entry must be stripped');
    assert.doesNotMatch(edited, /packages\/other/, 'single-quoted entry must be stripped');
    assert.doesNotMatch(edited, /packages\/core-back/, 'double-quoted entry must be stripped');
    assert.match(edited, /- "backend"/, 'a non-packages/ entry must survive untouched');
  });
});

// ── The mobile workspace stays in this repository ─────────────────────────────

/** A scratch publish dir seeded with `files` (relative path -> content). */
const publishDirWith = (files) => {
  const publishDir = fs.mkdtempSync(path.join(os.tmpdir(), 'packager-mobile-test-'));
  for (const [relative, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(publishDir, relative)), { recursive: true });
    fs.writeFileSync(path.join(publishDir, relative), content, 'utf8');
  }
  return publishDir;
};

describe('the mobile workspace the packager keeps out of a scaffolded app', () => {
  it('emits a pnpm-workspace.yaml with no mobile entry', async () => {
    // Fixture, not the real root: a scaffold without `mobile/` makes `pnpm install` match nothing.
    const publishDir = publishDirWith({
      'pnpm-workspace.yaml': 'packages:\n  - "backend"\n  - "mobile"\n  - "frontend"\noverrides:\n  rxjs: "7.8.2"\n',
    });

    await editPnpmWorkspace(publishDir);

    const edited = fs.readFileSync(path.join(publishDir, 'pnpm-workspace.yaml'), 'utf8');
    assert.doesNotMatch(edited, /mobile/);
    assert.match(edited, /- "backend"/);
    assert.match(edited, /- "frontend"/);
  });

  it('emits the real pnpm-workspace.yaml with no mobile entry', async () => {
    const { workspaceYaml } = await emitTemplate();

    assert.doesNotMatch(workspaceYaml, /^[ \t]*-[ \t]*["']?mobile["']?[ \t]*$/m);
  });

  it('emits the real pnpm-workspace.yaml with no mention of mobile, Capacitor or its overrides', async () => {
    // The Capacitor overrides exist only because `mobile/` depends on the secure-storage plugin: a
    // scaffolded app has no mobile workspace, and a leftover would pin a package it never installs.
    const { workspaceYaml } = await emitTemplate();

    assert.doesNotMatch(workspaceYaml, /mobile|capacitor|aparajita/i);

    const parsed = parseYaml(workspaceYaml);
    assert.equal(parsed.overrides.rxjs, '7.8.2');
    assert.equal(parsed.overrides['@types/mjml'], '4.7.4');
    assert.deepEqual(Object.keys(parsed.overrides), ['rxjs', '@types/mjml']);
    assert.ok(parsed.packages.includes('backend'));
    assert.ok(parsed.allowBuilds);
  });

  it('drops every root script prefixed mobile: and keeps the rest', async () => {
    const publishDir = publishDirWith({
      'package.json': JSON.stringify({
        scripts: { 'mobile:dev': 'x', 'mobile:build': 'x', 'mobile:test': 'x', 'back:dev': 'x' },
        devDependencies: { 'fs-extra': '1.0.0' },
      }),
    });

    await editPackageJson(publishDir);

    const { scripts } = JSON.parse(fs.readFileSync(path.join(publishDir, 'package.json'), 'utf8'));
    assert.deepEqual(Object.keys(scripts), ['back:dev']);
  });

  it('drops the mobile-mcp server from .mcp.json and keeps the others', async () => {
    const publishDir = publishDirWith({
      '.mcp.json': JSON.stringify({
        mcpServers: { 'spartan-ui': { command: 'npx' }, 'mobile-mcp': { command: 'npx' } },
      }),
    });

    await editMcpConfig(publishDir);

    const { mcpServers } = JSON.parse(fs.readFileSync(path.join(publishDir, '.mcp.json'), 'utf8'));
    assert.deepEqual(Object.keys(mcpServers), ['spartan-ui']);
  });

  it('removes the catalyst-mobile skill and every mention of it and of mobile/ in the harness files', async () => {
    const publishDir = publishDirWith({
      '.claude/skills/catalyst-mobile/SKILL.md': '# mobile\n',
      '.claude/skills/catalyst-mobile/references/a.md': 'a\n',
      '.claude/skills/catalyst-cli/SKILL.md': '# cli\n',
      '.claude/skills/REGISTRY.md': '| `catalyst-cli` | cli |\n| `catalyst-mobile` | mobile |\n| `catalyst-langs` | langs |\n',
      'CLAUDE.md':
        'working in `frontend/` → read `frontend/CLAUDE.md`; working in `mobile/` → read `mobile/CLAUDE.md`; a task that spans several\n' +
        '| Frontend | Angular |\n| Mobile   | Ionic |\n| Shared | TypeScript |\n\n[Project Skills Index]|root:.claude|skills/catalyst-cli:{SKILL.md}|skills/catalyst-mobile:{SKILL.md,a.md}|skills/typescript:{SKILL.md}|commands:{task.md}\n',
    });

    await removeMobileHarness(publishDir);

    assert.ok(!fs.existsSync(path.join(publishDir, '.claude/skills/catalyst-mobile')));
    assert.ok(fs.existsSync(path.join(publishDir, '.claude/skills/catalyst-cli/SKILL.md')));
    const registry = fs.readFileSync(path.join(publishDir, '.claude/skills/REGISTRY.md'), 'utf8');
    assert.doesNotMatch(registry, /catalyst-mobile/);
    assert.match(registry, /catalyst-cli/);
    assert.match(registry, /catalyst-langs/);
    const claudeMd = fs.readFileSync(path.join(publishDir, 'CLAUDE.md'), 'utf8');
    assert.doesNotMatch(claudeMd, /mobile/i);
    assert.match(claudeMd, /read `frontend\/CLAUDE\.md`; a task that spans several\n\| Frontend \| Angular \|\n\| Shared \|/);
    assert.match(claudeMd, /\|skills\/catalyst-cli:\{SKILL\.md\}\|skills\/typescript:\{SKILL\.md\}\|commands:/);
  });

  it('tolerates a repository without the skill', async () => {
    const publishDir = publishDirWith({
      '.claude/skills/REGISTRY.md': '| `catalyst-cli` | cli |\n',
      'CLAUDE.md': '|skills/catalyst-cli:{SKILL.md}|commands:{task.md}\n',
    });

    await removeMobileHarness(publishDir);

    assert.match(fs.readFileSync(path.join(publishDir, 'CLAUDE.md'), 'utf8'), /catalyst-cli/);
  });
});
