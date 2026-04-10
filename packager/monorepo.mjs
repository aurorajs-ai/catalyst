/**
 * Publish monorepo root template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/monorepo.mjs
 * Replaces the previous Gulp-based task (monorepo._old.js).
 */
import globby from 'globby';
import fse from 'fs-extra';
import fs from 'node:fs';
import { cleanPublish, cleanSourceDirectory } from './lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/monorepo';

// ── Reusable functions ──────────────────────────────────────

async function copyMonorepo() {
  const files = await globby(
    [
      '.claude/**',
      '.husky/**',
      '.vscode/**',
      '.gitignore',
      '.npmrc',
      '.prettierrc',
      'CLAUDE.md',
      'commitlint.config.js',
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

async function editPackageJson() {
  const pkg = await fse.readJson(`${PUBLISH}/package.json`);

  delete pkg.devDependencies['fs-extra'];

  await fse.writeJson(`${PUBLISH}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

async function copyToCLI() {
  fs.rmSync(CLI_DEST, { recursive: true, force: true });
  await fse.copy(PUBLISH, CLI_DEST);
  console.log(`✓ Copied to ${CLI_DEST}`);
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyMonorepo();
createDirectories();
await editPackageJson();
await copyToCLI();
cleanPublish(PUBLISH);

console.log('\n🏁 Monorepo template published successfully');
