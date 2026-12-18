/**
 * Regression coverage for the packager steps that operate on the emitted `.husky/pre-commit`, the
 * generated-catalog files and the copied `scripts/`/`blueprint/` subtrees (`copyMonorepo()` /
 * `normalizeGeneratedTimestamps()` in `monorepo.mjs`). Those functions read/write a hardcoded
 * `${PUBLISH}` path rather than a parameterized directory, so — unlike
 * `editPackageJson`/`editPnpmWorkspace` — they cannot be driven in isolation via `emitTemplate()`.
 * This inspects the real, committed template mirror instead, the same pattern
 * `monorepo-script-paths.test.mjs` already uses.
 *
 * Several assertions below compare the emitted tree against the SOURCE tree rather than against a
 * hand-written list of expected file names. The invariant being protected is "copied in full", and
 * an enumerated list states it less precisely while also rotting the moment someone adds a file to
 * the runtime. The coupling is deliberate: if a source file appears and the mirror is not
 * regenerated, this fails locally and immediately, which is a faster signal than waiting for
 * `cli-template-drift-check.yml` to say the same thing in CI.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'monorepo');
const SENTINEL_TIMESTAMP = '1970-01-01T00:00:00.000Z';

/**
 * Sorted paths of every file under `relativeDir`, relative to it, recursing into subdirectories.
 *
 * Recursive on purpose: a single-level listing would copy a subdirectory the runtime grows without
 * ever comparing its contents.
 */
function fileNamesIn(root, relativeDir) {
  return fs
    .readdirSync(path.join(root, relativeDir), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(path.join(root, relativeDir), path.join(entry.parentPath, entry.name)))
    .sort();
}

/**
 * Files the spec names explicitly, per copied subtree.
 *
 * Set equality against the source tree proves "copied in full", but both sides read the same source,
 * so deleting a file from the source keeps it green while breaking the spec scenario that names it.
 * These anchors are the independent half: they pin the CONTRACT, while set equality pins the COPY.
 * Deliberately not the full listing — that would be the hand-maintained enumeration this suite
 * avoids.
 */
const SPEC_ANCHORS = {
  [path.join('scripts', '_catalog-runtime')]: [
    'index.ts',
    'types.ts',
    'repo-root.ts',
    'glob.ts',
    'parse.ts',
    'frontmatter.ts',
    'build-index.ts',
    'catalog-index.ts',
    'check-core.ts',
    'cli.ts',
    'validate.ts',
    'README.md',
  ],
  [path.join('scripts', 'business-rules')]: [
    'generate-index.ts',
    'validate-catalog.ts',
    'tombstones.ts',
    'migrate-tombstones.ts',
    'promote.ts',
  ],
  [path.join('scripts', 'harness-rules')]: [
    'generate-index.ts',
    'validate-catalog.ts',
    'check.ts',
    'lint-barrels.ts',
    'audit.ts',
    'types.ts',
  ],
};

describe('the emitted .husky/pre-commit', () => {
  const content = fs.readFileSync(path.join(TEMPLATE_DIR, '.husky', 'pre-commit'), 'utf8');

  it('keeps the harness-rules catalog block, which a scaffolded app CAN now run', () => {
    assert.match(content, /run_catalog 'harness-rules'/);
    assert.match(content, /hr:generate/);
    assert.match(content, /hr:validate/);
  });

  it('keeps the barrel-lint block, which a scaffolded app CAN now run', () => {
    assert.match(content, /hr:lint-barrels/);
  });

  it('keeps the business-rules catalog block, which a scaffolded app CAN run', () => {
    assert.match(content, /run_catalog 'business-rules'/);
    assert.match(content, /br:generate/);
    assert.match(content, /br:validate/);
  });

  it('drops the gitleaks block, which belongs to this repository only', () => {
    assert.doesNotMatch(content, /gitleaks/);
  });
});

describe('the emitted pnpm patches', () => {
  const workspace = fs.readFileSync(path.join(TEMPLATE_DIR, 'pnpm-workspace.yaml'), 'utf8');
  const patchPaths = [
    ...workspace.matchAll(/^[ \t]+['"]?[^'":\n]+@[^'":\n]+['"]?:[ \t]+(patches\/\S+\.patch)[ \t]*$/gm),
  ].map((match) => match[1]);

  it('ships every patch file the emitted workspace points at', () => {
    for (const patchPath of patchPaths) {
      assert.ok(
        fs.existsSync(path.join(TEMPLATE_DIR, patchPath)),
        `${patchPath} is declared in pnpm-workspace.yaml but missing from the template: pnpm install would fail`,
      );
    }
  });

  it('copies patches/ in full, README included', () => {
    assert.deepEqual(fileNamesIn(TEMPLATE_DIR, 'patches'), fileNamesIn(REPO_ROOT, 'patches'));
    assert.ok(fileNamesIn(TEMPLATE_DIR, 'patches').includes('README.md'));
  });
});

describe('the emitted generated-catalog artifacts', () => {
  it("normalizes blueprint/harness-rules-index.json's generatedAt to a fixed sentinel", () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'blueprint', 'harness-rules-index.json'), 'utf8'),
    );

    assert.equal(index.generatedAt, SENTINEL_TIMESTAMP);
  });

  it('normalizes the harness-rules INDEX.md "- Generado:" line', () => {
    const content = fs.readFileSync(
      path.join(TEMPLATE_DIR, 'docs', 'harness-rules', 'INDEX.md'),
      'utf8',
    );

    assert.match(content, new RegExp(`- Generado: \`${SENTINEL_TIMESTAMP}\``));
  });
});

describe('the emitted template carries no business-rules index', () => {
  it('emits neither the machine index nor its INDEX.md, both derived from the project own rules', () => {
    assert.equal(
      fs.existsSync(path.join(TEMPLATE_DIR, 'blueprint', 'business-rules-index.json')),
      false,
    );
    assert.equal(
      fs.existsSync(path.join(TEMPLATE_DIR, 'docs', 'business-rules', 'INDEX.md')),
      false,
    );
  });

  it('still ships the rest of docs/business-rules/', () => {
    assert.deepEqual(fileNamesIn(TEMPLATE_DIR, path.join('docs', 'business-rules')), [
      'ARCHITECTURE.md',
      'MIGRATION.md',
      'README.md',
      '_schema.json',
    ]);
  });
});

describe('the emitted template ships the harness runtime the shipped hooks import', () => {
  for (const [relativeDir, anchors] of Object.entries(SPEC_ANCHORS)) {
    it(`${relativeDir} is copied in full, tests included`, () => {
      assert.deepEqual(fileNamesIn(TEMPLATE_DIR, relativeDir), fileNamesIn(REPO_ROOT, relativeDir));
    });

    it(`${relativeDir} is not empty in the emitted tree`, () => {
      assert.ok(
        fileNamesIn(TEMPLATE_DIR, relativeDir).length > 0,
        `${relativeDir} must not be an empty directory — set equality alone would pass on two empty trees`,
      );
    });

    it(`${relativeDir} carries every file the spec names`, () => {
      const emitted = new Set(fileNamesIn(TEMPLATE_DIR, relativeDir));
      const missing = anchors.filter((name) => !emitted.has(name));

      assert.deepEqual(
        missing,
        [],
        `the spec names these files as part of ${relativeDir}; set equality against the source ` +
          'cannot catch their removal, because both sides read the same source',
      );
    });

    it(`${relativeDir} ships its tests`, () => {
      assert.ok(
        fileNamesIn(TEMPLATE_DIR, relativeDir).some((name) => name.includes('.test.')),
        `${relativeDir} must ship its own test files — the emitted test:catalog runs them`,
      );
    });
  }
});

describe('the emitted template ships the harness-rules catalog', () => {
  const catalogDir = path.join('blueprint', 'harness-rules');

  it('copies every topic file', () => {
    assert.deepEqual(fileNamesIn(TEMPLATE_DIR, catalogDir), fileNamesIn(REPO_ROOT, catalogDir));
  });

  it('copies the machine index verbatim, modulo the normalized timestamp', () => {
    const emitted = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'blueprint', 'harness-rules-index.json'), 'utf8'),
    );
    const source = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'blueprint', 'harness-rules-index.json'), 'utf8'),
    );

    assert.deepEqual(emitted, { ...source, generatedAt: SENTINEL_TIMESTAMP });
  });

  it('emits an index the hooks can actually look rules up in', () => {
    const index = JSON.parse(
      fs.readFileSync(path.join(TEMPLATE_DIR, 'blueprint', 'harness-rules-index.json'), 'utf8'),
    );

    // Guards the hole verbatim-comparison alone leaves: two structurally empty indexes are equal.
    assert.ok(Object.keys(index.byId ?? {}).length > 0, 'byId must carry rules');
    assert.ok((index.byPath ?? []).length > 0, 'byPath must carry path patterns');
  });

  it('leaves no dangling link in the emitted docs/harness-rules/INDEX.md', () => {
    const indexMdPath = path.join(TEMPLATE_DIR, 'docs', 'harness-rules', 'INDEX.md');
    const content = fs.readFileSync(indexMdPath, 'utf8');
    const links = [...content.matchAll(/\]\((\.{1,2}\/[^)]+\.md)\)/g)].map((match) => match[1]);

    assert.ok(links.length > 0, 'the emitted INDEX.md must link to the catalog files');

    for (const link of links) {
      const resolved = path.resolve(path.dirname(indexMdPath), link);
      assert.ok(
        fs.existsSync(resolved),
        `${link} does not resolve inside the template (${resolved})`,
      );
    }
  });
});

describe('the emitted package.json', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(TEMPLATE_DIR, 'package.json'), 'utf8'));

  for (const scriptName of [
    'hr:generate',
    'hr:validate',
    'hr:check',
    'hr:lint-barrels',
    'test:catalog',
  ]) {
    it(`retains the "${scriptName}" script`, () => {
      assert.ok(
        packageJson.scripts[scriptName],
        `"${scriptName}" must survive editPackageJson()'s delete-list`,
      );
    });
  }

  it('test:catalog runs the tests of every copied catalog subtree', () => {
    for (const subtree of ['_catalog-runtime', 'harness-rules', 'business-rules']) {
      assert.ok(
        packageJson.scripts['test:catalog'].includes(`scripts/${subtree}/**/*.test.ts`),
        `test:catalog must cover scripts/${subtree}/ — a shipped test nobody runs is inert`,
      );
    }
  });

  it('declares fast-glob, which the copied scripts/ tree imports', () => {
    assert.ok(packageJson.devDependencies['fast-glob']);
  });

  it('still strips fs-extra, which only the packager uses, and keeps ts-morph for the manual compile', () => {
    assert.equal(packageJson.devDependencies['fs-extra'], undefined);
    assert.ok(packageJson.devDependencies['ts-morph']);
  });
});

describe('the emitted per-worktree dev ports machinery', () => {
  for (const relative of ['scripts/dev.ts', 'scripts/dev-ports.ts']) {
    it(`ships ${relative} byte-equal to this repository's own`, () => {
      assert.ok(fs.existsSync(path.join(TEMPLATE_DIR, relative)), `${relative} must be in the template`);
      assert.equal(
        fs.readFileSync(path.join(TEMPLATE_DIR, relative), 'utf8'),
        fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8'),
      );
    });
  }

  it('does not ship the dev-ports test, which stays in this repository', () => {
    assert.equal(fs.existsSync(path.join(TEMPLATE_DIR, 'scripts', 'dev-ports.test.ts')), false);
  });
});

describe('the emitted multi-developer board files', () => {
  it("ships the graph workflow byte-equal to this repository's own", () => {
    const relative = path.join('.github', 'workflows', 'backlog-graph.yml');

    assert.ok(fs.existsSync(path.join(TEMPLATE_DIR, relative)), `${relative} must be in the template`);
    assert.equal(
      fs.readFileSync(path.join(TEMPLATE_DIR, relative), 'utf8'),
      fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8'),
    );
  });

  // A project validates its catalogs on pull requests with the same workflow this repository uses;
  // without it a broken `actions.yaml` route only surfaced in the deploy build (tradichem PR #38).
  it("ships the catalog-check workflow byte-equal to this repository's own", () => {
    const relative = path.join('.github', 'workflows', 'business-rules-check.yml');

    assert.ok(fs.existsSync(path.join(TEMPLATE_DIR, relative)), `${relative} must be in the template`);
    assert.equal(
      fs.readFileSync(path.join(TEMPLATE_DIR, relative), 'utf8'),
      fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8'),
    );
  });

  // A `*.schema.ts` without its migration compiles and passes the tests, and fails only against the
  // deploy database; the drift check stops it at the pull request (T-478).
  it("ships the schema drift check workflow byte-equal to this repository's own", () => {
    const relative = path.join('.github', 'workflows', 'schema-drift-check.yml');

    assert.ok(fs.existsSync(path.join(TEMPLATE_DIR, relative)), `${relative} must be in the template`);
    assert.equal(
      fs.readFileSync(path.join(TEMPLATE_DIR, relative), 'utf8'),
      fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8'),
    );
  });

  it("ships an empty team roster, never this repository's developers", () => {
    const roster = fs.readFileSync(path.join(TEMPLATE_DIR, '.backlog', 'team.yaml'), 'utf8');

    assert.equal(roster, 'developers: []\n');
    // The copy of THIS repository's roster carries a name and an email; neither may travel.
    assert.ok(!roster.includes('@') && !/^\s*name:/m.test(roster));
  });
});

describe('the emitted worktree link script', () => {
  // The shipped `CLAUDE.md` (Worktree Gate) and the shipped dispatcher (`slots.ts`, slot
  // provisioning) both run `bash scripts/worktree-link.sh`; without it a scaffolded app cannot
  // provision a worktree the backend boots in.
  it('ships, because the shipped dispatcher invokes it', () => {
    const slots = fs.readFileSync(path.join(TEMPLATE_DIR, 'scripts', 'backlog', 'slots.ts'), 'utf8');
    assert.match(slots, /'scripts\/worktree-link\.sh'/);
    assert.ok(fs.existsSync(path.join(TEMPLATE_DIR, 'scripts', 'worktree-link.sh')));
  });
});
