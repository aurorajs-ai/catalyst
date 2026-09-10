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

/**
 * Outcome of one registry-session probe.
 *
 * `diagnostic` exists so a failed probe does not collapse every possible cause into "not logged
 * in": `pnpm whoami` prints its own reason to stdout on failure (e.g. an offline corepack unable
 * to fetch the pinned pnpm), and `npm login` will not fix that — the reader needs to see the real
 * line, not just be told to log in again.
 */
export interface RegistryProbeResult {
  /** Trimmed session owner, or `null` when no session exists (or the probe itself failed). */
  username: string | null;
  /** The probed command's own explanation for the failure, when it printed one. `null` on success
   * or when nothing useful was captured. */
  diagnostic: string | null;
}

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
  /** Probes whether the registry session is valid. Injected so tests never shell out to pnpm. */
  probeAuth: (cwd: string) => RegistryProbeResult;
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

/**
 * Decides whether a `pnpm whoami` stdout capture represents a logged-in session.
 *
 * Pure and exported so this one decision — "empty (or whitespace-only) means no session" — is
 * tested directly, without a real `pnpm` process: a mutation that always returns `null`, that
 * drops the `.trim()`, or that returns the raw string unconditionally (so empty stdout would read
 * as a valid session) must each fail a test targeting this function alone.
 */
export function parseWhoamiUsername(stdout: string): string | null {
  const trimmed = stdout.trim();

  return trimmed.length > 0 ? trimmed : null;
}

/** Node attaches the child's own captured stdout to the `Error` that `execFileSync` throws on a
 * non-zero exit (as a string here, since `encoding: 'utf8'` applies to that error too). Narrows
 * `unknown` down to that shape instead of reading `.stdout` off a bare `Error`. */
function readCapturedStdout(error: unknown): string | null {
  if (!(error instanceof Error) || !('stdout' in error)) {
    return null;
  }

  const stdout = String((error as { stdout?: unknown }).stdout ?? '').trim();

  return stdout.length > 0 ? stdout : null;
}

/**
 * Probes whether `cwd` already has a valid registry session, by running `pnpm whoami` there.
 * Never throws — a failed probe is a normal "not logged in" outcome, not an exceptional one — and
 * always returns a `username`/`diagnostic` pair rather than swallowing the failure. The default
 * probe for `ensureRegistryAuth`.
 *
 * `pnpm whoami` prints its failure reason to STDOUT, not stderr, on a non-zero exit (e.g.
 * `[ERR_PNPM_WHOAMI_UNAUTHORIZED] You must be logged in to use whoami` — but also, say, a message
 * about corepack failing to fetch the pinned pnpm while offline). That line is the difference
 * between "not logged in" (which `npm login` fixes) and something else entirely (which it does
 * not), so it is captured as `diagnostic` instead of discarded.
 */
export function probeRegistryAuth(cwd: string): RegistryProbeResult {
  try {
    const output = execFileSync('pnpm', ['whoami'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });

    return { username: parseWhoamiUsername(output), diagnostic: null };
  } catch (error) {
    return { username: null, diagnostic: readCapturedStdout(error) };
  }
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

/** Builds the "could not establish a session" error, appending the probe's own diagnostic line
 * when one was captured — so the reader learns the real reason instead of being told to retry a
 * fix (`npm login`) that will not help when the actual cause is something else (offline corepack,
 * a registry outage). Shared by both places `ensureRegistryAuth` gives up: `npm login` itself
 * failing, and the session still missing after it ran. */
function throwAuthFailure(diagnostic: string | null): never {
  const hint =
    'No se pudo establecer una sesión en el registro. Ejecuta `npm login` a mano y reinténtalo.';

  throw new Error(
    diagnostic !== null ? `${hint}\n\nMotivo reportado por el registro: ${diagnostic}` : hint,
  );
}

/**
 * Pre-flight guard: makes sure the registry session is valid BEFORE anything is built, bumped,
 * committed, or tagged. Probes with `probeAuth`; if no session exists, opens `npm login` and
 * probes again. Throws when the session is still missing — never swallows that failure, because
 * a release that reaches this point is about to start staging local changes.
 *
 * Synchronous, not `async`: every dependency it calls (`probeAuth`, `RunFn`) is itself
 * synchronous by design — an `async` signature here would advertise a suspension point that does
 * not exist.
 *
 * `npm login` itself failing (Ctrl-C, an abandoned browser flow, no TTY) throws straight out of
 * the inherited-stdio `runCommand` call — caught here so that failure still reaches the reader
 * through the same message as a normal "still no session" outcome, instead of a raw
 * `Error: Command failed: npm login`.
 *
 * Coverage limit, stated honestly: `pnpm whoami` is a READ. A token that can read but cannot
 * write (2FA on writes, a read-only token) still passes this guard and only fails later, at
 * `pnpm publish` — this guard catches "no session at all", not "this session can publish".
 */
export function ensureRegistryAuth(
  cwd: string,
  runCommand: RunFn,
  probeAuth: (cwd: string) => RegistryProbeResult,
): string {
  const existing = probeAuth(cwd);

  if (existing.username !== null) {
    console.log(`→ Sesión de registro válida: ${existing.username}`);
    return existing.username;
  }

  console.log('→ No hay sesión activa en el registro. Abriendo `npm login`…');

  try {
    runCommand('npm', ['login'], cwd);
  } catch {
    throwAuthFailure(existing.diagnostic);
  }

  const afterLogin = probeAuth(cwd);

  if (afterLogin.username !== null) {
    console.log(`→ Sesión establecida: ${afterLogin.username}`);
    return afterLogin.username;
  }

  throwAuthFailure(afterLogin.diagnostic);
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
 * `run`, `askBumpType`, and `probeAuth` are required, not defaulted here, on purpose: the entry
 * points (`release-core-back.ts`, `release-core-front.ts`) pass the real ones explicitly, and
 * tests pass spies. A hidden default would make it easy for a test to forget the injection and
 * accidentally exercise the real git/pnpm/npm world.
 */
export async function releasePackage(options: ReleasePackageOptions): Promise<void> {
  const { repoRoot, slug, packageDir, run: runCommand, askBumpType: askBump, probeAuth } = options;
  const packageJsonPath = path.join(packageDir, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    throw new Error(`No existe "packages/${slug}/package.json".`);
  }

  assertPublishablePackage(packageJsonPath);
  assertCleanWorkingTree(repoRoot);

  // Probe from `packageDir`, never `repoRoot`: `pnpm publish` runs from `packageDir` further
  // down, so the probe must resolve its registry config from the same directory the publish
  // will. A probe that asks a different directory than the publish is a probe that can disagree
  // with it.
  ensureRegistryAuth(packageDir, runCommand, probeAuth);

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
