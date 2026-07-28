/**
 * check-peer-singleton.ts — verifies the defining property of the core-back consolidation.
 *
 * `packages/core-back` declares its shared dependencies as `peerDependencies`. The whole point of
 * bringing it into this workspace (change `consolidate-core-back-into-monorepo`) is that ONE
 * install now satisfies both sides, so every such peer resolves to ONE physical file — whether
 * resolution starts from the backend or from the package's own `dist`.
 *
 * Two physical copies is not a cosmetic duplication: it produces two distinct CLASSES at runtime.
 * That is what previously broke `nest start` (`TS2345`, two declarations of `ConfigService`'s
 * private `internalConfig`) and NestJS dependency injection in e2e.
 *
 * Usage:
 *   pnpm test:peer-singleton      # runs the unit tests, which include the real-tree assertion
 *   node --import tsx scripts/check-peer-singleton.ts    # human-readable report
 *
 * Classification:
 *   SHARED                       both sides resolve to the same absolute path — the goal
 *   DUPLICATED                   both sides resolve, to DIFFERENT files — FAILS the check
 *   NOT-RESOLVABLE-FROM-CONSUMER the backend cannot resolve it at all — REPORTED, does not fail
 *
 * Why the third class does not fail: five peers (`exif-reader`, `lodash`, `sharp`, `uuid`,
 * `uuid-validate`) are declared as peers by core-back but never declared by the backend, and
 * `.npmrc`'s `auto-install-peers=true` installs them inside the package. They have no singleton
 * requirement — they are plain dependencies wearing a peer label. Reclassifying them is an
 * explicit non-goal of the consolidation change and is tracked separately (design.md, Open
 * Questions). Failing on them here would make the check red for a reason it is not measuring.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// ── Types ─────────────────────────────────────────────────────────────────────

const RESOLUTION = {
  SHARED: 'SHARED',
  DUPLICATED: 'DUPLICATED',
  NOT_RESOLVABLE_FROM_CONSUMER: 'NOT-RESOLVABLE-FROM-CONSUMER',
} as const;

export type ResolutionStatus = (typeof RESOLUTION)[keyof typeof RESOLUTION];

export interface PeerResolution {
  peer: string;
  status: ResolutionStatus;
  /** Absolute realpath resolved from the consumer side, or null when unresolvable. */
  fromConsumer: string | null;
  /** Absolute realpath resolved from the package side, or null when unresolvable. */
  fromPackage: string | null;
}

/** The two directories resolution starts from. */
export interface ResolutionSides {
  /** Directory inside the consumer, e.g. `<repo>/backend/src`. */
  consumerDir: string;
  /** Directory inside the package's build output, e.g. `<repo>/packages/core-back/dist`. */
  packageDir: string;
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

/** Renders a human-readable report. Pure: takes results, returns a string. */
export function formatReport(results: PeerResolution[], repoRoot: string): string {
  const relative = (absolute: string | null): string =>
    absolute === null ? '(unresolved)' : path.relative(repoRoot, absolute);

  const shared = results.filter((result) => result.status === RESOLUTION.SHARED);
  const duplicated = duplicatedPeers(results);
  const unresolvable = unresolvablePeers(results);

  const lines: string[] = [];

  lines.push(`Peers declared by packages/core-back: ${results.length}`);
  lines.push('');

  for (const result of results) {
    lines.push(`  [${result.status}] ${result.peer}`);

    if (result.status === RESOLUTION.DUPLICATED) {
      lines.push(`      from backend:   ${relative(result.fromConsumer)}`);
      lines.push(`      from core-back: ${relative(result.fromPackage)}`);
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
        `(${unresolvable.map((result) => result.peer).join(', ')}) are a PRE-EXISTING gap, ` +
        `separately tracked: they are declared as peers by core-back but never declared by the ` +
        `backend, and have no singleton requirement. They do NOT fail this check.`,
    );
  }

  if (duplicated.length > 0) {
    lines.push('');
    lines.push(
      `FAIL — ${duplicated.length} peer(s) resolve to two physical copies. Two copies means two ` +
        `runtime classes, which is what the consolidation exists to prevent. Usual cause: a ` +
        `version-range skew between backend/package.json and packages/core-back/package.json ` +
        `forks pnpm's peer hash. Align the ranges (or pin via the pnpm-workspace.yaml overrides ` +
        `block) and re-run pnpm install.`,
    );
  }

  return lines.join('\n');
}

// ── Filesystem-backed helpers ─────────────────────────────────────────────────

/** Reads the peer names declared by `packages/core-back`. */
export function declaredPeers(repoRoot: string): string[] {
  const packageJsonPath = path.join(repoRoot, 'packages', 'core-back', 'package.json');
  const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
    peerDependencies?: Record<string, string>;
  };

  return Object.keys(parsed.peerDependencies ?? {}).sort();
}

/**
 * Resolves `specifier` starting from `fromDir`, returning the absolute realpath or null.
 *
 * Falls back to `<specifier>/package.json` because a few packages expose no default entry point
 * that Node can resolve (types-only or `exports`-restricted). Resolving the manifest still proves
 * WHICH physical copy the specifier binds to, which is the only thing this check measures.
 */
export function resolveFrom(specifier: string, fromDir: string): string | null {
  // `createRequire` needs a FILE path; the file need not exist.
  const requireFrom = createRequire(path.join(fromDir, '__peer-singleton-probe__.js'));

  try {
    return fs.realpathSync(requireFrom.resolve(specifier));
  } catch {
    // Fall through to the manifest probe.
  }

  try {
    return fs.realpathSync(requireFrom.resolve(`${specifier}/package.json`));
  } catch {
    return null;
  }
}

/** Default resolution sides for this repository. */
export function resolutionSides(repoRoot: string): ResolutionSides {
  return {
    consumerDir: path.join(repoRoot, 'backend', 'src'),
    packageDir: path.join(repoRoot, 'packages', 'core-back', 'dist'),
  };
}

/** Resolves every declared peer from both sides and classifies each one. */
export function checkPeerSingleton(repoRoot: string): PeerResolution[] {
  const { consumerDir, packageDir } = resolutionSides(repoRoot);

  return declaredPeers(repoRoot).map((peer) => {
    const fromConsumer = resolveFrom(peer, consumerDir);
    const fromPackage = resolveFrom(peer, packageDir);

    return {
      peer,
      status: classifyResolution(fromConsumer, fromPackage),
      fromConsumer,
      fromPackage,
    };
  });
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const repoRoot = path.resolve(import.meta.dirname, '..');
  const results = checkPeerSingleton(repoRoot);

  console.log(formatReport(results, repoRoot));

  if (duplicatedPeers(results).length > 0) {
    process.exit(1);
  }
}

// Entry point guard: only run when invoked directly, not when imported by the test runner.
const scriptPath = new URL(import.meta.url).pathname;
const callerPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (callerPath === path.resolve(scriptPath)) {
  main();
}
