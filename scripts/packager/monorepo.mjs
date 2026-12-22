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
import { cleanPublish, cleanSourceDirectory, copyToCLI, mirrorPath } from './lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/monorepo';
const MOBILE_CLI_DEST = 'packages/cli/src/templates/mobile/monorepo';

// ── Reusable functions ──────────────────────────────────────

async function copyMonorepo() {
  const files = await fg(
    [
      // `.backlog/config.yml` only: statuses, labels, DoD defaults and the `onStatusChange`
      // callback are generic; the tasks under `.backlog/tasks/` belong to this repository.
      '.backlog/config.yml',
      '.claude/**',
      // Only the workflows a project needs as they are travel; the rest test the packages of this
      // repository. They ship byte-equal, so they must stay generic: no path only this repository has.
      // The graph workflow refreshes the `board:graph` holder `catalyst new` creates.
      '.github/workflows/backlog-graph.yml',
      // The catalog check validates business rules, processes and the manual on every pull request.
      '.github/workflows/business-rules-check.yml',
      // The drift check fails a pull request that changes a `*.schema.ts` without its migration.
      '.github/workflows/schema-drift-check.yml',
      '.husky/**',
      '.vscode/**',
      'blueprint/harness-rules-index.json',
      'blueprint/harness-rules/**',
      'docs/**',
      'openspec/config.yaml',
      // pnpm patches of dependencies: the copied `pnpm-workspace.yaml` points at them through
      // `patchedDependencies`, so a scaffold without the files would fail `pnpm install`.
      'patches/**',
      'scripts/_catalog-runtime/**',
      // The dispatcher ships with the harness it belongs to: `.claude/**` already carries the
      // `catalyst-backlog` skill, the task block of the hook and the Task Gate that describe it.
      'scripts/backlog/**',
      'scripts/business-rules/**',
      'scripts/catalyst/**',
      'scripts/harness-rules/**',
      // The backend `prebuild` and `start:dev` call `manual:compile`, so the compiler must travel with it.
      'scripts/manual/**',
      'scripts/processes/**',
      // `pnpm worktree:prune`: the Worktree Gate in the shipped `CLAUDE.md` points at it.
      'scripts/worktree/**',
      // The Worktree Gate in the shipped `CLAUDE.md` and the shipped dispatcher (`slots.ts`) both
      // run it to link the gitignored `backend/.keys` and `backend/.env` into a new worktree.
      'scripts/worktree-link.sh',
      // `pnpm dev` runs `tsx scripts/dev.ts`, which gives each worktree its own port pair derived
      // from `frontend/angular.json` (`dev-ports.ts`). Its test file stays in this repository.
      'scripts/dev.ts',
      'scripts/dev-ports.ts',
      '.gitignore',
      '.mcp.json',
      '.npmrc',
      '.prettierrc',
      'CLAUDE.md',
      'commitlint.config.js',
      'package.json',
      'pnpm-workspace.yaml',
    ],
    {
      dot: true,
      // `.claude/worktrees/**`: the Worktree Gate creates git worktrees there, and each one
      // installs its OWN node_modules. Globbing them pulls hundreds of thousands of files into
      // `publish/` (measured: 17 GB and still climbing before the run was killed). They are
      // per-developer workspaces, so they must never reach the scaffold either way.
      //
      // `.claude/.cache/**`: gitignored session state written by hooks (`br-injected.json`). A
      // checkout that ran a hook mirrors it, CI does not, and the mirror drift check fails.
      //
      // `.husky/_/**`: `husky install` output, kept out of git by its own gitignore, which the
      // mirror stores undotted and so would no longer hide it.
      //
      // `docs/business-rules/INDEX.md`: derived from the `blueprint/*/business-rules/*.md` the PROJECT
      // holds, and the template ships none of them. `catalyst new` and `catalyst add` generate it
      // (and the machine index) in the project, outside the scaffold commit.
      ignore: [
        '.claude/.cache/**',
        '.claude/settings.local.json',
        '.claude/worktrees/**',
        '.husky/_/**',
        'docs/business-rules/INDEX.md',
      ],
    },
  );

  for (const file of files) {
    await fse.copy(file, `${PUBLISH}/${mirrorPath(file)}`);
  }
  console.log(`✓ Copied ${files.length} monorepo files`);
}

/**
 * A new project starts with an empty team roster. This repository's own `.backlog/team.yaml` names
 * its real developers (a name and an email each), so it must never be copied: written here, not
 * globbed, and byte-deterministic so the drift check stays meaningful.
 */
function writeEmptyTeamRoster() {
  fs.mkdirSync(`${PUBLISH}/.backlog`, { recursive: true });
  fs.writeFileSync(`${PUBLISH}/.backlog/team.yaml`, 'developers: []\n', 'utf8');
  console.log('✓ Wrote the empty team roster');
}

/**
 * The scaffold's direnv file only loads `.env`. This repository's own `.envrc` is gitignored and
 * per-developer, so copying it made the mirror depend on a file CI never has and the CLI build
 * (which copies only what git does not ignore) dropped it: written here, byte-deterministic.
 */
function writeEnvrc() {
  fs.writeFileSync(`${PUBLISH}/.envrc`, 'dotenv\n', 'utf8');
  console.log('✓ Wrote .envrc');
}

function createDirectories() {
  fs.mkdirSync(`${PUBLISH}/blueprint`, { recursive: true });
  fs.openSync(`${PUBLISH}/blueprint/.gitkeep`, 'w');
  console.log('✓ Created blueprint placeholder directory');
}

/**
 * Sentinel value replacing every wall-clock `generatedAt`/`- Generado:` stamp in the copied
 * catalog artifacts below. Fixed, not `new Date(0)` computed at copy time, so two packager runs
 * over the same source tree stay byte-identical (the determinism the drift check depends on).
 */
const GENERATED_TIMESTAMP_SENTINEL = '1970-01-01T00:00:00.000Z';

/**
 * Normalize the wall-clock generation timestamp embedded in the copied harness-rules artifacts.
 *
 * `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md` are copied verbatim by
 * `copyMonorepo()`, but `hr:generate` stamps each with a `generatedAt` / `- Generado:` value taken
 * from `Date.now()` at the moment it last ran — unrelated to any semantic change in the source
 * `blueprint/harness-rules/*.md` catalog. Left un-normalized, the drift check
 * (`cli-template-drift-check.yml`) would report drift on this change's OWN commit whenever an
 * unrelated PR's `hr:generate` run landed after this mirror's last regeneration — exactly what
 * happened once already (see `openspec/changes/consolidate-cli-into-monorepo/tasks.md`, group 9).
 * The drift check compares whole directories via `git status --porcelain`, where filtering one line
 * inside one file is not an option — normalizing the value at copy time is.
 *
 * The business-rules index is not copied at all: the project that holds the rules generates it.
 */
function normalizeGeneratedTimestamps() {
  const jsonPath = `${PUBLISH}/blueprint/harness-rules-index.json`;
  const index = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  index.generatedAt = GENERATED_TIMESTAMP_SENTINEL;
  fs.writeFileSync(jsonPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');

  const mdPath = `${PUBLISH}/docs/harness-rules/INDEX.md`;
  const content = fs.readFileSync(mdPath, 'utf8');
  const normalized = content.replace(
    /^- Generado: `[^`]*`$/m,
    `- Generado: \`${GENERATED_TIMESTAMP_SENTINEL}\``,
  );
  fs.writeFileSync(mdPath, normalized, 'utf8');

  console.log('✓ Normalized generated-catalog timestamps (harness-rules)');
}

/**
 * Drop the ignore line of the assistant contract suite's results: the suite is this repository's
 * evaluation tool and does not ship (`test/load/results/` stays, as it always has).
 */
/**
 * Removes the gitleaks block of the emitted pre-commit hook, from its `# >>> gitleaks` marker to
 * `# <<< gitleaks`. The block stays in this repository only: a scaffolded app ships no
 * `.gitleaksignore`, and the package templates carry fake keys in tests and a seed that gitleaks
 * flags, so the hook would block the commit that ends a conflicted `catalyst add` or `upgrade`.
 */
function stripGitleaksHook() {
  const file = `${PUBLISH}/${mirrorPath('.husky/pre-commit')}`;
  const content = fs.readFileSync(file, 'utf8');
  const stripped = content.replace(/\n# >>> gitleaks[\s\S]*?# <<< gitleaks\n/, '');
  if (stripped === content) throw new Error(`No gitleaks block found in ${file}`);
  fs.writeFileSync(file, stripped, 'utf8');
  console.log('✓ Stripped the gitleaks block of the pre-commit hook');
}

function stripAssistantContractIgnore() {
  const file = `${PUBLISH}/${mirrorPath('.gitignore')}`;
  const content = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, content.replace(/^backend\/test\/assistant-contract\/results\/\n/m, ''), 'utf8');
  console.log('✓ Stripped the assistant-contract ignore line');
}

/**
 * @param {string} publishDir
 * @param {{ mobile?: boolean }} [options] `mobile` keeps the scripts of the mobile workspace: the
 *   base template (the default) has none, and `buildMobileMonorepo` emits the version with them.
 */
export async function editPackageJson(publishDir = PUBLISH, { mobile = false } = {}) {
  const pkg = await fse.readJson(`${publishDir}/package.json`);

  // Only the packager itself uses this one, and the packager does not travel. `fast-glob` is NOT
  // in this list: the copied `scripts/` tree imports it (`_catalog-runtime`, `harness-rules` and
  // `business-rules` all do), so a scaffolded app needs it declared. It used to be stripped while
  // `scripts/business-rules/**` already shipped and already imported it — resolving only by
  // accident, through `shamefully-hoist=true` plus some other package's transitive dependency.
  delete pkg.devDependencies['fs-extra'];
  // `ts-morph` is NOT stripped either: `scripts/manual/compile.ts` reads the navigation tree with it.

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

  // Scripts pointing at `scripts/` subtrees `copyMonorepo()` does not copy — the release
  // orchestration, the worktree helper, the theme tooling, the one-shot `esm-specifiers` codemod
  // (`scripts/esm-specifiers/README.md`: built for this migration, explicitly not a general
  // codemod facility, not wired into any hook) and the packager's own suite, all of them this
  // repository's machinery rather than a scaffolded app's. The `hr:*` scripts, `test:catalog`
  // and `test:catalyst-regen` are deliberately NOT here: their subtrees (`scripts/harness-rules/**`,
  // `scripts/_catalog-runtime/**`, `scripts/catalyst/**`) now ship, so a scaffolded app can run them.
  // `test:contracts` (`scripts/contracts/**`) IS here on purpose: it pins this reference app's own
  // impersonation feature (a hardcoded backend error-class directory and a "must be exactly seven"
  // assertion) against its own i18n catalog — not a generic contract a scaffolded app could reuse.
  //
  // Found by `monorepo-script-paths.test.mjs`, which resolves every emitted script's referenced
  // path against the template tree instead of relying on this list staying in sync by hand — keep
  // that test as the source of truth; this list only needs to satisfy it.
  delete pkg.scripts['esm:specifiers'];
  delete pkg.scripts['release'];
  delete pkg.scripts['test:bump-version'];
  delete pkg.scripts['test:contracts'];
  delete pkg.scripts['test:esm-specifiers'];
  delete pkg.scripts['test:packager'];
  delete pkg.scripts['theme:adapt'];
  delete pkg.scripts['test:dev-ports'];

  // A project without `mobile/` gets none of its scripts. With it, `test:theme` stays: its glob
  // finds the theme tests of `MOBILE_ONLY_FILES` (drift, contrast, styles).
  if (!mobile) {
    delete pkg.scripts['test:theme'];
    delete pkg.scripts['theme:mobile'];
    for (const name of Object.keys(pkg.scripts)) {
      if (name.startsWith('mobile:')) delete pkg.scripts[name];
    }
  }

  await fse.writeJson(`${publishDir}/package.json`, pkg, { spaces: 2 });
  console.log('✓ Edited package.json');
}

/** @param {{ mobile?: boolean }} [options] See `editPackageJson`. */
export async function editPnpmWorkspace(publishDir = PUBLISH, { mobile = false } = {}) {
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
  const withoutPackages = workspace
    .split('\n')
    .filter((line) => {
      const listEntry = line.match(/^[ \t]*-[ \t]*(.+?)[ \t]*$/);
      if (!listEntry) return true;
      const value = listEntry[1].replace(/^["']|["']$/g, '');
      return !value.startsWith('packages/') && (mobile || !/^mobile(\/|$)/.test(value));
    })
    .join('\n')
    .replace(/^[ \t]*# --- Peer singleton:.*\n(?:[ \t]*#.*\n)*/m, '');
  const withoutMobileOverrides = mobile
    ? withoutPackages
    : withoutPackages
        // The Capacitor overrides (comment and entries) belong to `mobile/`, which a scaffolded app
        // without it does not have: the override would pin a plugin it never installs.
        .replace(/^[ \t]*# @aparajita\/capacitor-secure-storage.*\n(?:[ \t]*#.*\n)*/m, '')
        .replace(/^[ \t]*["']?@aparajita\/capacitor-secure-storage>.*\n/gm, '')
        // Same reason: only @capacitor/cli brings plist.
        .replace(/^[ \t]*# GHSA-rwwr-mcmf-whxp.*\n(?:[ \t]*#.*\n)*?[ \t]*["']?plist@3["']?:.*\n/m, '');
  const edited = withoutMobileOverrides
    // Same reason: a scaffolded app has no packages/cli directory and no
    // openspec/changes/consolidate-cli-into-monorepo to point at.
    .replace(/^[ \t]*# --- packages\/cli is deliberately NOT listed here.*\n(?:[ \t]*#.*\n)*/m, '');

  await fse.writeFile(workspacePath, edited, 'utf8');
  console.log('✓ Edited pnpm-workspace.yaml');
}

/**
 * `.claude/**` and `CLAUDE.md` are copied whole, so the `catalyst-mobile` skill would ship with its
 * registry row, and `CLAUDE.md` with its index entry, its stack row and its pointer to
 * `mobile/CLAUDE.md`. A scaffolded app has no `mobile/` workspace.
 */
export async function removeMobileHarness(publishDir = PUBLISH) {
  await fse.remove(`${publishDir}/.claude/skills/catalyst-mobile`);

  const registryPath = `${publishDir}/.claude/skills/REGISTRY.md`;
  const registry = await fse.readFile(registryPath, 'utf8');
  await fse.writeFile(registryPath, registry.replace(/^\| `catalyst-mobile`.*\n/m, ''), 'utf8');

  const claudeMdPath = `${publishDir}/CLAUDE.md`;
  const claudeMd = await fse.readFile(claudeMdPath, 'utf8');
  const withoutMobile = claudeMd
    .replace(/\|skills\/catalyst-mobile:\{[^}]*\}/, '')
    .replace(/; working in `mobile\/` → read `mobile\/CLAUDE\.md`/, '')
    .replace(/^\| Mobile .*\n/m, '');
  await fse.writeFile(claudeMdPath, withoutMobile, 'utf8');

  console.log('✓ Removed the catalyst-mobile skill');
}

// ── Mobile version ──────────────────────────────────────────

/**
 * What exists only in a project with the mobile application: its skill, the dev server script, and
 * the palette generator with the theme tests that `mobile/README.md` promises (drift, contrast,
 * styles). The other tests of `scripts/theme/` check the repository's own tooling and stay here.
 */
export const MOBILE_ONLY_FILES = [
  '.claude/skills/catalyst-mobile/**',
  'scripts/mobile-dev.ts',
  'scripts/theme/color.ts',
  'scripts/theme/mobile-palettes.ts',
  'scripts/theme/mobile-palettes.drift.test.ts',
  'scripts/theme/mobile-contrast.test.ts',
  'scripts/theme/mobile-styles.test.ts',
];

/** Root files that exist in both versions and differ only by the mobile removal `removeMobileHarness` makes. */
const SHARED_ROOT_FILES = ['package.json', 'pnpm-workspace.yaml', 'CLAUDE.md', '.claude/skills/REGISTRY.md'];

/**
 * Writes the root files of a project with mobile: the four shared files as the base template would
 * have them but without the mobile removal, plus `MOBILE_ONLY_FILES`. `catalyst new --mobile`
 * copies this tree over the base one, so nothing else belongs here.
 *
 * @param {{ publishDir?: string, sourceRoot?: string }} [options]
 */
export async function buildMobileMonorepo({ publishDir = PUBLISH, sourceRoot = '.' } = {}) {
  const files = [];
  for (const pattern of [...SHARED_ROOT_FILES, ...MOBILE_ONLY_FILES]) {
    const matched = await fg(pattern, { cwd: sourceRoot, dot: true });
    if (matched.length === 0) {
      throw new Error(`Packager regression: "${pattern}" matched nothing under "${sourceRoot}"; the mobile root files are incomplete.`);
    }
    files.push(...matched);
  }
  for (const file of files) {
    await fse.copy(path.join(sourceRoot, file), `${publishDir}/${mirrorPath(file)}`);
  }
  await editPackageJson(publishDir, { mobile: true });
  await editPnpmWorkspace(publishDir, { mobile: true });
  console.log(`✓ Wrote ${files.length} mobile root files`);
}

// `.husky/**` is copied verbatim by `copyMonorepo()`, and only the gitleaks block is stripped
// (`stripGitleaksHook()`): every other block in the emitted pre-commit hook is executable in a
// scaffolded app. The harness-rules `run_catalog` call and the
// barrel-lint block used to be stripped here because they invoked `hr:*` scripts the template did not
// ship; both the scripts and the runtime they need travel now, so there is nothing left to strip.
// `monorepo-mirror-artifacts.test.mjs` asserts all three catalog blocks survive.

// ── Execute pipeline ────────────────────────────────────────

// Only when invoked directly: importing this file (the spec next to it does) must not publish.
const invokedDirectly =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  cleanSourceDirectory();
  await copyMonorepo();
  createDirectories();
  writeEmptyTeamRoster();
  writeEnvrc();
  normalizeGeneratedTimestamps();
  stripAssistantContractIgnore();
  stripGitleaksHook();
  await editPackageJson();
  await editPnpmWorkspace();
  await removeMobileHarness();
  await copyToCLI(PUBLISH, CLI_DEST);
  cleanPublish(PUBLISH);

  await buildMobileMonorepo();
  await copyToCLI(PUBLISH, MOBILE_CLI_DEST);
  cleanPublish(PUBLISH);

  console.log('\n🏁 Monorepo template published successfully');
}
