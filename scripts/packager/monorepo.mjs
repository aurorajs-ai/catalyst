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
  // explicit path — the root moved from the glob to explicit per-package paths for an unrelated
  // reason (see `pnpm-workspace.yaml`'s history), and a literal-string filter here would silently
  // stop matching the moment the root's shape changes again.
  const edited = workspace
    .replace(/^[ \t]*-[ \t]*"packages\/[^"]*"[ \t]*\n/gm, '')
    .replace(/^[ \t]*# --- Peer singleton:.*\n(?:[ \t]*#.*\n)*/m, '');

  await fse.writeFile(workspacePath, edited, 'utf8');
  console.log('✓ Edited pnpm-workspace.yaml');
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
  await editPackageJson();
  await editPnpmWorkspace();
  await copyToCLI(PUBLISH, CLI_DEST);
  cleanPublish(PUBLISH);

  console.log('\n🏁 Monorepo template published successfully');
}
