import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';

export interface DevPorts {
  backend: number;
  frontend: number;
}

const MAIN_PORTS: DevPorts = { backend: 9080, frontend: 4200 };

// Offsets are 1..99 so a worktree never lands on the main checkout's own pair (offset 0).
const OFFSET_MIN = 1;
const OFFSET_RANGE = 99;

/**
 * True when both paths resolve to the same directory on disk (same device + inode), mirroring
 * the `test -ef` comparison in scripts/worktree-link.sh. A plain string compare is not enough:
 * the same repo can be reachable under two differently-cased paths on a case-insensitive
 * filesystem (macOS default), which would misclassify the main checkout as a worktree.
 */
export function isSameDirectory(a: string, b: string): boolean {
  const statA = statSync(a);
  const statB = statSync(b);
  return statA.dev === statB.dev && statA.ino === statB.ino;
}

/**
 * Deterministic offset in [1, 99] derived from the worktree root path. Stable for the same
 * path across runs; no free-port probing and no fallback — a collision between two worktrees
 * surfaces as a visible EADDRINUSE, which is acceptable (project rule: no safety net over a
 * visible failure).
 */
export function computePortOffset(worktreeRoot: string): number {
  const hash = createHash('sha256').update(worktreeRoot).digest();
  return (hash.readUInt32BE(0) % OFFSET_RANGE) + OFFSET_MIN;
}

/**
 * Computes the dev port pair for a worktree. The main checkout (worktreeRoot and mainRoot are
 * the same directory) always gets 9080/4200; any other worktree gets 9080+N/4200+N for its own
 * deterministic offset N.
 */
export function computeDevPorts(worktreeRoot: string, mainRoot: string): DevPorts {
  if (isSameDirectory(worktreeRoot, mainRoot)) {
    return { ...MAIN_PORTS };
  }
  const offset = computePortOffset(worktreeRoot);
  return {
    backend: MAIN_PORTS.backend + offset,
    frontend: MAIN_PORTS.frontend + offset,
  };
}
