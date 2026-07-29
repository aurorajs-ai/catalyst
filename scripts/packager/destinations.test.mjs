/**
 * Guards the `consolidate-cli-into-monorepo` repointing (group 3): the packager must write
 * exclusively inside this repository. Before that change, `scripts/packager/**` carried 12
 * hardcoded `../aurora-catalyst-cli/...` destinations that reached OUT of the repo into a sibling
 * checkout — this test fails on that topology and stays green once every destination resolves
 * under `packages/cli/src/templates/`.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';

// fileURLToPath, not `new URL(...).pathname`: the latter percent-encodes (a space in the checkout
// path becomes `%20`), which would silently break every path resolution below.
const PACKAGER_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(PACKAGER_DIR, '..', '..');
const TEMPLATES_ROOT = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');

/** Every non-test source file the packager ships, relative to `scripts/packager/`. */
async function packagerSourceFiles() {
  return fg('**/*.mjs', {
    cwd: PACKAGER_DIR,
    ignore: ['**/*.test.mjs'],
  });
}

/** `const CLI_DEST = '...'`-shaped assignments — the packager's own destination constants. */
function extractDestinationAssignments(content) {
  const matches = [...content.matchAll(/CLI_DEST\s*=\s*['"]([^'"]+)['"]/g)];
  return matches.map((match) => match[1]);
}

describe('packager destinations stay inside this repository', () => {
  it('no packager source file mentions the sibling repo by name', async () => {
    const files = await packagerSourceFiles();
    const offenders = [];

    for (const relativePath of files) {
      const content = fs.readFileSync(path.join(PACKAGER_DIR, relativePath), 'utf8');
      if (content.includes('aurora-catalyst-cli')) {
        offenders.push(relativePath);
      }
    }

    assert.deepEqual(offenders, [], `these files still reference aurora-catalyst-cli: ${offenders.join(', ')}`);
  });

  it('no packager source file destination climbs out with ../', async () => {
    const files = await packagerSourceFiles();
    const offenders = [];

    for (const relativePath of files) {
      const content = fs.readFileSync(path.join(PACKAGER_DIR, relativePath), 'utf8');
      for (const destination of extractDestinationAssignments(content)) {
        if (destination.includes('../')) {
          offenders.push(`${relativePath} -> ${destination}`);
        }
      }
    }

    assert.deepEqual(offenders, [], `these destinations still climb out with ../: ${offenders.join(', ')}`);
  });

  it('every declared destination resolves inside packages/cli/src/templates/', async () => {
    const files = await packagerSourceFiles();
    const destinationsFound = [];

    for (const relativePath of files) {
      const content = fs.readFileSync(path.join(PACKAGER_DIR, relativePath), 'utf8');
      for (const destination of extractDestinationAssignments(content)) {
        // The packager's own children run with cwd = REPO_ROOT (see publish.mjs), so every
        // CLI_DEST constant is root-relative, not relative to the script file that declares it.
        const resolved = path.resolve(REPO_ROOT, destination);
        destinationsFound.push({ relativePath, resolved });
      }
    }

    assert.ok(destinationsFound.length > 0, 'expected at least one CLI_DEST assignment to check');

    const offenders = destinationsFound.filter(
      ({ resolved }) => !resolved.startsWith(`${TEMPLATES_ROOT}${path.sep}`),
    );
    assert.deepEqual(
      offenders,
      [],
      `these destinations do not resolve inside packages/cli/src/templates/: ${offenders
        .map((o) => `${o.relativePath} -> ${o.resolved}`)
        .join(', ')}`,
    );
  });
});
