/**
 * The scaffold the CLI ships (`packages/cli/src/templates/backend/application/`) must be a
 * backend a developer can `catalyst init` and build with no hand edit — see the
 * `backend-nestjs-12-esm` capability's "The scaffold the CLI distributes is the migrated
 * backend" requirement.
 *
 * Three invariants, each catching a defect class the packager's AST helpers (`code-writer.mjs`,
 * `import-driver.mjs`) can silently reintroduce when a call site's specifier drifts from what
 * the source file actually carries:
 *
 *  - every relative or aliased specifier already carries its explicit ESM suffix (no missing
 *    `.js`/`/index.js` a call site wrote verbatim) — checked by shelling out to the repo's own
 *    `esm:specifiers --check`, not a second regex;
 *  - every relative or aliased specifier — suffixed or not — resolves to a FILE that actually
 *    exists inside the template tree, through the template's own `tsconfig.json` `paths` map.
 *    `esm:specifiers --check` does not prove this half: a specifier that already ends in `.js`
 *    is `{ kind: 'unchanged' }` to that tool whether or not the file behind it exists (see
 *    `classifySpecifier` in `scripts/esm-specifiers/rewrite.ts`), which is exactly how
 *    `removeImport` shipping the WRONG explicit specifier stayed invisible;
 *  - the package fragments (`packages/cli/src/templates/backend/packages/**`) carry the same
 *    explicit suffix on every relative specifier, even though `esm:specifiers --check` above
 *    cannot reach them: each fragment is a subtree with no `tsconfig.json` of its own for the
 *    codemod to resolve aliases against, so a call site that writes literal import text (e.g.
 *    `scripts/packager/backend/queue-manager.mjs`) is the only place this can regress.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { publishSolutionTree } from '../lib/publish-solution-tree.mjs';

const PACKAGER_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(PACKAGER_DIR, '..', '..', '..');
const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'application');
const TSCONFIG_PATH = path.join(TEMPLATE_DIR, 'tsconfig.json');
const SRC_DIR = path.join(TEMPLATE_DIR, 'src');
const TEST_DIR = path.join(TEMPLATE_DIR, 'test');
const SCRIPTS_DIR = path.join(TEMPLATE_DIR, 'scripts');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates', 'backend', 'packages');

describe('esm:specifiers --check over the backend application template', () => {
  it('exits 0 — no relative or aliased specifier the template ships is missing its ESM suffix', () => {
    // `scripts/` (a verbatim copy of `backend/scripts`) is a sibling of `src/`/`test/`, not a
    // subtree of either, so it needs its own entry in this invocation or its specifiers go
    // unchecked — exactly how three extensionless specifiers and one `__dirname` use shipped
    // there unnoticed once (see `backend/scripts/db/query.ts` and its converted siblings).
    const targetDirs = fs.existsSync(SCRIPTS_DIR) ? [SRC_DIR, TEST_DIR, SCRIPTS_DIR] : [SRC_DIR, TEST_DIR];
    const result = spawnSync(
      process.execPath,
      ['--import', 'tsx', path.join(REPO_ROOT, 'scripts', 'esm-specifiers', 'rewrite.ts'),
        TSCONFIG_PATH, ...targetDirs, '--check'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );

    assert.equal(
      result.status,
      0,
      `esm:specifiers --check failed over the template:\n${result.stdout}\n${result.stderr}`,
    );
  });
});

// ── every relative/aliased specifier resolves to a real file ───────────────────────────────────

/** `compilerOptions.paths` from the template's own tsconfig, e.g. `{ '@app/*': ['./src/@app/*'] }`. */
function loadAliasMap(tsconfigPath) {
  const parsed = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
  const rawPaths = parsed.compilerOptions?.paths ?? {};
  const configDir = path.dirname(tsconfigPath);

  const aliases = [];
  for (const [pattern, targets] of Object.entries(rawPaths)) {
    if (!pattern.endsWith('/*') || targets[0] === undefined || !targets[0].endsWith('/*')) continue;
    aliases.push({
      prefix: pattern.slice(0, -2),
      target: path.join(configDir, targets[0].slice(0, -2)),
    });
  }
  return aliases;
}

/** Same specifier shapes `esm-specifiers/rewrite.ts` rewrites — see its `REWRITABLE_SPECIFIER_PATTERNS`. */
const SPECIFIER_PATTERNS = [
  /\b(?:import|export)\b[\s\S]*?\bfrom\s+(['"])(.*?)\1/g,
  /\bimport\(\s*(['"])(.*?)\1\s*\)/g,
  /\b(?:jest|vi)\.mock\(\s*(['"])(.*?)\1/g,
  /\b(?:jest\.requireActual|vi\.importActual)\(\s*(['"])(.*?)\1/g,
  /\b(?:jest\.requireMock|vi\.importMock)\s*(?:<[\s\S]*?>)?\(\s*(['"])(.*?)\1/g,
];

function stripComments(content) {
  return content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

function extractSpecifiers(source) {
  const specifiers = new Set();
  const stripped = stripComments(source);
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of stripped.matchAll(pattern)) {
      if (match[2] !== undefined) specifiers.add(match[2]);
    }
  }
  return [...specifiers];
}

/** Every `.ts` file under `dir`, as absolute paths. */
function listTsFiles(dir) {
  const files = [];
  collectTsFiles(dir, files);
  return files;
}

/**
 * A virtual project tree: `{ relative path from the project root -> absolute path on disk }`.
 * Resolution runs against this map, so an overlay of several trees (the application template plus
 * the files a package adds) resolves exactly as it would once `catalyst add` copied them together.
 */
function buildProjectTree(layers) {
  const tree = new Map();
  for (const { root, prefix } of layers) {
    for (const file of listTsFiles(root)) {
      const virtualPath = path.posix.join(prefix, path.relative(root, file).split(path.sep).join('/'));
      // `catalyst add` copies skip existing files, so the first layer wins.
      if (!tree.has(virtualPath)) tree.set(virtualPath, file);
    }
  }
  return tree;
}

/**
 * Files `catalyst new` writes after copying the template, so no template tree carries them:
 * `pnpm --filter aurora-back graphql:types` (`monorepo.handler.ts`) emits the GraphQL types the
 * `@aurora/modules/lang` services import as `@api/graphql.js`. Not a tolerated gap: the file exists
 * in every assembled project, and the scaffold build checks that it does.
 */
const GENERATED_AT_ASSEMBLY = ['src/@api/graphql.ts'];

/**
 * Every relative or aliased specifier of every file of the tree that resolves to no file of the
 * tree, as `<file> -> <specifier>`. The only files accepted as absent are those in
 * `GENERATED_AT_ASSEMBLY`; any other gap is a defect.
 */
function findUnresolvedSpecifiers(tree, aliases) {
  const exists = (candidate) => tree.has(candidate) || GENERATED_AT_ASSEMBLY.includes(candidate);
  const unresolved = [];
  for (const [virtualPath, absolutePath] of tree) {
    for (const specifier of extractSpecifiers(fs.readFileSync(absolutePath, 'utf8'))) {
      let base;
      if (specifier.startsWith('.')) {
        base = path.posix.join(path.posix.dirname(virtualPath), specifier);
      } else {
        const alias = aliases.find((a) => specifier === a.prefix || specifier.startsWith(`${a.prefix}/`));
        if (!alias) continue; // bare package specifier
        base = path.posix.join(alias.target, specifier.slice(alias.prefix.length + 1));
      }
      const candidates = base.endsWith('.js')
        ? [base.replace(/\.js$/, '.ts')]
        : path.posix.extname(base)
          ? [base]
          : [`${base}.ts`, path.posix.join(base, 'index.ts')];
      if (!candidates.some(exists)) {
        unresolved.push(`${virtualPath} -> ${specifier}`);
      }
    }
  }
  return unresolved;
}

/** `compilerOptions.paths` as `{ prefix, target }` with `target` relative to the project root. */
function loadVirtualAliasMap(tsconfigPath) {
  return loadAliasMap(tsconfigPath).map(({ prefix, target }) => ({
    prefix,
    target: path.relative(TEMPLATE_DIR, target).split(path.sep).join('/'),
  }));
}

describe('every specifier of the backend application template resolves', () => {
  it('no relative or aliased specifier under src/ points at a file the template does not carry', () => {
    const tree = buildProjectTree([{ root: SRC_DIR, prefix: 'src' }]);
    const unresolved = findUnresolvedSpecifiers(tree, loadVirtualAliasMap(TSCONFIG_PATH));

    assert.deepEqual(
      unresolved,
      [],
      'specifier(s) into a bounded context the template does not ship — the packager must leave ' +
        `them out of the copy or prune them from the composition files:\n${unresolved.join('\n')}`,
    );
  });
});

/** Template trees `catalyst add identity` copies (`templateTrees` of `identity` in `generator/domain/config.ts`). */
const IDENTITY_TREES = ['identity', 'tools'];

describe('every specifier of the application template overlaid with the identity package resolves', () => {
  it('identity and tools bring no import into a bounded context nobody installs', () => {
    const layers = [
      { root: SRC_DIR, prefix: 'src' },
      ...IDENTITY_TREES.map((member) => ({
        root: path.join(PACKAGES_DIR, member, 'src'),
        prefix: 'src',
      })),
    ];
    const tree = buildProjectTree(layers);
    const unresolved = findUnresolvedSpecifiers(tree, loadVirtualAliasMap(TSCONFIG_PATH));

    assert.deepEqual(
      unresolved,
      [],
      `the identity overlay carries specifier(s) that resolve to no file:\n${unresolved.join('\n')}`,
    );
  });
});

// ── T-163 follow-up A: the fixture BC (blueprint/fixture/, design D8: "exists only to prove
// framework capabilities ... nothing depends on it") must never reach a scaffolded app, exactly
// like AuthorizationCodeModule/IamModule/OAuthModule/.../ToolsModule above (`cleanAppModule()`
// in `application.mjs`) ────────────────────────────────────────────────────────────────────────
describe('the scaffold carries no reference to the fixture BC (D8)', () => {
  it('app.module.ts imports no FixtureModule and lists none in @Module({ imports })', () => {
    const content = fs.readFileSync(path.join(SRC_DIR, 'app.module.ts'), 'utf8');
    assert.ok(
      !content.includes('FixtureModule'),
      'app.module.ts must not import or register FixtureModule — the fixture BC is a ' +
        'framework-capability demo (design D8) with no business logic, never meant to ship ' +
        'in a scaffolded app',
    );
    assert.ok(
      !content.includes('@api/fixture'),
      'app.module.ts must carry no @api/fixture specifier',
    );
  });
});

// ── package fragments: no tsconfig of their own, so a hand-built specifier is the only risk ────

/** Every `.ts` file under `dir`, recursively — the package fragments carry no `dist`/`node_modules`. */
function collectTsFiles(dir, accumulator) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(absolutePath, accumulator);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      accumulator.push(absolutePath);
    }
  }
}

describe('every relative specifier in the package fragments (iam/o-auth/hub/authorization-code/queue-manager) carries its explicit suffix', () => {
  it('no ./ or ../ specifier under packages/cli/src/templates/backend/packages/** is missing an extension', () => {
    const files = [];
    collectTsFiles(PACKAGES_DIR, files);

    // Measured against the real trees: every relative specifier they carry already ends in
    // `.js` — no asset extension (`.json`, `.css`, …) is imported by a relative path anywhere
    // in this subtree. So "has an extension" and "has the explicit ESM suffix" coincide here;
    // this assertion does not need to special-case a legitimate non-`.js` relative import
    // because none exists.
    const violations = [];
    for (const file of files) {
      const specifiers = extractSpecifiers(fs.readFileSync(file, 'utf8'));
      for (const specifier of specifiers) {
        const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
        if (!isRelative || path.extname(specifier) !== '') continue;
        violations.push(`${path.relative(PACKAGES_DIR, file)} -> ${specifier}`);
      }
    }

    assert.deepEqual(
      violations,
      [],
      'relative specifier(s) missing their explicit ESM suffix in a package fragment — these ' +
        'trees have no tsconfig.json of their own for the esm:specifiers codemod to resolve ' +
        `aliases against, so a packager call site that writes literal import text is the only ` +
        `place this can regress:\n${violations.join('\n')}`,
    );
  });
});

// ── supplier-portal packages: one overlay per package ──────────────────────────────────────────

/**
 * Prerequisites of each supplier-portal package in install order (the banner table of the
 * `package-installer-cli` spec), beside `identity`. An overlay holds the application, the
 * identity members, the prerequisite trees and the package itself, never a package that lists
 * it as a prerequisite, so a base package importing its consumer fails here.
 */
const SUPPLIER_PORTAL_PREREQUISITES = {
  common: [],
  'storage-account': [],
  automation: [],
  fiscal: ['common'],
  'sap-integration': ['queue-manager'],
  'business-partner-portal': [
    'queue-manager',
    'common',
    'storage-account',
    'automation',
    'fiscal',
    'sap-integration',
  ],
};

// A framework solution is never in the CLI mirror: its layer is read from the tree the packager
// publishes for its own repository.
const SOLUTION_BACKEND_DIRS = {
  'business-partner-portal': path.join(
    await publishSolutionTree('business-partner-portal'),
    'backend',
    'packages',
  ),
};

function packageLayer(packageFolder) {
  const root = path.join(SOLUTION_BACKEND_DIRS[packageFolder] ?? PACKAGES_DIR, packageFolder, 'src');
  assert.ok(
    fs.existsSync(root),
    `the backend package tree ${path.relative(REPO_ROOT, root)} does not exist: publish it with ` +
      '`node scripts/packager/publish.mjs`',
  );
  return { root, prefix: 'src' };
}

function overlayLayers(packageFolders) {
  return [
    { root: SRC_DIR, prefix: 'src' },
    ...IDENTITY_TREES.map((member) => packageLayer(member)),
    ...packageFolders.map((folder) => packageLayer(folder)),
  ];
}

describe('every specifier of the application template overlaid with one supplier-portal package resolves', () => {
  for (const [packageFolder, prerequisites] of Object.entries(SUPPLIER_PORTAL_PREREQUISITES)) {
    it(`${packageFolder} resolves without the packages that depend on it`, () => {
      const tree = buildProjectTree(overlayLayers([...prerequisites, packageFolder]));
      const unresolved = findUnresolvedSpecifiers(tree, loadVirtualAliasMap(TSCONFIG_PATH));

      assert.deepEqual(
        unresolved,
        [],
        `the ${packageFolder} overlay carries specifier(s) that resolve to no file:\n${unresolved.join('\n')}`,
      );
    });
  }

  it('the full supplier-portal overlay (identity, queue-manager and the six packages) resolves', () => {
    const folders = ['queue-manager', ...Object.keys(SUPPLIER_PORTAL_PREREQUISITES)];
    const tree = buildProjectTree(overlayLayers(folders));
    const unresolved = findUnresolvedSpecifiers(tree, loadVirtualAliasMap(TSCONFIG_PATH));

    assert.deepEqual(
      unresolved,
      [],
      `the full overlay carries specifier(s) that resolve to no file:\n${unresolved.join('\n')}`,
    );
  });
});

// ── HR-BRIDGES-003 (E3): a base package never imports its consumer ─────────────────────────────

const REFERENCE_BRIDGES_DIR = path.join(REPO_ROOT, 'backend', 'src', '@bridges');

function specifiersStartingWith(directory, forbiddenPrefix) {
  if (!fs.existsSync(directory)) return [];
  const files = [];
  collectTsFiles(directory, files);
  const offences = [];
  for (const file of files) {
    for (const specifier of extractSpecifiers(fs.readFileSync(file, 'utf8'))) {
      if (specifier === forbiddenPrefix || specifier.startsWith(`${forbiddenPrefix}/`)) {
        offences.push(`${path.relative(REPO_ROOT, file)} -> ${specifier}`);
      }
    }
  }
  return offences;
}

describe('the reference backend keeps supplier-side adapters out of the base bridges (HR-BRIDGES-003, E3)', () => {
  it('no file under @bridges/{fiscal,sap-integration} imports @bridges/business-partner-portal', () => {
    const offences = ['fiscal', 'sap-integration'].flatMap((bc) =>
      specifiersStartingWith(path.join(REFERENCE_BRIDGES_DIR, bc), '@bridges/business-partner-portal'),
    );

    assert.deepEqual(
      offences,
      [],
      `a base package must not import the portal, which it can be installed without:\n${offences.join('\n')}`,
    );
  });
});

const QUEUE_MANAGER_APP_DIR = path.join(PACKAGES_DIR, 'queue-manager', 'src', '@app', 'queue-manager');

describe('the queue-manager package ships a registry that provides every token its ports declare', () => {
  it('each QUEUE_*_TOKEN of queue-registry.token.ts has a provider in queue-registry.providers.ts', () => {
    const tokens = [
      ...fs
        .readFileSync(path.join(QUEUE_MANAGER_APP_DIR, 'domain', 'ports', 'queue-registry.token.ts'), 'utf8')
        .matchAll(/^export const (QUEUE_\w+_TOKEN)\b/gm),
    ].map((match) => match[1]);
    const registry = fs.readFileSync(path.join(QUEUE_MANAGER_APP_DIR, 'queue-registry.providers.ts'), 'utf8');

    assert.ok(tokens.length > 0, 'queue-registry.token.ts declares no QUEUE_*_TOKEN');
    assert.deepEqual(
      tokens.filter((token) => !registry.includes(`provide: ${token}`)),
      [],
      'a token with no provider fails the dependency injection of the backend at boot',
    );
  });
});

describe('the queue-manager package ships its registry exactly as the reference backend holds it', () => {
  const REFERENCE_APP_DIR = path.join(REPO_ROOT, 'backend', 'src', '@app', 'queue-manager');

  it('queue-registry.providers.ts is byte-identical to the reference and imports no @config/bullmq file', () => {
    const shipped = fs.readFileSync(path.join(QUEUE_MANAGER_APP_DIR, 'queue-registry.providers.ts'), 'utf8');
    const reference = fs.readFileSync(path.join(REFERENCE_APP_DIR, 'queue-registry.providers.ts'), 'utf8');

    assert.equal(shipped, reference, 'the packager rewrote the registry of queue-manager');
    assert.ok(!shipped.includes('@config/bullmq'), 'the registry imports a queue constant of a bounded context');
  });

  it('ships the registry spec, which depends only on the framework declaration', () => {
    const spec = path.join(QUEUE_MANAGER_APP_DIR, 'domain', 'ports', 'queue-registry.spec.ts');

    assert.ok(fs.existsSync(spec), 'queue-registry.spec.ts was dropped from the package');
    assert.ok(!fs.readFileSync(spec, 'utf8').includes('@config/bullmq'));
  });
});
