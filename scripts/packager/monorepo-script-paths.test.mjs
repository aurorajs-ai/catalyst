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

/** Strips line and block comments, so a specifier quoted inside a comment is never mistaken for one. */
function stripComments(content) {
  return content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

/**
 * Pulls every RELATIVE module specifier out of an emitted code asset.
 *
 * This is the third surface of the same invariant, and the one that shipped broken imports: the two
 * scanners above look at shell commands and at `pnpm <script>` names, so neither could see that
 * `.claude/hooks/architecture-checkpoint.ts` imports `../../scripts/_catalog-runtime/index.ts`. An
 * asset whose import does not resolve does not degrade — it dies at load time, before any of its own
 * failsafes (the missing-index notice included) get a chance to run.
 *
 * Three properties are load-bearing, each of them a hole an earlier version of this scanner had:
 *
 *  - It keeps EVERY relative specifier, not only those whose text contains `scripts/`. The BR CLIs
 *    import `'../_catalog-runtime'` — relative, uncopied at the time, and with no literal `scripts/`
 *    anywhere in it. A substring filter declared that safe for as long as it existed.
 *  - It covers `from '…'`, side-effect `import '…'`, dynamic and type-position `import('…')` and
 *    `require('…')`. `scripts/business-rules/types.ts` really does use the type-position form.
 *  - It strips comments FIRST. Matching from the `import` keyword to the next `from` is lazy, so a
 *    line comment containing `from '…'` inside a multi-line import used to capture the comment's
 *    specifier and lose the statement's real one.
 */
function extractRelativeSpecifiers(content) {
  const matches = [
    ...stripComments(content).matchAll(
      /(?:\bfrom\s*|\bimport\s*|\brequire\s*)\(?\s*['"](\.[^'"]+)['"]/g,
    ),
  ];

  return [...new Set(matches.map((match) => match[1]))];
}

/**
 * Resolves a relative specifier against the importing file, returning the existing FILE or `null`.
 *
 * The candidate list mirrors what `tsx` accepts, and every entry is there because the emitted tree
 * uses that style somewhere:
 *
 *  - verbatim — `'./types.ts'`
 *  - `.js` → `.ts`: `.claude/hooks/lint-barrels.ts` imports `'…/lint-barrels.js'` while the file on
 *    disk is `lint-barrels.ts` (the ESM-style extension `tsx` rewrites for us)
 *  - extensionless + `.ts`/`.js`: the in-tree convention of the copied CLIs
 *    (`'../_catalog-runtime/parse'`)
 *  - directory + `/index.*`: `'../_catalog-runtime'` is a folder with an `index.ts`
 *
 * A guard that cries wolf gets deleted, so a false positive here is as damaging as a false negative.
 * The resolution must land on a FILE: a bare directory with no index would otherwise satisfy
 * `existsSync` while resolving to nothing at runtime.
 */
function resolveRelativeSpecifier(importingFile, specifier) {
  const candidates = [specifier];
  if (specifier.endsWith('.js')) candidates.push(specifier.replace(/\.js$/, '.ts'));
  if (specifier.endsWith('.mjs')) candidates.push(specifier.replace(/\.mjs$/, '.mts'));
  if (!path.extname(specifier)) {
    candidates.push(`${specifier}.ts`, `${specifier}.js`, `${specifier}.mjs`);
  }
  candidates.push(`${specifier}/index.ts`, `${specifier}/index.js`, `${specifier}/index.mjs`);

  for (const candidate of candidates) {
    const resolved = path.resolve(path.dirname(importingFile), candidate);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) return resolved;
  }

  return null;
}

// Every emitted CODE asset, not just the hooks: the defect class is "an emitted file imports
// something the allow-list did not copy", and it hit `scripts/business-rules/**` (importing
// `'../_catalog-runtime'`) exactly as it hit `.claude/hooks/**`. `dot: true` is mandatory — without
// it fast-glob skips `.claude/` entirely and this suite would pass by scanning nothing at all.
//
// Test files are excluded on purpose, and the reason is not convenience: their fixtures embed
// synthetic source as string literals (`lint-barrels.test.ts` asserts on `import { A } from './a'`),
// which no textual scanner can tell from a real import. They lose nothing by the exclusion — the
// emitted `test:hooks`/`test:catalog` scripts RUN them, and a module that fails to load fails the
// suite outright, which is strictly stronger than resolving its specifiers statically.
const CODE_ASSET_GLOBS = [
  '.claude/**/*.{ts,mts,cts,js,mjs,cjs}',
  'scripts/**/*.{ts,mts,cts,js,mjs,cjs}',
  '!**/*.test.*',
];

/** Assets that MUST yield at least one relative specifier — one hook, one copied CLI. */
const SPECIFIER_ANCHORS = [
  path.join('.claude', 'hooks', 'architecture-checkpoint.ts'),
  path.join('scripts', 'business-rules', 'parse-catalog.ts'),
];

describe('every relative module import in an emitted code asset resolves inside the template', () => {
  const assets = fg.sync(CODE_ASSET_GLOBS, { cwd: TEMPLATE_DIR, dot: true, onlyFiles: true });
  const specifiersByAsset = new Map(
    assets.map((relativePath) => [
      relativePath,
      extractRelativeSpecifiers(fs.readFileSync(path.join(TEMPLATE_DIR, relativePath), 'utf8')),
    ]),
  );

  it('finds code assets to scan', () => {
    assert.ok(assets.length > 0, 'the emitted template must contain code assets');
  });

  // Without this, the cases below are vacuous: they are registered FROM the extraction, so an
  // extractor that silently stops matching removes the cases instead of failing them — the suite
  // then reports "all green" having verified nothing. Measured: neutering the extractor dropped the
  // file from 27 assertions to 0 while staying green.
  it('extracts specifiers rather than silently finding none', () => {
    const total = [...specifiersByAsset.values()].reduce((sum, list) => sum + list.length, 0);

    assert.ok(total > 0, 'the extractor found no relative specifier anywhere — it has stopped working');

    for (const anchor of SPECIFIER_ANCHORS) {
      assert.ok(
        (specifiersByAsset.get(anchor) ?? []).length > 0,
        `${anchor} imports relative modules, so the extractor must find some in it. If this file ` +
          'legitimately stopped importing them, pick another anchor — do not delete the assertion.',
      );
    }
  });

  for (const [relativePath, specifiers] of specifiersByAsset) {
    for (const specifier of specifiers) {
      it(`${relativePath} -> ${specifier} resolves inside the template`, () => {
        const resolved = resolveRelativeSpecifier(path.join(TEMPLATE_DIR, relativePath), specifier);

        assert.ok(
          resolved !== null,
          `${relativePath} imports "${specifier}", which the template does not contain — ` +
            'copyMonorepo() must copy that subtree, or the asset must not be emitted. An asset ' +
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

describe('the specifier extractor', () => {
  it('covers every import form the emitted tree uses', () => {
    const source = [
      "import { a } from './from-clause';",
      "import './side-effect';",
      "const m = await import('./dynamic');",
      "type T = import('./type-position').Thing;",
      "const r = require('./required');",
      'export * from "./re-export";',
      "import pkg from 'fast-glob';",
    ].join('\n');

    assert.deepEqual(extractRelativeSpecifiers(source), [
      './from-clause',
      './side-effect',
      './dynamic',
      './type-position',
      './required',
      './re-export',
    ]);
  });

  it('keeps the real specifier of a multi-line import whose comment also contains one', () => {
    const source = "import {\n  a, // see './decoy'\n} from './real';\n";

    assert.deepEqual(extractRelativeSpecifiers(source), ['./real']);
  });

  it('ignores specifiers that only appear inside comments', () => {
    assert.deepEqual(extractRelativeSpecifiers("// import './commented'\n"), []);
    assert.deepEqual(extractRelativeSpecifiers("/* import './blocked' */\n"), []);
  });
});

describe('the specifier resolver', () => {
  const importingFile = path.join(TEMPLATE_DIR, '.claude', 'hooks', 'lint-barrels.ts');
  const inCopiedCli = path.join(TEMPLATE_DIR, 'scripts', 'business-rules', 'parse-catalog.ts');

  it('maps a .js specifier onto the .ts file that backs it', () => {
    const resolved = resolveRelativeSpecifier(
      importingFile,
      '../../scripts/harness-rules/lint-barrels.js',
    );

    assert.ok(resolved !== null, 'the .js -> .ts fallback must resolve the real file');
    assert.equal(path.extname(resolved), '.ts');
  });

  it('resolves an extensionless specifier, the convention of the copied CLIs', () => {
    assert.ok(resolveRelativeSpecifier(inCopiedCli, '../_catalog-runtime/parse') !== null);
  });

  it('resolves a directory specifier through its index file', () => {
    const resolved = resolveRelativeSpecifier(inCopiedCli, '../_catalog-runtime');

    assert.ok(resolved !== null);
    assert.equal(path.basename(resolved), 'index.ts');
  });

  it('returns null for a directory with no index file', () => {
    assert.equal(resolveRelativeSpecifier(inCopiedCli, '../../blueprint/harness-rules'), null);
  });

  it('returns null for a specifier nothing backs', () => {
    assert.equal(
      resolveRelativeSpecifier(importingFile, '../../scripts/harness-rules/does-not-exist.js'),
      null,
    );
  });
});
