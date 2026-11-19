/**
 * `acme` is an installation of the product, not part of it: the mirror
 * (`packages/cli/src/templates/{backend,frontend}`) must carry no path segment `acme` and no `.ts`
 * file there may import, re-export, dynamically import or mock a module under `@app/acme` or
 * `@bridges/acme` — see the `scaffold-build-verification` requirement "The mirror carries no
 * installation-specific acme code".
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { publishSolutionTree } from './lib/publish-solution-tree.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEMPLATES_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');
const MIRROR_ROOTS = ['backend', 'frontend'].map((stack) => path.join(TEMPLATES_DIR, stack));
// The solution tree of the portal carries the same invariant: `acme` is an installation, not product.
const SOLUTION_TREE = await publishSolutionTree('business-partner-portal');
const SOLUTION_ROOTS = ['backend', 'frontend'].map((stack) => path.join(SOLUTION_TREE, stack));

/** Every file and directory under `directory`, as absolute paths. */
function listEntries(directory) {
  const entries = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    entries.push({ absolutePath, isDirectory: entry.isDirectory() });
    if (entry.isDirectory()) entries.push(...listEntries(absolutePath));
  }
  return entries;
}

/** Module specifiers a source text carries: import, re-export, dynamic import and `vi`/`jest` mocks. */
const SPECIFIER_PATTERNS = [
  /\b(?:import|export)\b[\s\S]*?\bfrom\s+(['"])(.*?)\1/g,
  /\bimport\(\s*(['"])(.*?)\1\s*\)/g,
  /\bimport\s+(['"])(.*?)\1/g,
  /\b(?:jest|vi)\.(?:mock|doMock|importActual|requireActual|importMock|requireMock)\s*(?:<[\s\S]*?>)?\(\s*(['"])(.*?)\1/g,
];

function specifiersOf(source) {
  const specifiers = new Set();
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      if (match[2] !== undefined) specifiers.add(match[2]);
    }
  }
  return [...specifiers];
}

const FORBIDDEN_PREFIXES = ['@app/acme', '@bridges/acme'];

for (const [label, roots, base] of [
  ['the mirror', MIRROR_ROOTS, TEMPLATES_DIR],
  ['the published business-partner-portal solution tree', SOLUTION_ROOTS, SOLUTION_TREE],
]) {
describe(`${label} carries no installation-specific acme code`, () => {
  const entries = roots.filter((root) => fs.existsSync(root)).flatMap(listEntries);

  it('no path under the backend or frontend templates has an acme segment', () => {
    const offences = entries
      .map(({ absolutePath }) => path.relative(base, absolutePath))
      .filter((relativePath) => relativePath.split(path.sep).includes('acme'));

    assert.deepEqual(offences, [], `acme paths in the mirror:\n${offences.join('\n')}`);
  });

  it('no .ts file there imports, re-exports or mocks a module under @app/acme or @bridges/acme', () => {
    const offences = [];
    for (const { absolutePath, isDirectory } of entries) {
      if (isDirectory || !absolutePath.endsWith('.ts')) continue;
      for (const specifier of specifiersOf(fs.readFileSync(absolutePath, 'utf8'))) {
        if (FORBIDDEN_PREFIXES.some((prefix) => specifier === prefix || specifier.startsWith(`${prefix}/`))) {
          offences.push(`${path.relative(base, absolutePath)} -> ${specifier}`);
        }
      }
    }

    assert.deepEqual(offences, [], `acme specifiers in the mirror:\n${offences.join('\n')}`);
  });

  it('the specifier scan sees the shapes it claims to guard (negative control)', () => {
    const source = [
      "import { A } from '@app/acme/a.js';",
      "export * from '@bridges/acme/b.js';",
      "const lazy = await import('@app/acme/c.js');",
      "vi.mock('@app/acme/btp/index.js', () => ({}));",
    ].join('\n');

    assert.deepEqual(specifiersOf(source).sort(), [
      '@app/acme/a.js',
      '@app/acme/btp/index.js',
      '@app/acme/c.js',
      '@bridges/acme/b.js',
    ]);
  });
});
}

describe('the solution tree check sees what it guards', () => {
  it('the published portal tree is not empty, so the scans above are not vacuous', () => {
    assert.ok(listEntries(path.join(SOLUTION_TREE, 'backend')).length > 0);
    assert.ok(listEntries(path.join(SOLUTION_TREE, 'frontend')).length > 0);
  });
});
