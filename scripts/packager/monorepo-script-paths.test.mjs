/**
 * Invariant: every `scripts/…`, `.claude/…` or `packages/…` path referenced by a script command
 * in the EMITTED monorepo template's `package.json` must resolve to something the template
 * actually contains. `copyMonorepo()` only ever copies a fixed allow-list of paths from the
 * repository root (see `monorepo.mjs`), while `editPackageJson()` maintains a separate delete-list
 * of scripts to strip — the two are not derived from each other, so a script added to the root
 * `package.json` after the delete-list was last updated reaches a scaffolded app pointing at a
 * file that was never copied. That is exactly how this repo ended up shipping `dev:wt`,
 * `hr:*`, `release`, `test:bump-version`, `test:catalog`, `test:packager`, `test:theme` and
 * `theme:adapt` in the first real mirror regeneration (`consolidate-cli-into-monorepo`, group 4)
 * — none of those scripts existed when the delete-list was last touched, and the mirror had not
 * been regenerated since 2026-07-14, so nobody saw them arrive. `packages/…` joined the pattern
 * checked here once `cli:build`/`cli:test` (`pnpm --dir packages/cli …`) were added: a scaffolded
 * app has no `packages/` directory at all, same reasoning as the `pnpm-workspace.yaml` fix this
 * change made to `editPnpmWorkspace()`.
 *
 * Unlike an enumerated delete-list, this test does not need updating when a new root script is
 * added: it resolves every `scripts/`/`.claude/`/`packages/` path an EMITTED script references
 * against the template tree itself, so any future script pointing at something uncopied fails on
 * its own.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import fg from 'fast-glob';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'monorepo');

/** Pulls every `scripts/…` / `.claude/…` / `packages/…` path token out of a script command string. */
function extractReferencedPaths(command) {
  const matches = [...command.matchAll(/(?:scripts|\.claude|packages)\/[^\s"']+/g)];
  return matches.map((match) => match[0]);
}

describe('every scripts/ and .claude/ path an emitted script references exists in the template', () => {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(TEMPLATE_DIR, 'package.json'), 'utf8'),
  );

  for (const [scriptName, command] of Object.entries(packageJson.scripts)) {
    const referencedPaths = extractReferencedPaths(command);
    if (referencedPaths.length === 0) continue;

    for (const referencedPath of referencedPaths) {
      it(`"${scriptName}" -> ${referencedPath} resolves inside the template`, async () => {
        const matches = await fg(referencedPath, { cwd: TEMPLATE_DIR, onlyFiles: false });
        assert.ok(
          matches.length > 0,
          `script "${scriptName}" (${command}) references "${referencedPath}", which the ` +
            'template does not contain — copyMonorepo() must copy it, or editPackageJson() ' +
            'must drop the script',
        );
      });
    }
  }
});

// ── pnpm <script> invocations OUTSIDE package.json ──────────────────────────────────────────────

/**
 * Pulls every colon-namespaced identifier (`br:generate`, `hr:lint-barrels`, …) quoted or bare in
 * `content`. This is the shape every `pnpm <script>` name in this repository follows; it is NOT a
 * generic "any pnpm invocation" scanner — `pnpm --silent "$generate_cmd"` (a shell variable) is
 * invisible to a textual scan, which is exactly why `.husky/pre-commit`'s harness-rules leak (point
 * 3) went unnoticed by a test that only ever looked at `package.json`. Scanning the QUOTED LITERAL
 * script names passed as arguments (`'hr:generate'`, `'hr:validate'`, …) catches it instead.
 */
function extractNamespacedScriptTokens(content) {
  const matches = [...content.matchAll(/['"]([a-z][a-z0-9]*(?::[a-z0-9][a-z0-9-]*)+)['"]/g)];
  return [...new Set(matches.map((match) => match[1]))];
}

describe('every pnpm <script> reference in .husky/** and .claude/settings.json exists in the emitted package.json', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(TEMPLATE_DIR, 'package.json'), 'utf8'));

  const filesToScan = [
    path.join(TEMPLATE_DIR, '.husky', 'pre-commit'),
    path.join(TEMPLATE_DIR, '.claude', 'settings.json'),
  ].filter((filePath) => fs.existsSync(filePath));

  for (const filePath of filesToScan) {
    const content = fs.readFileSync(filePath, 'utf8');
    const referencedScripts = extractNamespacedScriptTokens(content);
    const relativePath = path.relative(TEMPLATE_DIR, filePath);

    for (const scriptName of referencedScripts) {
      it(`${relativePath} -> "${scriptName}" exists in the emitted package.json`, () => {
        assert.ok(
          packageJson.scripts[scriptName] !== undefined,
          `${relativePath} references pnpm script "${scriptName}", which the emitted ` +
            'package.json does not declare — the packager must either copy whatever it needs, ' +
            'or strip the reference from the emitted file',
        );
      });
    }
  }
});

// ── module imports INSIDE emitted .claude assets ────────────────────────────────────────────────

/**
 * Pulls every RELATIVE, `scripts/`-bound module specifier out of an emitted TypeScript asset.
 *
 * This is the third surface of the same invariant, and the one that shipped four broken hooks: the
 * two scanners above look at shell commands and at `pnpm <script>` names, so neither could see that
 * `.claude/hooks/architecture-checkpoint.ts` imports `../../scripts/_catalog-runtime/index.ts`. A
 * hook whose import does not resolve does not degrade — it dies at load time, before any of its own
 * failsafes (the missing-index notice included) get a chance to run.
 *
 * The `[^;]*?` span between the keyword and `from` is deliberate: hooks import multi-line
 * (`import {\n  loadCatalogIndex,\n} from '…'`), and a line-anchored pattern would miss exactly
 * those.
 */
function extractScriptsBoundSpecifiers(content) {
  const fromClauses = [...content.matchAll(/\b(?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]/g)];
  const sideEffectImports = [...content.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)];

  return [
    ...new Set(
      [...fromClauses, ...sideEffectImports]
        .map((match) => match[1])
        .filter((specifier) => specifier.startsWith('.') && specifier.includes('scripts/')),
    ),
  ];
}

/**
 * Resolves a relative specifier against the importing file, returning the existing path or `null`.
 *
 * The `.js` → `.ts` fallback is load-bearing, not defensive: `.claude/hooks/lint-barrels.ts` imports
 * `'../../scripts/harness-rules/lint-barrels.js'` while the file on disk is `lint-barrels.ts` — the
 * ESM-style extension `tsx` resolves for us. Without the fallback this guard reports a false
 * positive on a perfectly working import, and a guard that cries wolf gets deleted.
 */
function resolveScriptsSpecifier(importingFile, specifier) {
  const candidates = [specifier];
  if (specifier.endsWith('.js')) candidates.push(specifier.replace(/\.js$/, '.ts'));

  for (const candidate of candidates) {
    const resolved = path.resolve(path.dirname(importingFile), candidate);
    if (fs.existsSync(resolved)) return resolved;
  }

  return null;
}

describe('every scripts/ module import in an emitted .claude asset resolves inside the template', () => {
  // `dot: true` is mandatory: without it fast-glob skips `.claude/` entirely and this suite would
  // pass by scanning nothing at all.
  const assets = fg.sync('.claude/**/*.ts', { cwd: TEMPLATE_DIR, dot: true, onlyFiles: true });

  it('finds .claude TypeScript assets to scan', () => {
    assert.ok(assets.length > 0, 'the emitted template must contain .claude/**/*.ts assets');
  });

  for (const relativePath of assets) {
    const absolutePath = path.join(TEMPLATE_DIR, relativePath);
    const specifiers = extractScriptsBoundSpecifiers(fs.readFileSync(absolutePath, 'utf8'));

    for (const specifier of specifiers) {
      it(`${relativePath} -> ${specifier} resolves inside the template`, () => {
        const resolved = resolveScriptsSpecifier(absolutePath, specifier);

        assert.ok(
          resolved !== null,
          `${relativePath} imports "${specifier}", which the template does not contain — ` +
            'copyMonorepo() must copy that subtree, or the asset must not be emitted. A hook ' +
            'whose import is missing dies at load time in every scaffolded app.',
        );
        assert.ok(
          resolved.startsWith(TEMPLATE_DIR + path.sep),
          `${relativePath} imports "${specifier}", which resolves OUTSIDE the template ` +
            `(${resolved}) — a scaffolded app has no such parent directory`,
        );
      });
    }
  }
});

describe('the specifier resolver', () => {
  it('maps a .js specifier onto the .ts file that backs it', () => {
    const importingFile = path.join(TEMPLATE_DIR, '.claude', 'hooks', 'lint-barrels.ts');
    const resolved = resolveScriptsSpecifier(
      importingFile,
      '../../scripts/harness-rules/lint-barrels.js',
    );

    assert.ok(resolved !== null, 'the .js -> .ts fallback must resolve the real file');
    assert.equal(path.extname(resolved), '.ts');
  });

  it('returns null for a specifier nothing backs', () => {
    const importingFile = path.join(TEMPLATE_DIR, '.claude', 'hooks', 'lint-barrels.ts');

    assert.equal(
      resolveScriptsSpecifier(importingFile, '../../scripts/harness-rules/does-not-exist.js'),
      null,
    );
  });
});
