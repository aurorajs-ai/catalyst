/**
 * release-helpers.ts — shared orchestration for publishing a workspace package.
 *
 * `release-core-back.ts` and `release-core-front.ts` are thin entry points over this module:
 * each resolves its own `packageDir` and calls `releasePackage(...)`. This is the extraction the
 * comment in the original `release-core-back.ts` anticipated ("Cuando llegue core-front (fase 2),
 * lo que se comparta se extrae entonces — hoy no hay segundo caso que generalizar.") — that second
 * case is `core-front`, so the logic moves here (design.md D3).
 *
 * `pnpm publish`, not `npm publish` (design.md D2): `publishConfig.directory` is an extension only
 * pnpm interprets. `npm publish` treats an unknown `publishConfig` key as a silent no-op and
 * publishes from the package root — reproducing the exact bug (dev files shipped, `dist/` missing)
 * this change exists to fix. `release-core-back.ts` used `npm` for its OTP prompt; that limitation
 * belonged to an older pnpm — `pnpm@11.14.0` (this repo's real `packageManager`) publishes natively
 * and supports OTP via prompt, QR, `--otp`, or `PNPM_CONFIG_OTP`.
 *
 * The order matters: build and test BEFORE publishing, because publishing is the one step in this
 * whole sequence that cannot be undone.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { execFileSync } from 'node:child_process';
import { computeVersion, writeVersions } from './bump-version.js';

// ── Types ─────────────────────────────────────────────────────────────────────

const BUMP_KEYWORDS = ['patch', 'minor', 'major'] as const;
type BumpKeyword = (typeof BUMP_KEYWORDS)[number];

export type BumpSelection = BumpKeyword | 'cancel';

interface PackageJson {
  name?: string;
  version?: string;
  private?: boolean;
  [key: string]: unknown;
}

/** Runs a command, given `(command, args, cwd)`. Real callers inherit stdio so OTP prompts work;
 * tests supply a spy that records calls instead of executing anything. */
export type RunFn = (command: string, args: string[], cwd: string) => void;

export interface ReleasePackageOptions {
  /** Absolute path to the monorepo root. */
  repoRoot: string;
  /** Unscoped identifier used in commit messages and the git tag, e.g. `"core-front"`. */
  slug: string;
  /** Absolute path to `packages/<slug>`. */
  packageDir: string;
  /** The command executor. Injected so tests never touch git, pnpm, or a real registry. */
  run: RunFn;
  /** Prompts for the bump type. Injected so tests never block on stdin. */
  askBumpType: (currentVersion: string) => Promise<BumpSelection>;
}

/** The menu, in the same order as the shell `select` this replaced. */
const MENU: readonly BumpSelection[] = ['patch', 'minor', 'major', 'cancel'];

// ── Pure core (testable, no effects) ──────────────────────────────────────────

/**
 * Translates what the user typed into a menu option.
 *
 * Accepts the number (1-4) or the word. Returns `null` for anything else, and the caller asks
 * again: re-prompting on an ambiguous answer is free, guessing publishes the wrong version.
 *
 * Deliberately does NOT accept an explicit `x.y.z`, although `computeVersion` understands one: a
 * typo like "2.0.0" on a package already at 3.x would publish a version that walks backwards.
 */
export function parseBumpSelection(input: string): BumpSelection | null {
  const answer = input.trim().toLowerCase();

  if (answer === '') {
    return null;
  }

  const byNumber = MENU[Number(answer) - 1];
  if (/^\d+$/.test(answer)) {
    return byNumber ?? null;
  }

  return MENU.includes(answer as BumpSelection) ? (answer as BumpSelection) : null;
}

/**
 * Refuses to continue if the package is not publishable.
 *
 * The discriminant mirrors `bump-version.ts`'s guard, inverted: there the product package list
 * MUST be `private: true`; here the package to release must NOT be. The two version lines protect
 * each other from both sides.
 */
export function assertPublishablePackage(packageJsonPath: string): void {
  const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;

  if (parsed.private === true) {
    throw new Error(
      `Refusing to publish "${parsed.name ?? packageJsonPath}": it is a private package.\n` +
        `Root, backend and frontend carry the PRODUCT version line — bumped in lockstep, tagged ` +
        `vX.Y.Z, never published. Only a package with its own library semver belongs here.`,
    );
  }

  if (typeof parsed.version !== 'string') {
    throw new Error(`"${packageJsonPath}" has no version field to bump.`);
  }
}

/**
 * Builds the tag name: `core-front-v2.0.0`.
 *
 * Deliberately NOT `vX.Y.Z`: that namespace belongs to the product line, which `bump-version.ts`
 * tags that way. Two release flows sharing one tag namespace would collide.
 */
export function tagNameFor(packageName: string, version: string): string {
  const unscoped = packageName.replace(/^@[^/]+\//, '');

  return `${unscoped}-v${version}`;
}

// ── Effectful helpers ──────────────────────────────────────────────────────────

/** Runs a command inheriting stdio, so prompts (the OTP) work. The default `RunFn`. */
export function run(command: string, args: string[], cwd: string): void {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

/** Aborts if there are uncommitted changes: publishing must be reproducible from what is committed. */
export function assertCleanWorkingTree(repoRoot: string): void {
  const output = execFileSync('git', ['status', '--porcelain'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  const dirty = output.split('\n').filter((line) => line.trim().length > 0);

  if (dirty.length > 0) {
    throw new Error(
      `Aborting release: the working tree has uncommitted changes:\n` +
        `${dirty.map((line) => `  ${line}`).join('\n')}\n\n` +
        `Commit or stash them first — a release must be reproducible from what is committed.`,
    );
  }
}

/** Prompts for the bump type until a valid answer arrives, mirroring the old shell `select`. */
export async function askBumpType(currentVersion: string): Promise<BumpSelection> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    for (;;) {
      console.log(`\nVersión actual: ${currentVersion}`);
      console.log('Selecciona el tipo de incremento:');
      MENU.forEach((option, index) => console.log(`  ${index + 1}) ${option}`));

      const selection = parseBumpSelection(await rl.question('> '));

      if (selection !== null) {
        return selection;
      }

      console.log('Opción no válida. Escribe 1-4 o la palabra (patch, minor, major, cancel).');
    }
  } finally {
    rl.close();
  }
}

// ── Orchestration ──────────────────────────────────────────────────────────────

/**
 * Runs the full release sequence for one publishable workspace package: build → test → bump →
 * commit → tag → `pnpm publish` → push.
 *
 * `run` and `askBumpType` are required, not defaulted here, on purpose: the entry points
 * (`release-core-back.ts`, `release-core-front.ts`) pass the real ones explicitly, and tests pass
 * spies. A hidden default would make it easy for a test to forget the injection and accidentally
 * exercise the real git/pnpm/npm world.
 */
export async function releasePackage(options: ReleasePackageOptions): Promise<void> {
  const { repoRoot, slug, packageDir, run: runCommand, askBumpType: askBump } = options;
  const packageJsonPath = path.join(packageDir, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    throw new Error(`No existe "packages/${slug}/package.json".`);
  }

  assertPublishablePackage(packageJsonPath);
  assertCleanWorkingTree(repoRoot);

  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;
  const packageName = pkg.name as string;
  const currentVersion = pkg.version as string;

  const selection = await askBump(currentVersion);

  if (selection === 'cancel') {
    console.log('Cancelado. No se ha tocado nada.');
    return;
  }

  const newVersion = computeVersion(currentVersion, selection);
  const tag = tagNameFor(packageName, newVersion);

  // Construir y testear ANTES de escribir la versión: si algo falla, el árbol queda intacto.
  // Run from `packageDir` directly, never `pnpm --filter <name> ...` from `repoRoot`: `--filter`
  // requires the target to be a pnpm workspace member, and `packages/cli` deliberately is not one
  // (design.md — its dependency graph must stay isolated from core-back/core-front's peer
  // resolution). `--filter` over a non-member prints "No projects matched the filters" and exits
  // 0 having run nothing — a silent no-op release:cli would not catch. Running the script from
  // `packageDir` works the same for a workspace member (pnpm only needs the cwd to find the right
  // `package.json`) and also works outside the workspace, so core-back/core-front are unaffected.
  console.log(`\n→ Construyendo ${packageName}…`);
  runCommand('pnpm', ['build'], packageDir);

  console.log(`→ Ejecutando su suite…`);
  runCommand('pnpm', ['test'], packageDir);

  console.log(`\n→ Versión: ${currentVersion} → ${newVersion}`);
  writeVersions([packageJsonPath], newVersion);

  // Run the package's own `prepack` lifecycle explicitly HERE, if it declares one, BEFORE staging
  // and committing — not left for `pnpm publish` to trigger further down. `prepack` runs
  // automatically on every `npm pack`/`pnpm publish`, and `packages/cli`'s regenerates tracked
  // files (`README.md`, `docs/*.md`, via `oclif readme --multi`) from the package.json version just
  // written above. Left to fire only during the publish step below, that rewrite would land AFTER
  // this commit is already tagged — dirtying the working tree post-tag and aborting the NEXT
  // release's `assertCleanWorkingTree()` (this happened for real: `pnpm pack --dry-run` during this
  // change's own verification left README.md/docs/* modified, reverted by hand because it was
  // untracked drift at the time). Running it here, before the commit, means the regenerated files
  // are part of the SAME commit that gets tagged; `pnpm publish`'s own automatic `prepack` still
  // runs afterward, but against an unchanged package.json version, so it reproduces the exact same
  // content and leaves nothing to dirty the tree. `core-back`/`core-front` declare no `prepack`
  // script, so this is a no-op for them.
  if (pkg.scripts?.prepack !== undefined) {
    console.log(`→ Ejecutando prepack de ${packageName}…`);
    runCommand('pnpm', ['run', 'prepack'], packageDir);
  }

  // Stage the whole package directory, not just package.json: prepack above may have modified
  // other tracked files (README.md, docs/*) that also belong in this release commit.
  runCommand('git', ['add', packageDir], repoRoot);
  runCommand('git', ['commit', '-m', `chore(${slug}): release v${newVersion}`], repoRoot);
  runCommand('git', ['tag', tag], repoRoot);

  // pnpm, no npm (design.md D2): npm ignores publishConfig.directory silently and publishes from
  // the package root, reproducing the bug this change fixes.
  // --no-git-checks: this sequence commits and tags LOCALLY, then publishes, then pushes — so
  // pnpm's "no unpushed commits" check can never be satisfied by construction, and this repo
  // releases from feature branches (not only main/master), so pnpm's branch check would also
  // reject a normal release. Of pnpm's own checks, only the clean-tree one overlaps with
  // assertCleanWorkingTree() above (redundant); the other two are incompatible with this flow.
  console.log(`\n→ Publicando con pnpm (respeta publishConfig.directory; te pedirá el OTP)…`);
  runCommand('pnpm', ['publish', '--no-git-checks'], packageDir);

  // El push va al final: hasta aquí todo es local y reversible con un reset.
  console.log(`\n→ Empujando rama y tag ${tag}…`);
  runCommand('git', ['push'], repoRoot);
  runCommand('git', ['push', 'origin', tag], repoRoot);

  console.log(`\n✓ ${packageName}@${newVersion} publicado y etiquetado como ${tag}.`);
}
