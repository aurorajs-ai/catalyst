/**
 * bump-version.ts — version-bump tooling for the Aurora Catalyst monorepo.
 *
 * Usage:
 *   pnpm release patch | minor | major | <x.y.z>
 *
 * Options:
 *   --no-git   Skip git staging, commit, and tag (useful when the working
 *              tree is not clean or when calling from CI that manages its own commits).
 *
 * Git behavior (default ON):
 *   - Aborts if there are uncommitted changes beyond the three package.json files.
 *   - Stages root/frontend/backend package.json.
 *   - Commits with message `chore(release): vX.Y.Z`.
 *   - Creates an annotated tag `vX.Y.Z`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// ── Types ─────────────────────────────────────────────────────────────────────

const BUMP_KEYWORDS = ['patch', 'minor', 'major'] as const;
type BumpKeyword = (typeof BUMP_KEYWORDS)[number];

type BumpArg = BumpKeyword | string; // string = explicit x.y.z

interface PackageJson {
  version: string;
  [key: string]: unknown;
}

// ── Pure-function core (unit-testable, no I/O side effects) ───────────────────

/**
 * Validates that `arg` is either a bump keyword or a valid `x.y.z` semver string.
 * Throws an Error with a message matching /invalid/i on failure.
 */
export function validateArg(arg: string): void {
  if (BUMP_KEYWORDS.includes(arg as BumpKeyword)) {
    return;
  }

  const semverPattern = /^\d+\.\d+\.\d+$/;
  if (semverPattern.test(arg)) {
    return;
  }

  throw new Error(
    `Invalid version argument: "${arg}". ` +
      `Expected one of: patch, minor, major, or an explicit x.y.z semver string.`,
  );
}

/**
 * Computes the next version string given the current version and a bump argument.
 *
 * @param current - the current version string (e.g. "1.2.3"). Must be strict
 *                  `x.y.z` semver when `bump` is a keyword; throws otherwise.
 * @param bump    - "patch" | "minor" | "major" | explicit "x.y.z"
 * @returns the new version string
 */
export function computeVersion(current: string, bump: BumpArg): string {
  if (!BUMP_KEYWORDS.includes(bump as BumpKeyword)) {
    // Explicit version passthrough — current is not parsed at all
    return bump;
  }

  const strictSemver = /^\d+\.\d+\.\d+$/;
  if (!strictSemver.test(current)) {
    throw new Error(
      `Malformed current version: "${current}". ` +
        `Expected a strict x.y.z semver string (e.g. "1.2.3"). ` +
        `Fix the version in the root package.json or use an explicit version argument.`,
    );
  }

  const parts = current.split('.').map(Number);
  const [major, minor, patch] = parts;

  if (bump === 'patch') {
    return `${major}.${minor}.${patch + 1}`;
  }

  if (bump === 'minor') {
    return `${major}.${minor + 1}.0`;
  }

  // major
  return `${major + 1}.0.0`;
}

/**
 * The three package.json files that carry the PRODUCT version line.
 *
 * Kept as a function rather than a constant so the guard below can assert against the exact list
 * the script will rewrite, instead of a copy that could drift from it.
 */
export function productPackagePaths(repoRoot: string): string[] {
  return [
    path.join(repoRoot, 'package.json'),
    path.join(repoRoot, 'frontend', 'package.json'),
    path.join(repoRoot, 'backend', 'package.json'),
  ];
}

/**
 * Refuses to bump anything publishable.
 *
 * This monorepo carries two independent version lines:
 *
 *   product  — root + backend + frontend, bumped in lockstep, tagged `vX.Y.Z`, NEVER published
 *   library  — `packages/core-back`, its own semver, published to npm
 *
 * They must never merge. Since `aurora-core-back` became a workspace package, adding `packages/*`
 * to the bump list is a one-line edit that looks entirely reasonable and would silently publish
 * the library carrying the product's version, breaking its semver line for every consumer.
 *
 * Discriminator: every product package declares `"private": true`; a publishable one does not.
 */
export function assertProductPackagesOnly(pkgPaths: string[]): void {
  for (const filePath of pkgPaths) {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PackageJson & {
      private?: boolean;
      name?: string;
    };

    if (parsed.private !== true) {
      throw new Error(
        `Refusing to bump "${parsed.name ?? filePath}": it is a publishable package.\n` +
          `The product version line (root + backend + frontend, tagged vX.Y.Z, never published) ` +
          `must stay separate from a library's own semver line, which is published to npm.\n` +
          `Release that package from its own directory instead.`,
      );
    }
  }
}

/**
 * Reads each package.json at the given paths, updates the `version` field to
 * `newVersion`, and writes the file back with its existing indentation and a
 * trailing newline.
 *
 * Only the `version` field is mutated; all other fields and their order are
 * preserved exactly as JSON.stringify produces them from the parsed object.
 */
export function writeVersions(pkgPaths: string[], newVersion: string): void {
  for (const filePath of pkgPaths) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as PackageJson;

    parsed.version = newVersion;

    const indent = detectIndent(raw);
    const written = JSON.stringify(parsed, null, indent) + '\n';
    fs.writeFileSync(filePath, written, 'utf8');
  }
}

// ── Formatting helpers ────────────────────────────────────────────────────────

/**
 * Detects the indentation used in a JSON string by inspecting the first
 * indented line. Falls back to 2 spaces if detection fails.
 */
function detectIndent(json: string): number {
  const match = json.match(/^(\s+)/m);
  if (!match) {
    return 2;
  }

  const spaces = match[1].replace(/\t/g, '  ').length;
  return spaces > 0 ? spaces : 2;
}

// ── Git helpers (thin wrapper; not unit-tested — smoke on throwaway branch) ───

/**
 * Runs a git subcommand with the given arguments, printing output to
 * stdout/stderr. Uses execFileSync so no shell is involved and argument
 * values are never interpreted as shell metacharacters.
 */
function git(subcommandAndArgs: string[]): void {
  execFileSync('git', subcommandAndArgs, { stdio: 'inherit' });
}

/**
 * Returns the `git status --porcelain` output as an array of lines,
 * filtering out empty lines.
 */
function gitStatusLines(): string[] {
  const output = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
  return output.split('\n').filter((line) => line.trim().length > 0);
}

/**
 * Asserts that the working tree is completely clean (no uncommitted changes at all).
 * Must be called BEFORE writing any files so that, after writeVersions, the only
 * dirty files are the three package.json that were just updated.
 *
 * Any dirty file causes an abort so the user is left with an untouched tree.
 */
function assertCleanWorkingTree(): void {
  const lines = gitStatusLines();

  if (lines.length > 0) {
    const fileList = lines.map((l) => `  ${l}`).join('\n');
    throw new Error(
      `Aborting release: the working tree has uncommitted changes:\n${fileList}\n\n` +
        `Either commit or stash these changes first, or run with --no-git to skip git handling.`,
    );
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);

  const noGit = args.includes('--no-git');
  const positionalArgs = args.filter((a) => !a.startsWith('--'));

  const bumpArg = positionalArgs[0];

  if (!bumpArg) {
    console.error(
      'Usage: pnpm release <patch|minor|major|x.y.z> [--no-git]\n' +
        '\n' +
        'Examples:\n' +
        '  pnpm release patch\n' +
        '  pnpm release 1.5.0\n' +
        '  pnpm release major --no-git',
    );
    process.exit(1);
  }

  try {
    validateArg(bumpArg);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exit(1);
  }

  const repoRoot = path.resolve(import.meta.dirname, '..');

  const pkgPaths = productPackagePaths(repoRoot);

  // Fail before touching anything if the list ever grows a publishable package.
  assertProductPackagesOnly(pkgPaths);

  // Read current version from root package.json (used when bump is a keyword)
  const rootPkg = JSON.parse(fs.readFileSync(pkgPaths[0], 'utf8')) as PackageJson;
  const currentVersion = rootPkg.version;

  const newVersion = computeVersion(currentVersion, bumpArg);

  console.log(`Bumping version: ${currentVersion} → ${newVersion}`);

  // In git mode, verify the tree is fully clean BEFORE writing any files.
  // This way a dirty tree aborts without leaving partial changes behind.
  if (!noGit) {
    assertCleanWorkingTree();
  }

  writeVersions(pkgPaths, newVersion);

  console.log('Updated:');
  for (const p of pkgPaths) {
    console.log(`  ${path.relative(repoRoot, p)}`);
  }

  if (noGit) {
    console.log('\n--no-git flag set; skipping git commit and tag.');
    return;
  }

  // Git path (tree was verified clean above, before writing)

  const tagName = `v${newVersion}`;
  const commitMessage = `chore(release): ${tagName}`;

  for (const p of pkgPaths) {
    git(['add', p]);
  }

  git(['commit', '-m', commitMessage]);
  git(['tag', tagName]);

  console.log(`\nReleased ${tagName} — commit and tag created.`);
  console.log(`Run \`git push && git push --tags\` to publish.`);
}

// Entry point guard: only run when this file is invoked directly, not when
// imported by the test runner. Uses the resolved absolute path comparison so
// that any importer whose filename ends in 'bump-version.ts' does not
// accidentally trigger main(). fileURLToPath, not `new URL(...).pathname`: the
// latter percent-encodes (a space in the checkout path becomes `%20`), which
// would silently break the comparison and main() would never run.
const scriptPath = fileURLToPath(import.meta.url);
const callerPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (callerPath === path.resolve(scriptPath)) {
  main();
}
