/**
 * check-peer-singleton.ts — verifies the defining property of every workspace consolidation.
 *
 * A publishable `packages/*` package declares its shared dependencies as `peerDependencies`. The
 * whole point of bringing it into this workspace (`consolidate-core-back-into-monorepo`, then
 * `consolidate-core-front-into-monorepo`) is that ONE install now satisfies both sides, so every
 * such peer resolves to ONE physical file — whether resolution starts from a consumer app or
 * from the package's own `dist`. A package with several consumers is checked from each one:
 * `core-front` is consumed by `frontend` AND `mobile`, and a range skew in either forks a peer
 * without the other showing it.
 *
 * Two physical copies is not a cosmetic duplication: it produces two distinct CLASSES at runtime.
 * That is what previously broke `nest start` (`TS2345`, two declarations of `ConfigService`'s
 * private `internalConfig`) and NestJS dependency injection in e2e — before `core-back` moved in.
 *
 * Usage:
 *   pnpm test:peer-singleton      # runs the unit tests, which include the real-tree assertion
 *   node --import tsx scripts/check-peer-singleton.ts    # human-readable report, every package
 *
 * The verdict does NOT depend on how the check is launched — see `resolveFrom` for why that had
 * to be engineered rather than assumed.
 *
 * Classification (per peer, within one package's check):
 *   SHARED                       both sides resolve to the same absolute path — the goal
 *   DUPLICATED                   both sides resolve, to DIFFERENT files — FAILS the check
 *   NOT-RESOLVABLE-FROM-CONSUMER the consumer cannot resolve it at all — REPORTED, does not fail
 *
 * Why the third class does not fail, for `core-back`: five peers (`exif-reader`, `lodash`,
 * `sharp`, `uuid`, `uuid-validate`) are declared as peers by core-back but never declared by the
 * backend, so the only copies in the tree sit inside `packages/core-back/node_modules`. Either
 * they are ALSO declared as `devDependencies` of the package (installed outright), or they only
 * appear via `.npmrc`'s `auto-install-peers=true`. Either way they carry no singleton requirement.
 * Reclassifying them is an explicit non-goal, tracked separately (design.md, Open Questions).
 * `core-front`'s peers (`@angular/common`, `@angular/compiler`, `@angular/core`) are all declared
 * outright by `frontend/package.json` and `mobile/package.json`, so this class is expected to be
 * empty for it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ── Types ─────────────────────────────────────────────────────────────────────

const RESOLUTION = {
  SHARED: 'SHARED',
  DUPLICATED: 'DUPLICATED',
  NOT_RESOLVABLE_FROM_CONSUMER: 'NOT-RESOLVABLE-FROM-CONSUMER',
} as const;

export type ResolutionStatus = (typeof RESOLUTION)[keyof typeof RESOLUTION];

export interface PeerResolution {
  peer: string;
  /** The consumer app the peer was resolved from, e.g. `"mobile"`. */
  consumer: string;
  status: ResolutionStatus;
  /** Absolute realpath resolved from the consumer side, or null when unresolvable. */
  fromConsumer: string | null;
  /** Absolute realpath resolved from the package side, or null when unresolvable. */
  fromPackage: string | null;
}

/** The two directories resolution starts from. */
export interface ResolutionSides {
  /** Name of the consumer app, e.g. `"mobile"`. */
  consumer: string;
  /** Directory inside the consumer app, e.g. `<repo>/backend/src`. */
  consumerDir: string;
  /** Directory inside the package's build output, e.g. `<repo>/packages/core-back/dist`. */
  packageDir: string;
}

export interface PublishablePackage {
  /** Directory name under `packages/`, e.g. `"core-back"`. */
  slug: string;
  packageJsonPath: string;
}

export interface PackagePeerReport {
  slug: string;
  results: PeerResolution[];
}

// ── Pure-function core (unit-testable, no filesystem side effects) ────────────

/**
 * Classifies one peer from the two paths it resolved to.
 *
 * A peer the PACKAGE itself cannot resolve is reported as NOT-RESOLVABLE-FROM-CONSUMER too:
 * nothing is duplicated if nothing resolves, and this check is not the place to diagnose a
 * broken package install.
 */
export function classifyResolution(
  fromConsumer: string | null,
  fromPackage: string | null,
): ResolutionStatus {
  if (fromConsumer === null || fromPackage === null) {
    return RESOLUTION.NOT_RESOLVABLE_FROM_CONSUMER;
  }

  if (fromConsumer === fromPackage) {
    return RESOLUTION.SHARED;
  }

  return RESOLUTION.DUPLICATED;
}

/**
 * Returns the peers that FAIL the check: resolvable from both sides, to two different files.
 *
 * This is the only failing class. NOT-RESOLVABLE-FROM-CONSUMER is reported, never fatal — see
 * the file header for why.
 */
export function duplicatedPeers(results: PeerResolution[]): PeerResolution[] {
  return results.filter((result) => result.status === RESOLUTION.DUPLICATED);
}

/** Returns the peers the consumer cannot resolve — reported as a known, separately tracked gap. */
export function unresolvablePeers(results: PeerResolution[]): PeerResolution[] {
  return results.filter((result) => result.status === RESOLUTION.NOT_RESOLVABLE_FROM_CONSUMER);
}

/** Renders a human-readable report for ONE package. Pure: takes results, returns a string. */
export function formatReport(results: PeerResolution[], repoRoot: string): string {
  const relative = (absolute: string | null): string =>
    absolute === null ? '(unresolved)' : path.relative(repoRoot, absolute);

  const shared = results.filter((result) => result.status === RESOLUTION.SHARED);
  const duplicated = duplicatedPeers(results);
  const unresolvable = unresolvablePeers(results);

  const lines: string[] = [];

  lines.push(`Peers checked: ${results.length}`);
  lines.push('');

  for (const result of results) {
    lines.push(`  [${result.status}] ${result.peer} (${result.consumer})`);

    if (result.status === RESOLUTION.DUPLICATED) {
      lines.push(`      from consumer: ${relative(result.fromConsumer)}`);
      lines.push(`      from package:  ${relative(result.fromPackage)}`);
    }
  }

  lines.push('');
  lines.push(
    `SHARED: ${shared.length} · DUPLICATED: ${duplicated.length} · ` +
      `NOT-RESOLVABLE-FROM-CONSUMER: ${unresolvable.length}`,
  );

  if (unresolvable.length > 0) {
    lines.push('');
    lines.push(
      `Note — the ${unresolvable.length} not-resolvable peer(s) ` +
        `(${unresolvable.map((result) => `${result.peer} (${result.consumer})`).join(', ')}) are a PRE-EXISTING gap, ` +
        `separately tracked: they are declared as peers by the package but never declared by its ` +
        `consumer, and have no singleton requirement. They do NOT fail this check.`,
    );
  }

  if (duplicated.length > 0) {
    lines.push('');
    lines.push(
      `FAIL — ${duplicated.length} peer(s) resolve to two physical copies: ` +
        `${duplicated.map((result) => `${result.peer} (${result.consumer})`).join(', ')}. ` +
        `Two copies means two ` +
        `runtime classes, which is what the consolidation exists to prevent. Usual cause: a ` +
        `version-range skew between the consumer's package.json and the package's own ` +
        `package.json forks pnpm's peer hash. Align the ranges (or pin via the ` +
        `pnpm-workspace.yaml overrides block) and re-run pnpm install.`,
    );
  }

  return lines.join('\n');
}

// ── Filesystem-backed helpers ─────────────────────────────────────────────────

/** Directories each publishable package is consumed from, by consumer name, relative to
 * `repoRoot`.
 *
 * Not derivable from the workspace layout alone — nothing declares "core-front's consumers are
 * frontend/src and mobile/src" anywhere else — so it is spelled out here. Extend this map, not the
 * resolution logic below, whenever a publishable package joins the workspace or gains a consumer. */
const CONSUMER_DIRS_BY_SLUG: Record<string, Record<string, string>> = {
  'core-back': { backend: path.join('backend', 'src') },
  'core-front': { frontend: path.join('frontend', 'src'), mobile: path.join('mobile', 'src') },
};

/**
 * Discovers every publishable package under `packages/` (`private !== true`) that actually
 * declares at least one peer dependency, sorted by slug.
 *
 * The singleton requirement this check exists to verify only applies to a package that shares
 * something with a consumer via `peerDependencies` — that is the entire mechanism DUPLICATED and
 * SHARED classify. `packages/cli` is publishable but declares none: nothing in this workspace
 * depends on it, it is run by a person (proposal.md, "Non-Goals" — no `require()` chain from
 * anywhere in the repo makes it a consumer). It is also not a pnpm workspace member (excluded from
 * `pnpm-workspace.yaml`'s `packages:` list) but its directory still physically exists under
 * `packages/`, so the filesystem scan below still finds it — this filter is what keeps it out,
 * independent of workspace membership. Filtering on "declares peers" is a structural rule general
 * enough to cover it without naming it, exactly like the other filter here.
 */
export function publishablePackages(repoRoot: string): PublishablePackage[] {
  const packagesDir = path.join(repoRoot, 'packages');

  if (!fs.existsSync(packagesDir)) {
    return [];
  }

  return fs
    .readdirSync(packagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((slug) => ({ slug, packageJsonPath: path.join(packagesDir, slug, 'package.json') }))
    .filter(({ packageJsonPath }) => {
      if (!fs.existsSync(packageJsonPath)) {
        return false;
      }

      const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
        private?: boolean;
        peerDependencies?: Record<string, string>;
      };

      return parsed.private !== true && Object.keys(parsed.peerDependencies ?? {}).length > 0;
    });
}

/** Reads the peer names declared by `packages/<slug>/package.json`. */
export function declaredPeers(repoRoot: string, slug: string): string[] {
  const packageJsonPath = path.join(repoRoot, 'packages', slug, 'package.json');
  const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
    peerDependencies?: Record<string, string>;
  };

  return Object.keys(parsed.peerDependencies ?? {}).sort();
}

/**
 * Resolves `specifier` starting from `fromDir`, returning the absolute realpath of the package
 * DIRECTORY, or null when the walk never finds it.
 *
 * Deliberately NOT `createRequire(...).resolve(...)`. That honours `NODE_PATH`, and several
 * launchers set it: `npx tsx` exports `<repo>/node_modules/.pnpm/node_modules`, pnpm's global
 * last-resort fallback in which EVERY package in the store is reachable from anywhere. Measured
 * under it, peers the consumer genuinely cannot resolve came back SHARED and the check reported a
 * false green. A check whose verdict changes with the launcher measures the launcher, not the tree.
 *
 * So the lookup is performed by hand: the same upward `node_modules` walk Node does, minus
 * `NODE_PATH` and minus the global folders. That is exactly what the consumer app sees at runtime.
 *
 * The package directory identifies the physical copy just as well as an entry file does — under
 * pnpm one directory is one copy — and it sidesteps packages that expose no resolvable default
 * entry point (types-only, or restricted by `exports`).
 */
export function resolveFrom(specifier: string, fromDir: string): string | null {
  let currentDir = path.resolve(fromDir);

  for (;;) {
    // Node never uses a `node_modules` directory itself as the base of the next lookup.
    if (path.basename(currentDir) !== 'node_modules') {
      const candidateDir = path.join(currentDir, 'node_modules', specifier);

      if (fs.existsSync(path.join(candidateDir, 'package.json'))) {
        return fs.realpathSync(candidateDir);
      }
    }

    const parentDir = path.dirname(currentDir);

    if (parentDir === currentDir) {
      return null;
    }

    currentDir = parentDir;
  }
}

/**
 * Default resolution sides for one publishable package: one entry per consumer.
 *
 * Throws when `packages/<slug>/dist` is missing instead of resolving from a path that does not
 * exist: the upward walk would simply start one level higher, at the package root, and the check
 * would report a confident green over a package that was never built — measuring a directory it
 * does not name. `dist` is what the consumer actually resolves (`publishConfig.directory` or
 * `main`/`exports` point inside it), so it is the only honest starting point.
 */
export function resolutionSides(repoRoot: string, slug: string): ResolutionSides[] {
  const packageDir = path.join(repoRoot, 'packages', slug, 'dist');

  if (!fs.existsSync(packageDir)) {
    throw new Error(
      `packages/${slug}/dist does not exist, so there is nothing to measure the package side ` +
        `from. Without it the upward walk would silently start at the package root and this check ` +
        `would report green over an unbuilt package. Build it first: pnpm --filter <package> build.`,
    );
  }

  const consumerRelativeDirs = CONSUMER_DIRS_BY_SLUG[slug];

  if (consumerRelativeDirs === undefined) {
    throw new Error(
      `No consumer directory mapping for publishable package "${slug}". Add one to ` +
        `CONSUMER_DIRS_BY_SLUG in check-peer-singleton.ts — the check has nothing to resolve the ` +
        `peer against otherwise.`,
    );
  }

  return Object.entries(consumerRelativeDirs).map(([consumer, relativeDir]) => ({
    consumer,
    consumerDir: path.join(repoRoot, relativeDir),
    packageDir,
  }));
}

/** Resolves every declared peer of ONE package from each consumer and from the package, and
 * classifies each one. Rows come grouped by consumer, in the order the map declares them. */
export function checkPeerSingletonForPackage(repoRoot: string, slug: string): PeerResolution[] {
  const peers = declaredPeers(repoRoot, slug);

  return resolutionSides(repoRoot, slug).flatMap(({ consumer, consumerDir, packageDir }) =>
    peers.map((peer) => {
      const fromConsumer = resolveFrom(peer, consumerDir);
      const fromPackage = resolveFrom(peer, packageDir);

      return {
        peer,
        consumer,
        status: classifyResolution(fromConsumer, fromPackage),
        fromConsumer,
        fromPackage,
      };
    }),
  );
}

/** Resolves every declared peer of every publishable workspace package, aggregated by slug. */
export function checkPeerSingleton(repoRoot: string): PackagePeerReport[] {
  return publishablePackages(repoRoot).map(({ slug }) => ({
    slug,
    results: checkPeerSingletonForPackage(repoRoot, slug),
  }));
}

/**
 * The overall verdict across every package: true the moment ANY package reports a DUPLICATED
 * peer, not just the first one checked. Extracted as its own pure function (rather than inlined
 * in `main`'s loop) so the multi-package aggregation is unit-testable against a fabricated
 * report array, without needing a real duplicated dependency in this repo's tree.
 */
export function hasAnyDuplicatedPeer(reports: PackagePeerReport[]): boolean {
  return reports.some((report) => duplicatedPeers(report.results).length > 0);
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const reports = checkPeerSingleton(repoRoot);

  for (const { slug, results } of reports) {
    console.log(`── packages/${slug} ${'─'.repeat(Math.max(0, 60 - slug.length))}`);
    console.log(formatReport(results, repoRoot));
    console.log('');
  }

  if (hasAnyDuplicatedPeer(reports)) {
    process.exit(1);
  }
}

// Entry point guard: only run when invoked directly, not when imported by the test runner.
// fileURLToPath, no `new URL(...).pathname`: the latter percent-encodes (a space in the checkout
// path becomes `%20`), so the comparison would never match and `main()` would silently never run.
const scriptPath = fileURLToPath(import.meta.url);
const callerPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (callerPath === path.resolve(scriptPath)) {
  main();
}
