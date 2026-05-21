/**
 * Publish monorepo root template to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/monorepo.mjs
 */
import fg from 'fast-glob';
import fse from 'fs-extra';
import fs from 'node:fs';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from './lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/monorepo';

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

async function editPackageJson() {
  const pkg = await fse.readJson(`${PUBLISH}/package.json`);

  delete pkg.devDependencies['fs-extra'];
  delete pkg.devDependencies['fast-glob'];
  delete pkg.devDependencies['ts-morph'];

  await fse.writeJson(`${PUBLISH}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyMonorepo();
createDirectories();
await editPackageJson();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Monorepo template published successfully');
