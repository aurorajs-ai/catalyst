/**
 * Publish monorepo root template to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/monorepo.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from './lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/monorepo';

// ── Reusable functions ──────────────────────────────────────

async function copyMonorepo() {
  const files = await fg(
    [
      '.claude/**',
      '.husky/**',
      '.vscode/**',
      'cliter/business-rules-index.json',
      'docs/**',
      'openspec/config.yaml',
      'scripts/business-rules/**',
      '.envrc',
      '.gitignore',
      '.mcp.json',
      '.npmrc',
      '.prettierrc',
      'CLAUDE.md',
      'commitlint.config.js',
      'nginx.conf',
      'package.json',
      'pnpm-workspace.yaml',
    ],
    {
      dot: true,
      ignore: ['.claude/settings.local.json'],
    },
  );

  for (const file of files) {
    await fse.copy(file, `${PUBLISH}/${file}`);
  }
  console.log(`✓ Copied ${files.length} monorepo files`);
}

function createDirectories() {
  fs.mkdirSync(`${PUBLISH}/cliter`, { recursive: true });
  fs.openSync(`${PUBLISH}/cliter/.gitkeep`, 'w');
  console.log('✓ Created cliter placeholder directory');
}

/**
 * Sentinel value replacing every wall-clock `generatedAt`/`- Generado:` stamp in the copied
 * catalog artifacts below. Fixed, not `new Date(0)` computed at copy time, so two packager runs
 * over the same source tree stay byte-identical (the determinism the drift check depends on).
 */
const GENERATED_TIMESTAMP_SENTINEL = '1970-01-01T00:00:00.000Z';

/**
 * Normalize the wall-clock generation timestamp embedded in the copied rule-catalog artifacts.
 *
 * `cliter/business-rules-index.json` and `docs/{business-rules,harness-rules}/INDEX.md` are copied
 * verbatim by `copyMonorepo()`, but `br:generate`/`hr:generate` stamp each with a `generatedAt` /
 * `- Generado:` value taken from `Date.now()` at the moment they last ran — unrelated to any
 * semantic change in the source `.md` catalogs this repository's `cliter/**\/business-rules/*.md`
 * or `cliter/harness-rules/*.md` actually contain. Left un-normalized, the drift check
 * (`cli-template-drift-check.yml`) would report drift on this change's OWN commit whenever an
 * unrelated PR's `br:generate`/`hr:generate` run landed after this mirror's last regeneration —
 * exactly what happened once already (see `openspec/changes/consolidate-cli-into-monorepo/tasks.md`,
 * group 9). `business-rules-check.yml` sidesteps the same problem by excluding the line from ITS
 * diff, but the drift check compares whole directories via `git status --porcelain`, where
 * filtering one line inside one file is not an option — normalizing the value at copy time is.
 */
function normalizeGeneratedTimestamps() {
  const jsonPath = `${PUBLISH}/cliter/business-rules-index.json`;
  const index = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  index.generatedAt = GENERATED_TIMESTAMP_SENTINEL;
  fs.writeFileSync(jsonPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');

  for (const mdPath of [
    `${PUBLISH}/docs/business-rules/INDEX.md`,
    `${PUBLISH}/docs/harness-rules/INDEX.md`,
  ]) {
    const content = fs.readFileSync(mdPath, 'utf8');
    const normalized = content.replace(
      /^- Generado: `[^`]*`$/m,
      `- Generado: \`${GENERATED_TIMESTAMP_SENTINEL}\``,
    );
    fs.writeFileSync(mdPath, normalized, 'utf8');
  }

  console.log('✓ Normalized generated-catalog timestamps (business-rules, harness-rules)');
}

export async function editPackageJson(publishDir = PUBLISH) {
  const pkg = await fse.readJson(`${publishDir}/package.json`);

  delete pkg.devDependencies['fs-extra'];
  delete pkg.devDependencies['fast-glob'];
  delete pkg.devDependencies['ts-morph'];

  // A scaffolded app is backend + frontend. It has no `packages/*` workspace packages and none of
  // this repository's guard or release scripts, and the failure would be SILENT: `pnpm --filter`
  // over a package that does not exist prints "No projects matched the filters" and exits 0, so
  // `pnpm core:test` would report success having run nothing.
  delete pkg.scripts['core:dev'];
  delete pkg.scripts['core:test'];
  delete pkg.scripts['core:build'];
  delete pkg.scripts['cli:build'];
  delete pkg.scripts['cli:test'];
  delete pkg.scripts['test:boundary'];
  delete pkg.scripts['test:peer-singleton'];
  delete pkg.scripts['release:core-back'];
  delete pkg.scripts['release:core-front'];
  delete pkg.scripts['release:cli'];
  delete pkg.scripts['test:release-helpers'];

  // Scripts pointing at `scripts/` subtrees `copyMonorepo()` does not copy (only
  // `scripts/business-rules/**` survives the allow-list below). Found by
  // `monorepo-script-paths.test.mjs`, which resolves every emitted script's referenced path
  // against the template tree instead of relying on this list staying in sync by hand — keep
  // that test as the source of truth; this list only needs to satisfy it.
  delete pkg.scripts['dev:wt'];
  delete pkg.scripts['hr:check'];
  delete pkg.scripts['hr:generate'];
  delete pkg.scripts['hr:lint-barrels'];
  delete pkg.scripts['hr:validate'];
  delete pkg.scripts['release'];
  delete pkg.scripts['test:bump-version'];
  delete pkg.scripts['test:catalog'];
  delete pkg.scripts['test:packager'];
  delete pkg.scripts['test:theme'];
  delete pkg.scripts['theme:adapt'];

  // …and `pnpm dev` loses the pane that started the framework watcher.
  pkg.scripts.dev = pkg.scripts.dev
    .replace('-n core,back,front', '-n back,front')
    .replace('-c magenta,blue,green', '-c blue,green')
    .replace('"pnpm core:dev" ', '');

  await fse.writeJson(`${publishDir}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

export async function editPnpmWorkspace(publishDir = PUBLISH) {
  const workspacePath = `${publishDir}/pnpm-workspace.yaml`;
  const workspace = await fse.readFile(workspacePath, 'utf8');

  // Same reason: no `packages/` directory to glob, and no `scripts/check-peer-singleton.ts` for
  // the comment block to point at. Strip EVERY workspace entry under `packages/`, glob or
  // explicit path, REGARDLESS OF QUOTING STYLE (double-quoted, single-quoted, or bare) — the root
  // moved from the glob to explicit per-package paths for D8 (`packages/cli` is deliberately kept
  // OUT of workspace membership; see `openspec/changes/consolidate-cli-into-monorepo/design.md`
  // D8), and a quote-specific filter here would silently stop matching the moment an entry's
  // quoting style changes, exactly like the string-literal `"packages/*"` filter this replaced
  // stopped matching once the root moved to explicit paths.
  const edited = workspace
    .split('\n')
    .filter((line) => {
      const listEntry = line.match(/^[ \t]*-[ \t]*(.+?)[ \t]*$/);
      if (!listEntry) return true;
      const value = listEntry[1].replace(/^["']|["']$/g, '');
      return !value.startsWith('packages/');
    })
    .join('\n')
    .replace(/^[ \t]*# --- Peer singleton:.*\n(?:[ \t]*#.*\n)*/m, '')
    // Same reason: a scaffolded app has no packages/cli directory and no
    // openspec/changes/consolidate-cli-into-monorepo to point at.
    .replace(/^[ \t]*# --- packages\/cli is deliberately NOT listed here.*\n(?:[ \t]*#.*\n)*/m, '');

  await fse.writeFile(workspacePath, edited, 'utf8');
  console.log('✓ Edited pnpm-workspace.yaml');
}

/**
 * Strip the harness-rules catalog block and the barrel-lint block from the emitted
 * `.husky/pre-commit` — both invoke scripts a scaffolded app does not ship.
 *
 * `.husky/**` is copied verbatim by `copyMonorepo()`, so without this step a scaffolded app's
 * pre-commit hook would still call `pnpm --silent hr:generate` / `hr:validate` / `hr:lint-barrels`.
 * `editPackageJson()` deletes all three scripts (`hr:*`, see its delete-list) and `copyMonorepo()`
 * never copies `scripts/harness-rules/**` — pnpm exits 1 on a missing script, so the harness-rules
 * `run_catalog` call aborts any commit staging a `cliter/harness-rules/*.md`, and the barrel-lint
 * block is WORSE: it runs unconditionally on any staged `.ts` under `backend/src/` or
 * `frontend/src/app/domains/admin/apps/` (not gated behind a `cliter/` path like the catalog
 * blocks), so it aborts nearly every real commit with the misleading message "violación blocking
 * (HR-BARRELS-002) encontrada" for a script that was never shipped.
 *
 * The business-rules block is left untouched on purpose: `br:generate`/`br:validate` survive
 * `editPackageJson()`'s delete-list (only the `hr:*` scripts are dropped) and
 * `scripts/business-rules/**` IS copied, so that block keeps working in a scaffolded app.
 */
function cleanPreCommitHook() {
  const hookPath = `${PUBLISH}/.husky/pre-commit`;
  const content = fs.readFileSync(hookPath, 'utf8');

  let cleaned = content.replace(/\n# Harness rules:.*\nrun_catalog 'harness-rules'.*\n(?=\n)/, '');
  cleaned = cleaned.replace(/\n# Barrel lint:[\s\S]*$/, '\n');

  fs.writeFileSync(hookPath, cleaned, 'utf8');
  console.log('✓ Cleaned .husky/pre-commit — removed harness-rules and barrel-lint blocks');
}

// ── Execute pipeline ────────────────────────────────────────

// Only when invoked directly: importing this file (the spec next to it does) must not publish.
const invokedDirectly =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  cleanSourceDirectory();
  await copyMonorepo();
  createDirectories();
  normalizeGeneratedTimestamps();
  cleanPreCommitHook();
  await editPackageJson();
  await editPnpmWorkspace();
  await copyToCLI(PUBLISH, CLI_DEST);
  cleanPublish(PUBLISH);

  console.log('\n🏁 Monorepo template published successfully');
}
