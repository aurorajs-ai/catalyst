/**
 * Publish EVERY packager template to packages/cli, in sequence.
 *
 * Discovers and runs, in deterministic order, the monorepo root template, then
 * every backend/* publisher, every frontend/* publisher, then every mobile/* publisher. Each script is
 * launched as an isolated child process: they all share the same `publish/`
 * working directory, so running them in parallel would clobber one another —
 * the sequence is mandatory, not a preference.
 *
 * Fail-fast: the first script that exits non-zero stops the whole run so the CLI
 * is never left half-published.
 *
 * Standalone ESM script — run with: node scripts/packager/publish.mjs
 *   --dry-run, -n   List the scripts that would run, in order, without executing.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';
import { cleanSourceDirectory, publishPackage } from './lib/index.mjs';

const PACKAGER_DIR = path.dirname(fileURLToPath(import.meta.url));
// Children assume cwd = monorepo root (their paths are root-relative: `backend/…`,
// `frontend/…`, `publish/`). Derive it from this file's location so `publish.mjs`
// runs correctly regardless of where it is invoked from.
const REPO_ROOT = path.resolve(PACKAGER_DIR, '..', '..');

// Packages published from their manifest (`blueprint/packages/<name>.yaml`) by the generic pipeline,
// after the scripts above. They run in this process: the pipeline owns the shared `publish/`
// scratch directory for the whole run, and awaiting each package keeps the sequence.
const MANIFEST_PACKAGES = ['queue-manager', 'tools', 'automation', 'common', 'dashboard', 'fiscal', 'reporting', 'sap-integration', 'storage-account', 'mcp', 'authorization-code', 'identity', 'hub'];

const DRY_RUN = process.argv.slice(2).some((arg) => arg === '--dry-run' || arg === '-n');

// Ordered groups: monorepo template first, then backend pieces, then frontend
// pieces, then the mobile application. Globbing each area (instead of a hardcoded list) keeps this in sync
// automatically when a new bounded-context publisher is added.
const GROUPS = [
  { label: 'monorepo', patterns: ['monorepo.mjs'] },
  { label: 'backend', patterns: ['backend/*.mjs'] },
  { label: 'frontend', patterns: ['frontend/*.mjs'] },
  { label: 'mobile', patterns: ['mobile/*.mjs'] },
];

// ── Reusable functions ──────────────────────────────────────

async function discoverScripts() {
  const scripts = [];
  for (const { label, patterns } of GROUPS) {
    const matches = await fg(patterns, {
      cwd: PACKAGER_DIR,
      ignore: ['**/*.test.mjs'],
    });
    for (const relativePath of matches.sort()) {
      scripts.push({
        label,
        relativePath,
        absolutePath: path.join(PACKAGER_DIR, relativePath),
      });
    }
  }
  return scripts;
}

function runScript({ relativePath, absolutePath }) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶ scripts/packager/${relativePath}`);
    const child = spawn(process.execPath, [absolutePath], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`scripts/packager/${relativePath} exited with code ${code}`));
    });
  });
}

// ── Execute pipeline ────────────────────────────────────────

const scripts = await discoverScripts();

if (scripts.length === 0) {
  console.error('✗ No packager scripts found to publish.');
  process.exit(1);
}

if (DRY_RUN) {
  console.log(`Would publish ${scripts.length} packager scripts, in order:`);
  for (const { relativePath } of scripts) {
    console.log(`  • scripts/packager/${relativePath}`);
  }
  for (const name of MANIFEST_PACKAGES) console.log(`  • blueprint/packages/${name}.yaml`);
  process.exit(0);
}

for (const script of scripts) {
  try {
    await runScript(script);
  } catch (error) {
    console.error(`\n✗ Publish aborted: ${error.message}`);
    process.exit(1);
  }
}

if (MANIFEST_PACKAGES.length > 0) {
  // `find .` runs against the cwd, which a package script gets from `runScript` above.
  process.chdir(REPO_ROOT);
  cleanSourceDirectory();
  for (const name of MANIFEST_PACKAGES) {
    try {
      console.log(`\n▶ blueprint/packages/${name}.yaml`);
      await publishPackage({ name, root: REPO_ROOT });
    } catch (error) {
      console.error(`\n✗ Publish aborted: ${error.message}`);
      process.exit(1);
    }
  }
}

console.log(
  `\n🏁 All ${scripts.length} packager scripts and ${MANIFEST_PACKAGES.length} manifest packages published successfully`,
);
