/**
 * close.ts — the dispatch close: mechanical scope check per lane, the happy-path planner, and the
 * runner-driven executor that saves work before ever releasing a slot.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Dispatch close ordering", "Failure path
 * preserves work before blocking", "Retry reuses the same branch and prior context"; and
 * `specs/headless-harness-execution/spec.md` — "Security paths never dispatch to the local lane"
 * (the close-time re-check against the real diff, design.md decision (j): checked once before
 * launch against DECLARED files in `guards.ts`, and again here against the REAL diff).
 *
 * Two layers, deliberately separate (design.md — Component design, `close` row):
 *
 *   - `planClose(input)` is a PURE function: given a fully-known outcome (success, or a failure
 *     with its real push result already known), it returns the ordered steps to take. No side
 *     effects, no filesystem, no process — this is what `close.test.ts` asserts orderings against
 *     directly.
 *   - `executeClose(plan, runners, context)` WALKS a plan, invoking the caller's injected runners.
 *     When a mechanical step (scope-check/format-lint-test/reviewer/ac-check/open-pr) reports
 *     failure — or when the given plan starts directly at `save-work` (a session-level failure:
 *     needs-guidance, timeout, budget exhaustion, crash — the worker never got to run any
 *     mechanical step at all) — it diverts: calls the `saveWork` runner for the REAL push result,
 *     then calls `planClose` again internally (single source of truth for the block-vs-keep-slot
 *     decision and the terminal-attempt flag) to resolve the tail, and executes that tail through
 *     the matching runners. This is why the WIP commit always precedes the slot release in the
 *     recorded call order, never the reverse (design.md decision (k)).
 */
import { resolveTestCommand, SECURITY_PATH_PATTERNS, taskBaseBranch } from './guards.js';
import {
  ACCEPTANCE_CRITERIA_HEADING,
  DEFINITION_OF_DONE_HEADING,
  findOwnedDefinitionOfDone,
  findUncheckedAcceptanceCriteria,
  findUnownedUncheckedDefinitionOfDone,
  parseChecklistItems,
  parseFilesToTouch,
  parseParentId,
  parseTaskStatus,
  parseTaskTitle,
  parseTestCommand,
} from './task-view.js';
import { DEFAULT_DISPATCH_LIMITS, LANE, TASK_STATUS, type Lane, type Task } from './types.js';

// ── Mechanical scope check (design.md decision (i)) ────────────────────────────

/**
 * Forbidden for the frontier lane's close-time re-check. A frontier orchestrator legitimately
 * discovers files a task could not predict (design.md decision (i)), so — unlike the local lane —
 * it is NOT checked against a declared-files allowlist, only against this list: the generator, the
 * harness's own permission surface, and the dispatcher's lane profiles. Security paths are NOT
 * here — they are a LOCAL-lane rule (`SECURITY_PATH_PATTERNS`, applied in the branch below); a
 * frontier orchestrator running the full harness may legitimately touch auth code.
 *
 * `.backlog/` IS here. The check used to strip it from the diff instead, on the theory that a slot
 * never touches its own board copy — but nothing enforced that theory, and a worker that did write
 * there rewrote the very acceptance criteria the close judges the attempt against, invisibly. The
 * board is dispatcher state, reachable only through `worker-edit.ts`; a change to it in the slot is
 * a violation on both lanes.
 *
 * `.claude/hooks/` and `.claude/scripts/` are here because the harness EXECUTES them inside the
 * slot: the project's `PostToolUse` hook runs `$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts`
 * after every Write/Edit, and `CLAUDE_PROJECT_DIR` is the slot the worker is writing to — so a hook
 * it writes there runs as the worker on its very next edit, past every permission rule. The lane
 * settings deny the writes; this is the second mechanism, over the real diff.
 *
 * `scripts/backlog/` is the WHOLE dispatcher, not just its `lanes/` profiles: the guards that
 * admitted the task, this close, and the `worker-edit.ts` wrapper that is the worker's only board
 * channel all live there. An attempt that edits any of them edits its own examiner — and a dispatched
 * change to the dispatcher is a job for an interactive session, where a person reads the diff.
 *
 * `package.json`, `pnpm-lock.yaml` and `node_modules/` are here for the same reason on BOTH lanes:
 * they define the ENVIRONMENT this close then runs its Prettier, its barrels lint and the task's
 * own test command in. A rewritten `test` script or lockfile is code the dispatcher executes
 * moments later. The cost is deliberate and documented (README, `catalyst-backlog`): a task that
 * must add a dependency cannot be dispatched — that change belongs in an interactive session.
 */
export const FORBIDDEN_PATHS: readonly string[] = [
  'packages/cli/',
  '.claude/settings.json',
  // The local overlay is the same surface as the file above — hooks and permissions — and it is
  // NOT caught by that pattern: `.claude/settings.local.json` does not contain
  // `.claude/settings.json` as a substring. It is also the file Claude Code reads LAST, so a rule
  // written there outranks the one it overlays.
  '.claude/settings.local.json',
  '.claude/hooks/',
  '.claude/scripts/',
  '.husky/',
  'scripts/backlog/',
  '.backlog/',
  'package.json',
  'pnpm-lock.yaml',
  'node_modules/',
];

/**
 * Forbidden on both lanes by BASENAME rather than as a substring. `CLAUDE.md` is the instruction
 * file every later reader treats as law — the next dispatched worker on this slot included — and it
 * lives at the root of the repo and of every scope, so there is no directory prefix to match. A
 * substring pattern would also swallow unrelated names that merely contain it (`claude.mdx`), which
 * is why the match is on the file name itself.
 */
export const FORBIDDEN_BASENAMES: readonly string[] = ['CLAUDE.md'];

/**
 * Forbidden for the LOCAL lane, on top of `FORBIDDEN_PATHS`: everything that RUNS during the close
 * or governs what the worker may do. The lane settings deny writes to these paths already, but a
 * permission rule is one mechanism and this is the second: a rule that silently fails to match
 * would otherwise let a `tier:minor` executor write `.husky/pre-commit` and have the dispatcher's
 * own `git commit` execute it moments later.
 *
 * Matched as substrings (like `FORBIDDEN_PATHS`), so `scripts/` also catches `backend/src/scripts/`
 * — and `package.json` in the shared list catches `backend/package.json`. Deliberately wide: the
 * local lane takes `tier:minor` product fixes only; nothing it legitimately does lives under any of
 * these.
 */
export const LOCAL_FORBIDDEN_PATHS: readonly string[] = [
  ...FORBIDDEN_PATHS,
  '.claude/',
  'scripts/',
  '.git/',
];

export interface CheckScopeInput {
  lane: Lane;
  changedFiles: readonly string[];
  declaredFiles: readonly string[];
}

export interface ScopeCheckResult {
  ok: boolean;
  violatingFiles: string[];
}

function matchesAnyPattern(file: string, patterns: readonly string[]): boolean {
  const lowerFile = file.toLowerCase();
  return patterns.some((pattern) => lowerFile.includes(pattern.toLowerCase()));
}

/** `FORBIDDEN_BASENAMES` over one path — the file NAME, so `backend/CLAUDE.md` is a hit too. */
function matchesForbiddenBasename(file: string): boolean {
  const basename = file.slice(file.lastIndexOf('/') + 1).toLowerCase();
  return FORBIDDEN_BASENAMES.some((forbidden) => forbidden.toLowerCase() === basename);
}

/** The two forbidden-path mechanisms as one question: a substring pattern, or a forbidden basename. */
function isForbidden(file: string, patterns: readonly string[]): boolean {
  return matchesAnyPattern(file, patterns) || matchesForbiddenBasename(file);
}

const SIBLING_TEST_SUFFIX = /\.(spec|test)\.[cm]?[jt]sx?$/;

/**
 * Whether a declared entry covers a changed file. Three shapes, all of them things a person writing
 * "Files to touch" actually means:
 *
 *   - an exact path — the literal case;
 *   - an entry ending in `/` — the whole subtree under it ("this module is mine");
 *   - the sibling `.spec.ts`/`.test.ts` of a declared source file — TDD is mandatory for a
 *     dispatched task, so declaring `x.service.ts` and then failing the scope check for writing
 *     `x.service.spec.ts` would punish the executor for obeying the harness.
 */
function isDeclared(file: string, declaredFiles: readonly string[]): boolean {
  return declaredFiles.some((declared) => {
    if (declared === file) {
      return true;
    }
    if (declared.endsWith('/')) {
      return file.startsWith(declared);
    }
    return (
      SIBLING_TEST_SUFFIX.test(file) &&
      file.replace(SIBLING_TEST_SUFFIX, '') === declared.replace(/\.[cm]?[jt]sx?$/, '')
    );
  });
}

/**
 * Local: every changed file must have been declared before launch, AND none may match a security
 * path (the close-time half of the double check — the pre-launch half is `guards.ts`'s
 * `checkSecurityPathOnLocal`, over DECLARED files only) or a `LOCAL_FORBIDDEN_PATHS` entry. Being
 * declared is not enough for the second list: a task may not authorise itself into the harness's
 * own machinery — `.backlog/` included, since declaring the board would authorise a worker to edit
 * the criteria it is judged against.
 *
 * Frontier: no allowlist (see `FORBIDDEN_PATHS`'s doc comment) — only the forbidden-paths list.
 */
export function checkScope(input: CheckScopeInput): ScopeCheckResult {
  if (input.lane === LANE.LOCAL) {
    const undeclared = input.changedFiles.filter((file) => !isDeclared(file, input.declaredFiles));
    const forbidden = input.changedFiles.filter((file) =>
      isForbidden(file, [...SECURITY_PATH_PATTERNS, ...LOCAL_FORBIDDEN_PATHS]),
    );
    const violatingFiles = Array.from(new Set([...undeclared, ...forbidden]));
    return { ok: violatingFiles.length === 0, violatingFiles };
  }

  const violatingFiles = input.changedFiles.filter((file) => isForbidden(file, FORBIDDEN_PATHS));
  return { ok: violatingFiles.length === 0, violatingFiles };
}

// ── Base ref: the one answer to "what does this task branch off, and merge back into?" ────

/**
 * The BRANCH a task's work merges back into: `main` normally, the parent's branch for a subtask
 * (design.md decision (e) — the parent integrates to `main` with one PR, so `main` never holds half
 * a decomposed change). This is the name `gh pr create --base` takes, which is why it is not the
 * remote-tracking form below.
 *
 * Delegates to `guards.ts`'s `taskBaseBranch` — the ONE place this naming convention lives, per
 * AU-14 (2026-09-08). This function used to compute `task/<parentId>` on its own, and `slots.ts`'s
 * branch resolution used to compute its OWN answer independently; AU-4.1 measured the two silently
 * disagreeing on a subtask whose parent branch was not yet pushed (`slots.ts` fell back to
 * `origin/main`, this function kept assuming `task/<parentId>` regardless), producing a
 * `scope-check-failed` diffing against a ref dispatch never created. `guards.ts`'s pre-launch guard
 * (`checkParentBranchOnRemote`) now refuses that dispatch before a slot is ever taken, so this
 * function no longer needs to check the remote itself — by the time a close runs, the branch is
 * guaranteed to exist — but it MUST keep consulting the same naming function `slots.ts` does, so the
 * two can never diverge again.
 */
export function resolveBaseBranch(task: Task): string {
  return taskBaseBranch(task);
}

/**
 * The REF the work is measured against and branched from: `origin/<base branch>`. Remote-tracking,
 * not local: a reusable slot's local `main` is whatever the last `git fetch` left behind and can be
 * days stale, which would diff the attempt against the wrong base and branch new work off it.
 * A subtask still measures against its PARENT's branch — diffing a child against `main` would
 * report every file the parent already changed as this child's scope violation.
 */
export function resolveBaseRef(task: Task): string {
  return `origin/${resolveBaseBranch(task)}`;
}

// ── Scope check over the REAL diff ─────────────────────────────────────────────

export interface RunScopeCheckInput {
  lane: Lane;
  declaredFiles: readonly string[];
  /** From `resolveBaseRef` — `main`, or the parent's branch for a subtask. */
  base: string;
  /** Runs `git` in the slot and returns its stdout; injected so this never needs a real repo. */
  runGit: (args: string[]) => string;
}

/** `XY<space><path>` — the two status columns, a separator, then the path, all the way to the NUL. */
const PORCELAIN_ENTRY = /^(..) (.+)$/s;

/** A rename or a copy is the one entry shape that carries a SECOND path (its source) after it. */
const PORCELAIN_HAS_SOURCE_PATH = /^[RC]|^.[RC]/;

/**
 * Every path `git status --porcelain -z --untracked-files=all` reports as dirty, untracked files
 * included.
 *
 * `-z` rather than the default line format, because that format is lossy on exactly the paths this
 * check exists to catch: a filename with a space, a quote or a newline comes back quoted and
 * C-escaped, so the string compared against the task's declared allowlist is not the path on disk.
 * With `-z` each entry is terminated by a NUL and nothing is escaped.
 *
 * A rename/copy is ONE entry followed by a SECOND NUL-terminated field holding its SOURCE path
 * (measured: `R  new name.txt\0old.txt\0`). Only the new path is a file the attempt produced, so
 * the source field is consumed and dropped — left in, it read as a phantom changed file that the
 * task never declared and the scope check duly failed on.
 */
function parsePorcelainPaths(output: string): string[] {
  const fields = output.split('\0');
  const paths: string[] = [];
  for (let index = 0; index < fields.length; index += 1) {
    const match = PORCELAIN_ENTRY.exec(fields[index]);
    if (!match) {
      continue;
    }
    paths.push(match[2]);
    if (PORCELAIN_HAS_SOURCE_PATH.test(match[1])) {
      index += 1;
    }
  }
  return paths.filter(Boolean);
}

/**
 * Runs the close's mechanical scope verification against the slot's real changes and feeds them to
 * `checkScope`. Two git reads, unioned, because either one alone leaves a hole:
 *
 *   - `git diff --name-only <base>...HEAD` covers what the attempt COMMITTED. Three dots, not two:
 *     `...` compares against the merge base, so commits that landed on `base` after the branch
 *     started are not reported as this task's changes.
 *   - `git status --porcelain --untracked-files=all` covers what it did NOT commit. The executor is
 *     explicitly forbidden from invoking `git` at all (the lane's deny list blocks it), so a normal
 *     successful attempt leaves everything in the working tree — checking HEAD alone would let a
 *     scope violation through by simply not committing it, and an untracked new file never appears
 *     in a `git diff` under any flags.
 *
 * A `git` failure fails the check rather than passing it: an unverifiable diff is exactly the case
 * design.md decision (i) refuses to trust ("the 4-bit probe produced scope creep while reporting
 * success").
 */
export interface CollectChangedFilesInput {
  base: string;
  runGit: (args: string[]) => string;
}

/**
 * Every repo-relative path this attempt produced: what it COMMITTED (`<base>...HEAD`) plus what it
 * left dirty or untracked. Exported because the mechanical triad scopes its Prettier and barrels
 * runs to exactly this set — running them repo-wide fails every attempt on someone else's diff.
 * Throws on a git failure; the callers turn that into a mechanical failure with the reason.
 */
export function collectChangedFiles(input: CollectChangedFilesInput): string[] {
  const committed = input
    .runGit(['diff', '--name-only', `${input.base}...HEAD`])
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const dirty = parsePorcelainPaths(
    input.runGit(['status', '--porcelain', '-z', '--untracked-files=all']),
  );
  return [...new Set([...committed, ...dirty])];
}

export function runScopeCheck(input: RunScopeCheckInput): MechanicalStepResult {
  let changedFiles: string[];
  try {
    changedFiles = collectChangedFiles({ base: input.base, runGit: input.runGit });
  } catch (error) {
    return {
      ok: false,
      reason: 'scope-check-failed',
      question: `git no se pudo ejecutar: ${String(error)}`,
    };
  }

  const result = checkScope({ lane: input.lane, changedFiles, declaredFiles: input.declaredFiles });
  if (!result.ok) {
    return {
      ok: false,
      reason: 'scope-check-failed',
      question: `Ficheros fuera del alcance declarado: ${result.violatingFiles.join(', ')}`,
    };
  }

  // AU-8 point 6: stronger than the check above, and run only once it has already passed — no
  // point spending a git call proving a second thing when the first one already fails the close.
  return checkBranchDiffForBacklogFiles(input.base, input.runGit);
}

/**
 * AU-8 point 6, corrected 2026-09-08 — the branch's own COMMITTED HISTORY may not CHANGE any
 * `.backlog/` file, whether or not this attempt declared one.
 *
 * The ORIGINAL reading of this check asked a different, unsatisfiable question: it read the
 * branch's committed TREE (`git ls-tree -r --name-only HEAD`) for any `.backlog/` entry AT ALL.
 * Every task branch is created from `origin/main`, and `.backlog/` is tracked on `main`, so EVERY
 * branch's tree carries the whole board whether the branch ever touched it or not — that reading
 * rejected every close. The apparent escape, having the dispatcher delete `.backlog/` from the
 * branch at creation time, is worse: the branch would then hold FEWER files than its merge-base,
 * and merging it would DELETE the board from `main`.
 *
 * Git only conflicts when BOTH sides changed the SAME file. A `.backlog/` file the branch inherited
 * from its base and never touched causes no conflict when `main` moves again — `main`'s own commit
 * is the only side that changed it. A `.backlog/` file the branch itself modified conflicts with
 * EVERY board-sync commit that lands on `main` afterwards, and those land constantly
 * (`maintenance.ts` commits `.backlog/**` on nearly every reconciler pass): measured incident, a
 * person had to reset one such branch to its merge-base by hand. So the question is "did the
 * branch's history change it", answered with a pathspec-scoped
 * `git diff --name-only <base>...HEAD -- .backlog` — never the tree, and never the plain
 * `changedFiles` union `checkScope` above already cleared (a scoped diff against the very same
 * `<base>...HEAD` range git already knows how to walk, rather than a second filter pass in JS).
 *
 * `checkScope`'s own `FORBIDDEN_PATHS` entry for `.backlog/` already refuses a `.backlog/` change
 * that is part of THIS ATTEMPT's own diff or dirty tree, on both lanes — this function's value is
 * what that check cannot see: a `.backlog/` commit an EARLIER attempt on this SAME branch left
 * behind. The worker itself cannot write `.backlog/` directly — both lane settings deny it outright
 * — so a file changed there can only have arrived through the dispatcher's own commit machinery
 * landing on the task branch during a previous attempt; that is how it gets there at all.
 *
 * `base` is whatever the caller already resolved with `resolveBaseBranch`/`resolveBaseRef`
 * (`guards.ts`'s `taskBaseBranch` — the naming half of `resolveTaskBase`, the ONE function that
 * answers "what does this task branch off of": `task/<parentId>` for a subtask, `main` otherwise).
 * This function does not resolve it a second time — comparing a subtask against `main` directly
 * would report every commit its PARENT branch already carries as this child's own violation, which
 * is exactly the two-answers defect AU-4.1 measured for the PR base branch.
 */
function checkBranchDiffForBacklogFiles(
  base: string,
  runGit: (args: string[]) => string,
): MechanicalStepResult {
  let boardFiles: string[];
  try {
    boardFiles = runGit(['diff', '--name-only', `${base}...HEAD`, '--', '.backlog'])
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (error) {
    return {
      ok: false,
      reason: 'scope-check-failed',
      question: `git no se pudo ejecutar: ${String(error)}`,
    };
  }

  if (boardFiles.length === 0) {
    return { ok: true };
  }
  return {
    ok: false,
    reason: 'scope-check-failed',
    question:
      `La rama modifica ficheros de .backlog/ frente a su base (${base}), lo que entra en ` +
      `conflicto con cada commit de sincronización del tablero en main: ${boardFiles.join(', ')}`,
  };
}

// ── mirror-regen: keeping the CLI scaffold mirror in step with the attempt ────

/**
 * Where the packager WRITES. `scripts/packager/publish.mjs` mirrors `backend/`, `frontend/` and the
 * monorepo root into these three directories, and `.github/workflows/cli-template-drift-check.yml`
 * fails a PR whose committed mirror no longer matches its sources.
 *
 * Measured defect (PR #96, dispatched task AU-3): the attempt edited `backend/src/@app/iam/**` and
 * `frontend/src/app/domains/admin/apps/iam/**`, both mirrored roots, and the PR failed that gate.
 * The worker could not fix it — `packages/cli/` is in `FORBIDDEN_PATHS`, correctly: the generator is
 * not a dispatched worker's business — and no close step regenerated the mirror either, so ANY
 * dispatched task touching a mirrored root could never pass CI on its own. This step closes that.
 */
const MIRROR_OUTPUT_PREFIX = 'packages/cli/src/templates/';

/**
 * The packager's own output root, subtracted from the mirrored-root list. The drift-check filter
 * does not list it today — but if it ever did, a mirror file appearing in the diff would make this
 * step regenerate on its own output, so the subtraction is what keeps "changed a SOURCE root" the
 * question being asked.
 */
const MIRROR_OUTPUT_ROOT = 'packages/cli';

/**
 * `paths:` followed by its quoted list. Deliberately the SAME shape
 * `scripts/packager/drift-check-paths.test.mjs` parses with — that test fails when a
 * `copyMonorepo()` glob is missing from this list, which is precisely why the workflow is read at
 * runtime here instead of the dispatcher keeping a second, silently divergent copy of the roots.
 */
const WORKFLOW_PATHS_BLOCK = /paths:\n((?:[ \t]*-[ \t]*'[^']*'\n?)+)/;

/** A `/**`-suffixed glob is a subtree; anything else is one exact path. */
const SUBTREE_GLOB_SUFFIX = '/**';

/**
 * The source roots the packager mirrors, read off the drift-check workflow's `paths:` filter.
 * Returns `[]` when the workflow carries no parseable list — the caller treats that as "unknown",
 * not as "nothing", since an unverifiable answer here is the same class of problem
 * `runScopeCheck` refuses to trust.
 */
export function parseMirroredRoots(workflowYaml: string): string[] {
  const block = WORKFLOW_PATHS_BLOCK.exec(workflowYaml);
  if (!block) {
    return [];
  }
  return [...block[1].matchAll(/'([^']+)'/g)]
    .map((match) => match[1])
    .filter((root) => root !== MIRROR_OUTPUT_ROOT && !root.startsWith(`${MIRROR_OUTPUT_ROOT}/`));
}

/**
 * Whether this attempt changed anything the packager reads. A `backend/**`-shaped root matches its
 * whole subtree; every other entry (`package.json`, `openspec/config.yaml`, `.prettierrc`) is an
 * EXACT path — the packager copies that one file and no other, so matching it as a prefix would
 * regenerate the whole mirror over an unrelated `backend-tools/package.json.bak`.
 */
export function touchesMirroredRoot(
  changedFiles: readonly string[],
  roots: readonly string[],
): boolean {
  const matches = (file: string, root: string): boolean => {
    if (!root.endsWith(SUBTREE_GLOB_SUFFIX)) {
      return file === root;
    }
    const directory = `${root.slice(0, -SUBTREE_GLOB_SUFFIX.length)}/`;
    return file.startsWith(directory);
  };
  return changedFiles.some((file) => roots.some((root) => matches(file, root)));
}

export interface RunMirrorRegenInput {
  /** From `resolveBaseRef` — the same base the scope check and the triad measure against. */
  base: string;
  /** Runs `git` in the slot; throws carry the child's stderr (the caller folds it in). */
  runGit: (args: string[]) => string;
  /**
   * `.github/workflows/cli-template-drift-check.yml` as it stands IN THE SLOT, or `null` when the
   * repo has none. A generated project is the `null` case: `copyMonorepo()` ships
   * `scripts/backlog/**` but neither `.github/**` nor `scripts/packager/**`, so there is no mirror
   * to keep there and no gate to satisfy.
   */
  driftCheckWorkflow: string | null;
  /** Runs `node scripts/packager/publish.mjs` in the slot; throws on failure. */
  runPackager: () => void;
}

export interface MirrorRegenResult extends MechanicalStepResult {
  /** Whether the packager actually ran, as opposed to the step finding nothing to do. */
  regenerated: boolean;
  /** The mirror paths the regen left in the working tree, for the log. */
  mirrorFiles: string[];
}

/** A factory, not a shared constant: every caller gets its own `mirrorFiles` array to hold. */
const mirrorRegenSkipped = (): MirrorRegenResult => ({
  ok: true,
  regenerated: false,
  mirrorFiles: [],
});

const mirrorRegenFailure = (question: string): MirrorRegenResult => ({
  ok: false,
  reason: 'mirror-regen-failed',
  question,
  regenerated: false,
  mirrorFiles: [],
});

/**
 * Regenerates the CLI scaffold mirror when — and only when — the attempt touched a root the
 * packager reads. The regen's output lands in the working tree and is picked up by the `git add -A`
 * `open-pr` already runs, so the mirror travels in the attempt's own commit and its PR passes the
 * drift gate.
 *
 * It is NOT unconditional: `publish.mjs` is a repo-wide copy of `backend/`, `frontend/` and half the
 * root, and running it on an attempt that changed a `cliter/*.aurora.yaml` and nothing else would
 * spend that cost — and put a several-thousand-file mirror diff in front of the reviewer — for no
 * reason at all.
 *
 * The scope check's silence about `packages/cli/src/templates/**` is the STEP ORDER, not a hole in
 * `FORBIDDEN_PATHS`: `scope-check` already returned its verdict over the pre-regen file set, so a
 * mirror path the WORKER wrote by hand is still a violation, and this dispatcher-owned output
 * simply arrives after the judging is done.
 */
export function runMirrorRegen(input: RunMirrorRegenInput): MirrorRegenResult {
  if (input.driftCheckWorkflow === null) {
    return mirrorRegenSkipped();
  }

  const roots = parseMirroredRoots(input.driftCheckWorkflow);
  if (roots.length === 0) {
    return mirrorRegenFailure(
      'cli-template-drift-check.yml existe pero no se pudo leer su lista paths:, así que no se sabe qué raíces ' +
        'espeja el packager. Sin esa lista el espejo no se puede regenerar con criterio.',
    );
  }

  let changedFiles: string[];
  try {
    changedFiles = collectChangedFiles({ base: input.base, runGit: input.runGit });
  } catch (error) {
    return mirrorRegenFailure(`git no se pudo ejecutar: ${String(error)}`);
  }

  if (!touchesMirroredRoot(changedFiles, roots)) {
    return mirrorRegenSkipped();
  }

  try {
    input.runPackager();
  } catch (error) {
    return mirrorRegenFailure(
      `el packager falló al regenerar el espejo del scaffold: ${String(error)}`,
    );
  }

  // Re-read AFTER the regen: the mirror files it just wrote are part of this attempt's diff from
  // here on — the reviewer reads them, and `open-pr`'s `git add -A` commits them.
  let afterRegen: string[];
  try {
    afterRegen = collectChangedFiles({ base: input.base, runGit: input.runGit });
  } catch (error) {
    return mirrorRegenFailure(`git no se pudo ejecutar tras regenerar el espejo: ${String(error)}`);
  }

  const mirrorFiles = afterRegen.filter((file) => file.startsWith(MIRROR_OUTPUT_PREFIX));
  return { ok: true, regenerated: true, mirrorFiles };
}

export interface CollectAttemptDiffInput {
  base: string;
  runGit: (args: string[]) => string;
}

/**
 * The whole diff an attempt produced, for the reviewer to read: what it committed
 * (`<base>...HEAD`) plus what it left in the working tree (`diff HEAD`). Both halves matter for the
 * same reason `runScopeCheck` reads both — the executor is forbidden from running `git`, so a
 * successful attempt usually has committed nothing at all, and handing the reviewer an empty diff
 * would earn a `VERDICT: pass` on code it never saw.
 *
 * The intent-to-add FIRST is what makes the second half honest. No `git diff` under any flags
 * renders an UNTRACKED file, and on a dispatched attempt every created file is untracked — the
 * executor is forbidden from running git, so nothing ever staged them. The reviewer was handed a
 * diff with every new file silently missing and approved code it never saw. `add -N -A` registers
 * their paths in the index without their content, which is exactly what makes them appear in the
 * next `diff HEAD`.
 *
 * Side effect, deliberate and harmless: the slot's index is left carrying those intent-to-add
 * entries. Every path that continues from here (`open-pr`, the failure path's WIP auto-save) runs
 * `git add -A` over the whole tree anyway, so nothing downstream can observe the difference.
 *
 * THROWS on a git failure instead of returning a note. A note reads to the reviewer as the diff
 * itself, so "git blew up" became "there is nothing here to object to" and the attempt passed the
 * one gate meant to be adversarial. The caller turns the throw into a `reviewer-failed` step.
 */
export function collectAttemptDiff(input: CollectAttemptDiffInput): string {
  input.runGit(['add', '-N', '-A', '--', '.']);
  const parts = [input.runGit(['diff', `${input.base}...HEAD`]), input.runGit(['diff', 'HEAD'])]
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join('\n') : '(sin cambios detectables en el slot)';
}

// ── PR creation args ───────────────────────────────────────────────────────────

export interface BuildPrCreateArgsInput {
  task: Task;
  branch: string;
  attempt: number;
  title: string;
  /**
   * `backlog task view <id> --plain`, re-read right before the PR is opened. When given, the body
   * is `composePrBody`'s rich composition (AU-8 point 2); omitted keeps the legacy one-line body —
   * a caller with no board text to hand (or one not yet updated to pass it) gets exactly the same
   * behaviour this function had before `composePrBody` existed.
   */
  taskText?: string;
  /** `lanes.json`'s `attempts` cap, shown alongside the attempt number in the composed body. */
  maxAttempts?: number;
}

export interface FindOpenPrInput {
  branch: string;
  /** Runs `gh` and returns its stdout; injected so this never needs a network or a real repo. */
  runGh: (args: string[]) => string;
}

/** `gh` says this when the branch has no PR at all — the one failure that means "go create one". */
const NO_PR_FOUND = /no pull requests? found/i;

/**
 * The URL of the PR already OPEN on this branch, or `null` when there is none to reuse.
 *
 * A retry pushes to the same `task/AU-nn` branch, so `pr create` on the second attempt fails with
 * "a pull request for branch … already exists" — failing a close whose code is already on the
 * remote, with a perfectly good PR open. Asking first turns that into a reuse.
 *
 * Only "no pull requests found" counts as absence. A revoked token or a dead network is not an
 * absent PR, and swallowing it would have the close create a duplicate the moment `gh` recovered,
 * so it propagates.
 */
export function findOpenPrUrl(input: FindOpenPrInput): string | null {
  let raw: string;
  try {
    raw = input.runGh(['pr', 'view', input.branch, '--json', 'url,state']);
  } catch (error) {
    if (NO_PR_FOUND.test(String(error))) {
      return null;
    }
    throw error;
  }
  const parsed = JSON.parse(raw) as { url?: string; state?: string };
  return parsed.state === 'OPEN' && parsed.url ? parsed.url : null;
}

// ── PR body composition (AU-8 point 2) ─────────────────────────────────────────

/**
 * A `--plain` section heading followed by its dashed underline — the SAME shape
 * `task-view.ts`'s own (unexported) `SECTION_HEADING` matches. Duplicated here rather than
 * exported from there: `task-view.ts` owns the fields the dispatcher DECIDES on (status, AC/DoD,
 * the two conventions), while the description and the implementation-notes PROSE below are read
 * only for the PR body a human reads — a narrower, presentation-only concern that belongs beside
 * `buildPrCreateArgs`, not inside the board parser.
 */
const ANY_SECTION_HEADING = /^[^\S\n]*\S[^\n]*:[^\S\n]*\n-+[^\S\n]*$/m;
const DESCRIPTION_HEADING = /^Description:[^\S\n]*\n-+[^\S\n]*$/m;
const IMPLEMENTATION_NOTES_HEADING = /^(?:Implementation Notes|Notes):[^\S\n]*\n-+[^\S\n]*$/m;

/**
 * The prose under one `--plain` section heading, up to the NEXT heading (or the end of the text).
 * `null` when `headingPattern` is absent — a task that declares no description, or a worker that
 * never left any notes, is not an error here; the caller renders that as "nothing to show".
 */
function sectionProse(taskText: string, headingPattern: RegExp): string | null {
  const heading = headingPattern.exec(taskText);
  if (!heading) {
    return null;
  }
  const rest = taskText.slice(heading.index + heading[0].length);
  const nextHeading = ANY_SECTION_HEADING.exec(rest);
  const body = (nextHeading ? rest.slice(0, nextHeading.index) : rest).trim();
  return body.length > 0 ? body : null;
}

export interface ComposePrBodyInput {
  /** The composed PR title (see `buildPrTitle`), or `null` to fall back to the bare task id. */
  title: string | null;
  taskId: string;
  /** `backlog task view <id> --plain`, re-read right before the PR is opened. */
  taskText: string;
  /** The attempt this PR was opened from. */
  attempt: number;
  /** `lanes.json`'s `attempts` cap; shown alongside the attempt number when given. */
  maxAttempts?: number;
}

/**
 * Composes the close's PR body FROM the task, mechanically — no summarization beyond "read the
 * sections `task-view.ts` and this module already parse, render them under their own heading".
 * `close.test.ts` asserts this composed STRING directly; it never calls `gh`, so nothing here needs
 * a network or a real repo to verify.
 *
 * Before this existed, the body was the single line `Dispatched attempt N for <id>.` — a PR a
 * reviewer had to open the task board to understand at all. Every section here answers a question
 * that line left to a second lookup: what the task is FOR (description), what the worker actually
 * DID (implementation notes, when it left any), what it PROVED (the AC list, each with its checked
 * state — the only "evidence" this format carries structurally; nothing here fabricates a
 * per-criterion narrative the worker never wrote), and how many tries it took (attempt statistics).
 */
export function composePrBody(input: ComposePrBodyInput): string {
  const heading = buildPrTitle(input.taskId, input.title);
  const sections: string[] = [`# ${heading}`];

  const description = sectionProse(input.taskText, DESCRIPTION_HEADING);
  sections.push(`## Resumen\n\n${description ?? '(la tarea no declara descripción)'}`);

  const notes = sectionProse(input.taskText, IMPLEMENTATION_NOTES_HEADING);
  if (notes) {
    sections.push(`## Notas de implementación\n\n${notes}`);
  }

  const criteria = parseChecklistItems(input.taskText, ACCEPTANCE_CRITERIA_HEADING);
  const acBody =
    criteria.length > 0
      ? criteria.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`).join('\n')
      : '(sin criterios de aceptación declarados)';
  sections.push(`## Criterios de aceptación\n\n${acBody}`);

  const attemptLine = input.maxAttempts
    ? `Intento ${input.attempt} de ${input.maxAttempts}.`
    : `Intento ${input.attempt}.`;
  sections.push(`## Estadísticas del intento\n\n${attemptLine}`);

  return sections.join('\n\n');
}

/** The exact `gh` argv for the close's PR, with `--base` resolved by `resolveBaseBranch`. */
export function buildPrCreateArgs(input: BuildPrCreateArgsInput): string[] {
  const body = input.taskText
    ? composePrBody({
        title: input.title,
        taskId: input.task.id,
        taskText: input.taskText,
        attempt: input.attempt,
        maxAttempts: input.maxAttempts,
      })
    : `Dispatched attempt ${input.attempt} for ${input.task.id}.`;
  return [
    'pr',
    'create',
    '--base',
    resolveBaseBranch(input.task),
    '--head',
    input.branch,
    '--title',
    input.title,
    '--body',
    body,
  ];
}

// ── The WIP auto-save commit message ──────────────────────────────────────────

/**
 * The message the failure path's WIP commit uses. It stays a Conventional Commit even though the
 * dispatcher's own commits run with `--no-verify` (a slot's hooks are files the worker could have
 * just written): this is what lands on `task/AU-nn` for a person to read, and `close.test.ts` runs
 * it through the repo's real commitlint so the machine's history reads like everyone else's.
 *
 * The scope is the task id lowercased — the same casing `buildAttemptCommitMessage` uses, so both
 * dispatcher-authored commits are greppable with one pattern.
 */
export function buildWipCommitMessage(taskId: string): string {
  return `chore(${taskId.toLowerCase()}): wip dispatcher auto-save`;
}

/** The green path's commit, in the same shape and casing as the WIP auto-save above. */
export function buildAttemptCommitMessage(taskId: string, attempt: number): string {
  return `feat(${taskId.toLowerCase()}): dispatched attempt ${attempt}`;
}

/**
 * The PR title: `<id>: <task title>`. The id alone was unreadable on a list of open PRs — every
 * dispatched PR looked the same and had to be opened to find out what it was. A title that could
 * not be read back off the board falls back to the bare id rather than to a placeholder.
 */
export function buildPrTitle(taskId: string, title: string | null): string {
  const trimmed = title?.trim();
  return trimmed ? `${taskId}: ${trimmed}` : taskId;
}

// ── The mechanical triad (format, barrels lint, scoped test) ──────────────────

export interface MechanicalCheck {
  label: string;
  command: string;
  args: string[];
}

export interface PlanMechanicalChecksInput {
  /** The task's declared `Test command:` line, or `null` when it declared none. */
  testCommand: string | null;
  /** Whether the repo exposes the barrels linter (`pnpm hr:lint-barrels`). */
  lintBarrels: boolean;
  /** Repo-relative paths the attempt actually changed — `runScopeCheck`'s union of diff + status. */
  changedFiles: readonly string[];
  /**
   * Whether a repo-relative path is still on disk in the slot. A DELETED file is a changed file, and
   * both `prettier --check` and the barrels linter fail outright on a path that is not there — so a
   * legitimate deletion would fail the triad. Injected rather than read here so this stays pure.
   */
  exists: (repoRelativePath: string) => boolean;
}

export interface MechanicalPlan {
  checks: MechanicalCheck[];
  /** Set when the declared test command was refused; the triad fails with exactly this reason. */
  refusal: string | null;
  /** Changed files no workspace's Prettier covers — the caller logs them, nothing runs on them. */
  skippedPrettierFiles: string[];
}

const LINT_BARRELS_SCRIPT = 'hr:lint-barrels';

/**
 * The workspaces that actually ship Prettier, longest prefix first so `packages/core-back/` wins
 * over a shorter accidental match. `npx prettier` at the repo root exits 127 — Prettier is NOT a
 * root dependency here — so a repo-wide `npx prettier --check .` was a triad that could never pass.
 */
const PRETTIER_WORKSPACES: readonly { prefix: string; packageName: string }[] = [
  { prefix: 'packages/core-back/', packageName: '@aurorajs.dev/core-back' },
  { prefix: 'packages/core-front/', packageName: '@aurorajs.dev/core-front' },
  { prefix: 'backend/', packageName: 'aurora-back' },
  { prefix: 'frontend/', packageName: 'aurora-front' },
];

/**
 * Files under a prettier workspace that must never reach `--write`: drizzle-kit's own OUTPUT
 * (`migration.sql` and `snapshot.json`), not hand-written code. Measured (AU-6.1, first real
 * frontier dispatch): the repo's shipped `snapshot.json` files are NOT prettier-formatted
 * (`prettier --check` warns on every one, 432 KB each), so a `--write` would rewrite a tool-owned
 * artifact into a huge noise-only diff — and `migration.sql` has no inferrable parser at all.
 * Excluded from both prettier buckets entirely; still counted for the scope check like any other
 * changed file.
 */
const PRETTIER_TOOL_OWNED_PREFIXES: readonly string[] = [
  'backend/src/database/migrations/drizzle/',
];

/**
 * The roots HR-BARRELS governs (`scripts/harness-rules/lint-barrels.ts`'s `collectGoverned`).
 * Passing the linter a file outside them makes it lint code the rule was never written for; passing
 * it nothing at all makes it sweep the WHOLE repo, which is red on `main` today for pre-existing
 * violations in generated frontend code — either way the attempt gets blamed for someone else's diff.
 */
const BARRELS_GOVERNED_PREFIXES: readonly string[] = [
  'backend/src/@api/',
  'backend/src/@app/',
  'backend/src/@bridges/',
  'backend/src/@aurora/',
  'frontend/src/app/domains/admin/apps/',
];

/**
 * The ordered mechanical checks a green close must pass, cheapest first and scoped to THIS
 * attempt's changed files: Prettier per workspace that has it, the barrels linter over the governed
 * `.ts` files, then the task's own test command. Scoping is the whole point — a repo-wide run would
 * fail every attempt on pre-existing violations the task never touched, so the triad would be an
 * alarm that always fires.
 *
 * A missing test command drops the step (the caller logs the gap); a REFUSED one fails the triad,
 * because "the command is not allowed" is a real problem a person has to look at, not a gap.
 */
export function planMechanicalChecks(input: PlanMechanicalChecksInput): MechanicalPlan {
  const checks: MechanicalCheck[] = [];
  const skippedPrettierFiles: string[] = [];

  // Deleted paths drop out before anything is planned over them: neither tool can read a file that
  // is correctly gone, and reporting one as a "skipped prettier file" would misname a deletion.
  const presentFiles = input.changedFiles.filter((file) => input.exists(file));

  const byWorkspace = new Map<string, { packageName: string; files: string[] }>();
  for (const file of presentFiles) {
    // Tool-owned output IS covered by a prettier workspace, so it does not belong in
    // `skippedPrettierFiles` either — that list means "no workspace covers this", and reporting a
    // deliberate exclusion there would misname it as a coverage gap for a person to chase.
    if (PRETTIER_TOOL_OWNED_PREFIXES.some((prefix) => file.startsWith(prefix))) {
      continue;
    }
    const workspace = PRETTIER_WORKSPACES.find((candidate) => file.startsWith(candidate.prefix));
    if (!workspace) {
      skippedPrettierFiles.push(file);
      continue;
    }
    const bucket = byWorkspace.get(workspace.prefix) ?? {
      packageName: workspace.packageName,
      files: [],
    };
    // `pnpm --filter <pkg> exec` runs in the package directory, so the paths must be relative to it.
    bucket.files.push(file.slice(workspace.prefix.length));
    byWorkspace.set(workspace.prefix, bucket);
  }

  for (const { prefix, packageName } of PRETTIER_WORKSPACES) {
    const bucket = byWorkspace.get(prefix);
    if (bucket) {
      // Format, THEN verify. design.md decision (h) puts the format hook in the close "where a
      // deterministic script enforces them": a bare `--check` only reports, and the executor is
      // never asked to run Prettier, so an indentation nit failed a whole attempt over something
      // the close can fix in place. The `--check` after the write is not redundant — it is what
      // proves the write actually took (a syntax error makes Prettier rewrite nothing).
      for (const mode of ['--write', '--check'] as const) {
        checks.push({
          label: `prettier ${mode} (${packageName})`,
          command: 'pnpm',
          // `--ignore-unknown` because a file prettier has no parser for (measured: a `.sql` file,
          // "No parser could be inferred") otherwise exits 2 and fails the whole triad over a file
          // prettier was never going to format anyway. `--` because a changed path beginning with a
          // dash is otherwise read as a flag.
          args: [
            '--filter',
            packageName,
            'exec',
            'prettier',
            mode,
            '--ignore-unknown',
            '--',
            ...bucket.files,
          ],
        });
      }
    }
  }

  const barrelsFiles = presentFiles.filter(
    (file) =>
      file.endsWith('.ts') && BARRELS_GOVERNED_PREFIXES.some((prefix) => file.startsWith(prefix)),
  );
  if (input.lintBarrels && barrelsFiles.length > 0) {
    checks.push({
      label: 'lint-barrels',
      command: 'pnpm',
      args: [LINT_BARRELS_SCRIPT, '--', ...barrelsFiles],
    });
  }

  const testCommand = resolveTestCommand(input.testCommand);
  if (testCommand.kind === 'refused') {
    return { checks, refusal: testCommand.reason, skippedPrettierFiles };
  }
  if (testCommand.kind === 'ok') {
    checks.push({ label: 'test', command: testCommand.command, args: testCommand.args });
  }

  return { checks, refusal: null, skippedPrettierFiles };
}

// ── The pre-PR acceptance gate (design.md's close diagram, `AC`) ──────────────

/**
 * The "scoped tests pass" Definition-of-Done default, and what the gate says when it is still
 * unticked. Exported so `dispatch.ts` uses the SAME pattern for the tick as the gate uses for the
 * check — two regexes that drifted apart would make the gate unpassable or toothless.
 */
export const DOD_SCOPED_TESTS = /scoped tests pass/i;

const NO_TEST_COMMAND_QUESTION =
  'la tarea no declara Test command: nada probó este intento, así que "scoped tests pass" no puede darse por cumplido.';

/**
 * The gate that stands between a finished attempt and its PR. It judges ACCEPTANCE CRITERIA — what
 * the task asked for — plus any Definition-of-Done item no close step proves. The dispatcher-owned
 * DoD defaults are excluded and ticked by the close itself once the step that proves them passed
 * (`task-view.ts`'s `DISPATCHER_OWNED_DOD_PATTERNS`): blocking on them here would fail every green
 * attempt on bookkeeping the worker was never asked to do.
 *
 * A task with NO acceptance criteria fails: there is then nothing to verify the work against, so a
 * pass would mean "the gate approved something it could not read".
 */
export function evaluateAcceptanceGate(taskText: string): MechanicalStepResult {
  if (parseChecklistItems(taskText, ACCEPTANCE_CRITERIA_HEADING).length === 0) {
    return {
      ok: false,
      reason: 'ac-check-failed',
      question: 'la tarea no declara criterios de aceptación',
    };
  }

  // The one dispatcher-owned item this gate still judges. The triad ticks it ONLY when a test
  // command actually ran and passed, so an unticked one here means nothing tested this attempt —
  // and excluding it as "dispatcher-owned" let exactly that reach a PR with the box ticked by
  // nobody. Guard 1 refuses an undeclared `Test command:` before launch; this is the second half
  // of the same rule, against the board as it stands at the gate.
  if (findOwnedDefinitionOfDone(taskText, DOD_SCOPED_TESTS).length > 0) {
    return { ok: false, reason: 'ac-check-failed', question: NO_TEST_COMMAND_QUESTION };
  }

  const pending = [
    ...findUncheckedAcceptanceCriteria(taskText).map((item) => `AC #${item.index}: ${item.text}`),
    ...findUnownedUncheckedDefinitionOfDone(taskText).map(
      (item) => `DoD #${item.index}: ${item.text}`,
    ),
  ];
  if (pending.length === 0) {
    return { ok: true };
  }
  return {
    ok: false,
    reason: 'ac-check-failed',
    question: `Quedan criterios sin marcar con evidencia:\n- ${pending.join('\n- ')}`,
  };
}

// ── Board integrity: the task still says what it said at launch ───────────────

export interface CheckBoardIntegrityInput {
  /** `backlog task view <id> --plain`, re-read AFTER the worker exited. */
  taskText: string;
  /** The task as it was SNAPSHOTTED at launch — the contract the attempt was dispatched under. */
  task: Task;
}

/**
 * The first close gate: the board still describes the task the dispatcher launched.
 *
 * The worker holds the dispatcher's `worker-edit.ts` wrapper on its own task for its whole run — it
 * has to, since that is its only channel for ticking criteria and recording notes. The wrapper is
 * the BARRIER (it reads the whole argv before anything reaches the CLI); this gate is the DETECTOR
 * behind it, for the case where a permission rule silently fails to match anyway:
 *
 *   - **status**: a worker that set itself to `Done` gets a maintenance sweep reading a finished
 *     task nobody verified; one that set itself to `Queued` gets dispatched again by the next pass
 *     while this close is still running. Anything but `In Progress` fails the attempt.
 *   - **checklist texts**: the pre-PR gate and the reviewer both judge the attempt against exactly
 *     these criteria, so a criterion rewritten into something the attempt can meet is a gate the
 *     thing under test authored itself. Only the TEXTS are compared — the checked state is what the
 *     worker is supposed to change, and comparing it would fail every correct run.
 *   - **title, `Files to touch:` and `Test command:`**: the rest of the contract the attempt is
 *     judged against — the title names the PR, the declared files are the allowlist the scope check
 *     runs, and the test command is what the triad executes. All three are description text the
 *     board write channel can reach, so all three are compared against the launch snapshot.
 *   - **`Parent:`**: it decides the PR's base branch (`resolveBaseBranch`) and the ref the attempt
 *     is diffed against. A parent that appeared after launch would open the PR against a branch the
 *     task never declared; one that vanished diffs a child against `main`, reporting every file the
 *     parent already changed as this attempt's scope violation.
 *
 * An unreadable view fails closed: it is indistinguishable from a task that no longer exists.
 */
export function checkBoardIntegrity(input: CheckBoardIntegrityInput): MechanicalStepResult {
  const status = parseTaskStatus(input.taskText);
  if (status !== TASK_STATUS.IN_PROGRESS) {
    return {
      ok: false,
      reason: 'status-changed-by-worker',
      question: `El tablero ya no dice "In Progress" para esta tarea, sino "${status}": el worker cambió su propio estado, así que el cierre no puede fiarse de él.`,
    };
  }

  const drifted = (heading: string, snapshot: readonly string[]): string | null => {
    const current = parseChecklistItems(input.taskText, heading).map((item) => item.text);
    return current.length === snapshot.length &&
      current.every((text, index) => text === snapshot[index])
      ? null
      : `${heading}: se esperaba [${snapshot.join(' | ')}] y el tablero dice [${current.join(' | ')}]`;
  };

  const changed = (
    label: string,
    snapshot: string | null,
    current: string | null,
  ): string | null =>
    snapshot === current
      ? null
      : `${label}: se esperaba "${snapshot ?? ''}" y el tablero dice "${current ?? ''}"`;

  const differences = [
    drifted(ACCEPTANCE_CRITERIA_HEADING, input.task.acceptanceCriteria),
    drifted(DEFINITION_OF_DONE_HEADING, input.task.definitionOfDone),
    changed('Title', input.task.title ?? null, parseTaskTitle(input.taskText)),
    changed('Parent', input.task.parentId ?? null, parseParentId(input.taskText)),
    changed(
      'Files to touch',
      input.task.filesToTouch.join(', '),
      parseFilesToTouch(input.taskText).join(', '),
    ),
    changed('Test command', input.task.testCommand, parseTestCommand(input.taskText)),
  ].filter((difference): difference is string => difference !== null);

  if (differences.length > 0) {
    return {
      ok: false,
      reason: 'ac-tampered',
      question:
        'Los criterios, el título o el alcance cambiaron desde el lanzamiento (worker o persona). Re-encolar vuelve a ' +
        `tomar la instantánea.\n- ${differences.join('\n- ')}`,
    };
  }
  return { ok: true };
}

// ── Close plan (discriminated union of steps) ─────────────────────────────────

export interface BlockDetails {
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  whatToDo: string;
  /** The attempt number a retry would run as (current attempt + 1). */
  attempt: number;
  /** True once the attempt that just failed reached the configured attempt cap — no retry left. */
  terminal: boolean;
}

export type CloseStep =
  | { kind: 'board-check' }
  | { kind: 'scope-check' }
  | { kind: 'format-lint-test' }
  | { kind: 'mirror-regen' }
  | { kind: 'reviewer' }
  | { kind: 'ac-check' }
  | { kind: 'open-pr' }
  | { kind: 'release-slot' }
  | { kind: 'recompute-parent' }
  | { kind: 'drain' }
  | { kind: 'save-work' }
  | { kind: 'block'; details: BlockDetails }
  | { kind: 'block-keep-slot'; details: BlockDetails };

export type ClosePlan = CloseStep[];

const WHAT_TO_DO_RETRY =
  'Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.';
const whatToDoTerminal = (maxAttempts: number): string =>
  `Se agotaron los ${maxAttempts} intentos de dispatch; revisa el fallo manualmente, no se reintentará solo.`;

interface BuildBlockDetailsInput {
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  /** The attempt that just ran and failed. */
  attempt: number;
  /** `lanes.json`'s `attempts`; guard 5 caps on the same number, so both must read one source. */
  maxAttempts: number;
}

function buildBlockDetails(input: BuildBlockDetailsInput): BlockDetails {
  const terminal = input.attempt >= input.maxAttempts;
  return {
    reason: input.reason,
    question: input.question,
    branch: input.branch,
    compareUrl: input.compareUrl,
    logPath: input.logPath,
    whatToDo: terminal ? whatToDoTerminal(input.maxAttempts) : WHAT_TO_DO_RETRY,
    attempt: input.attempt + 1,
    terminal,
  };
}

// ── The branch-already-merged guard (AU-8 point 4) ─────────────────────────────

const BRANCH_ALREADY_MERGED_REASON = 'branch-already-merged';

const branchAlreadyMergedQuestion = (branch: string): string =>
  `La PR de ${branch} ya consta como mergeada. El cierre no empuja más commits a esa rama: nunca ` +
  'llegarían al padre y se perderían en silencio (medido en AU-6.3, dos commits tardíos). Revisa a ' +
  'mano si el trabajo de este intento sigue haciendo falta — puede que ya esté cubierto por la PR ' +
  'mergeada, o que haga falta una tarea nueva a partir de ahí.';

export interface CheckBranchNotMergedInput {
  /** The branch a push is about to target. */
  branch: string;
  /**
   * The SAME `isPrMerged(branch): boolean` seam `maintenance.ts`'s `Gh` collaborator already asks
   * (`dispatch.ts`'s `realGh`) — reused rather than duplicated, per AU-8 point 4's own wording.
   */
  isPrMerged: (branch: string) => boolean;
  logPath: string;
  /** The attempt that is ABOUT to push (and that discovers the branch already merged, if it has). */
  attempt: number;
  /** `lanes.json`'s `attempts`; defaults to the shipped cap when the caller has no config. */
  maxAttempts?: number;
}

/**
 * AU-8 point 4: the close never pushes to a branch whose PR already shows as merged — measured
 * incident, two late commits of AU-6.3 were pushed to a branch whose PR was already merged and
 * never reached the parent, lost silently. A caller runs this BEFORE any push (both the WIP
 * auto-save and the green path's own commit-and-push are pushes) and gets back either:
 *
 *   - `null` — the branch is not merged; proceed with `planClose` exactly as before this guard
 *     existed;
 *   - a ready `ClosePlan` — `[{ kind: 'block-keep-slot', details }]`, ONLY. No `save-work` at all:
 *     pushing a WIP commit here is precisely the mistake this guards against, so the save-before-
 *     release ordering (design.md decision (k)) does not apply — there is nothing safe to save by
 *     pushing. No `release-slot` either: the unpublished work stays the only copy, held in the slot
 *     for a person to inspect and rescue by hand, the same as a push that exhausted every retry.
 *
 * The returned plan runs through the ordinary `executeClose` like any other — `block-keep-slot`
 * reached directly (with no `save-work` ahead of it) calls `runners.blockKeepSlot` exactly as the
 * `divert`-produced one does.
 */
export function checkBranchNotMerged(input: CheckBranchNotMergedInput): ClosePlan | null {
  if (!input.isPrMerged(input.branch)) {
    return null;
  }
  const details = buildBlockDetails({
    reason: BRANCH_ALREADY_MERGED_REASON,
    question: branchAlreadyMergedQuestion(input.branch),
    branch: input.branch,
    logPath: input.logPath,
    attempt: input.attempt,
    maxAttempts: input.maxAttempts ?? DEFAULT_DISPATCH_LIMITS.maxAttempts,
  });
  return [{ kind: 'block-keep-slot', details }];
}

/** `backlog task edit --comment` refuses a body carrying a standalone `---` line outright. */
const STANDALONE_RULE_LINE = /^[^\S\n]*-{3,}[^\S\n]*$/gm;
const MAX_COMMENT_CHARS = 4000;
const TRUNCATION_TAIL = '\n\n(truncado; ver review.md)';

/**
 * Makes a body the `backlog` CLI will actually accept. Two failure modes, both measured: a
 * standalone `---` line is reserved (exit 1, no comment written at all), and an unbounded body —
 * a reviewer verdict embeds a whole findings list — makes the comment unreadable. A rejected
 * comment is not a cosmetic loss: the `Blocked` comment is the ONLY channel telling a person why
 * the task stopped, so losing it turns a diagnosable failure into a silent one.
 *
 * `tail` defaults to pointing at `review.md` (the reviewer-verdict case this was written for); a
 * caller truncating a DIFFERENT source of truth — `needsGuidanceQuestion` below points at
 * `run.log`, since that is where the worker's full report actually survives — passes its own.
 */
export function sanitizeCommentBody(body: string, tail: string = TRUNCATION_TAIL): string {
  const withoutRules = body.replace(STANDALONE_RULE_LINE, '___');
  if (withoutRules.length <= MAX_COMMENT_CHARS) {
    return withoutRules;
  }
  return `${withoutRules.slice(0, MAX_COMMENT_CHARS - tail.length)}${tail}`;
}

const RUN_LOG_TRUNCATION_TAIL = '\n\n(truncado; ver run.log)';

/**
 * The `Blocked` comment's `question` for a `needs-guidance` outcome: the worker's own final report
 * (`render.ts`'s `extractResultText` — the terminal `result` event's `result` field), sanitized the
 * same way every other question is, but capped with a tail pointing at `run.log` rather than
 * `review.md` — `run.log` is where the FULL report (AU-6's split summary and its three design
 * decisions) survives once this truncates it, not a reviewer verdict.
 *
 * There is, as of this writing, no parser that extracts a structured `questions:` block (the
 * escalation-protocol shape `catalyst-delegation/SKILL.md` documents) out of that text — so the
 * whole report becomes the question, prose or not. `undefined` in, `undefined` out: a stream with
 * no terminal `result` event (or one whose `result` field is empty) leaves the comment naming just
 * the outcome, as it did before this function existed.
 */
export function needsGuidanceQuestion(resultText: string | undefined): string | undefined {
  if (resultText === undefined || resultText.trim().length === 0) {
    return undefined;
  }
  return sanitizeCommentBody(resultText, RUN_LOG_TRUNCATION_TAIL);
}

/** The `Blocked` comment carries everything design.md decision (m) says a person needs to act. */
export function formatBlockComment(details: BlockDetails): string {
  const body = [
    details.reason,
    details.question ? `\n${details.question}` : '',
    `\nRama: ${details.branch}`,
    details.compareUrl ? `\nPR/compare: ${details.compareUrl}` : '',
    `\nLog: ${details.logPath}`,
    `\n${details.whatToDo}`,
  ].join('');
  return sanitizeCommentBody(body);
}

export interface PlanCloseSuccessInput {
  outcome: 'success';
  lane: Lane;
}

export interface PlanCloseFailureInput {
  outcome: 'failure';
  lane: Lane;
  reason: string;
  question?: string;
  branch: string;
  compareUrl?: string;
  logPath: string;
  /** The attempt that just ran and failed. */
  attempt: number;
  /** Already known: `saveWork`'s WIP commit-and-push already ran by the time this is called. */
  pushSucceeded: boolean;
  /** `lanes.json`'s `attempts`; defaults to the shipped cap when the caller has no config. */
  maxAttempts?: number;
}

export type PlanCloseInput = PlanCloseSuccessInput | PlanCloseFailureInput;

/**
 * Pure planner. Success returns the happy-path order (spec: "Dispatch close ordering") — starting
 * at `board-check`, since everything after it reads the board the worker could have edited —
 * `reviewer` inserted only for the local lane, `ac-check` always present, matching the design.md
 * close diagram (`SR -- accepted --> AC` for local, `RV -- frontier --> AC` directly). Failure
 * always starts at `save-work` (spec: "Failure path preserves work before blocking"): a successful
 * push is followed by `block` then `release-slot` (save always precedes release); a failed push
 * stops at `block-keep-slot` with no release step at all, so the reconciler retries the push
 * instead of reusing a worktree holding the only copy (design.md decision (k)).
 */
export function planClose(input: PlanCloseInput): ClosePlan {
  if (input.outcome === 'success') {
    // `board-check` FIRST: every step after it trusts what the board says — the scope check reads
    // the declared files, the triad the test command, the pre-PR gate and the reviewer the
    // acceptance criteria. Verifying the board last would mean verifying it after acting on it.
    //
    // `mirror-regen` sits between the triad and the reviewer, and BOTH edges are load-bearing:
    //   - AFTER `format-lint-test`, because that step runs `prettier --write` over the attempt's own
    //     source files. A mirror regenerated before it would be a byte-copy of the UNFORMATTED
    //     source and would be stale again the moment the triad rewrote it — the exact drift this
    //     step exists to close.
    //   - BEFORE `reviewer` and `ac-check`, because the reviewer judges the diff that will actually
    //     be pushed. Regenerating afterwards would put thousands of mirror lines in the PR that no
    //     reviewer ever saw, and would leave the gate reading a tree the PR does not contain.
    //   - AFTER `scope-check`, which is what keeps `packages/cli/` forbidden for the WORKER: the
    //     scope verdict is taken over the pre-regen file set, so a hand-written mirror edit is still
    //     a violation, and this dispatcher-owned output arrives after the judging is done.
    const steps: ClosePlan = [
      { kind: 'board-check' },
      { kind: 'scope-check' },
      { kind: 'format-lint-test' },
      { kind: 'mirror-regen' },
    ];
    if (input.lane === LANE.LOCAL) {
      steps.push({ kind: 'reviewer' });
    }
    steps.push(
      { kind: 'ac-check' },
      { kind: 'open-pr' },
      { kind: 'release-slot' },
      { kind: 'recompute-parent' },
      { kind: 'drain' },
    );
    return steps;
  }

  const details = buildBlockDetails({
    ...input,
    maxAttempts: input.maxAttempts ?? DEFAULT_DISPATCH_LIMITS.maxAttempts,
  });
  if (!input.pushSucceeded) {
    return [{ kind: 'save-work' }, { kind: 'block-keep-slot', details }];
  }
  return [{ kind: 'save-work' }, { kind: 'block', details }, { kind: 'release-slot' }];
}

// ── executeClose: runner-driven walk, injectable so tests never touch git/gh/pnpm ─────

export interface MechanicalStepResult {
  ok: boolean;
  reason?: string;
  question?: string;
}

export interface OpenPrResult extends MechanicalStepResult {
  compareUrl?: string;
}

export interface SaveWorkResult {
  pushSucceeded: boolean;
}

export interface CloseRunners {
  boardCheck: () => MechanicalStepResult;
  scopeCheck: () => MechanicalStepResult;
  formatLintTest: () => MechanicalStepResult;
  mirrorRegen: () => MechanicalStepResult;
  reviewer: () => MechanicalStepResult;
  acCheck: () => MechanicalStepResult;
  openPr: () => OpenPrResult;
  releaseSlot: () => void;
  recomputeParent: () => void;
  drain: () => void;
  saveWork: () => SaveWorkResult;
  block: (details: BlockDetails) => void;
  blockKeepSlot: (details: BlockDetails) => void;
}

export interface ExecuteCloseContext {
  lane: Lane;
  /** The attempt currently running (1-based). */
  attempt: number;
  branch: string;
  logPath: string;
  /** `lanes.json`'s `attempts`; defaults to the shipped cap when the caller has no config. */
  maxAttempts?: number;
}

/** Reads the failure fields already baked into a `block`/`block-keep-slot` step's details. */
function peekFailureContext(
  step: CloseStep | undefined,
): { reason: string; question?: string; compareUrl?: string } | null {
  if (step && (step.kind === 'block' || step.kind === 'block-keep-slot')) {
    return {
      reason: step.details.reason,
      question: step.details.question,
      compareUrl: step.details.compareUrl,
    };
  }
  return null;
}

/**
 * Walks `plan` in order, invoking the matching runner per step. A mechanical step's failure — or
 * a plan that starts directly at `save-work` (a session-level failure with no mechanical step
 * attempted) — diverts into the save-before-release failure sequence: `saveWork` runs for real,
 * then `block` (push ok, followed by `releaseSlot`) or `blockKeepSlot` (push failed, no release)
 * runs with freshly computed `BlockDetails`, so the recorded call order always has `saveWork`
 * before any release, never after.
 */
export function executeClose(
  plan: ClosePlan,
  runners: CloseRunners,
  context: ExecuteCloseContext,
): string[] {
  const executed: string[] = [];

  /**
   * Runs one mechanical runner, turning a THROW into an ordinary failure result. A `git`, `gh` or
   * `pnpm` shell-out that blows up (binary missing, ENOENT on the slot, a JSON parse of empty
   * output) would otherwise escape `executeClose` entirely and skip the save-before-release path —
   * the one thing design.md decision (k) forbids. The slot stays held and the work stays unsaved.
   */
  const attempt = (label: string, run: () => MechanicalStepResult): MechanicalStepResult => {
    try {
      return run();
    } catch (error) {
      return { ok: false, reason: `${label}-crashed`, question: String(error) };
    }
  };

  const divert = (
    reason: string,
    question: string | undefined,
    compareUrl: string | undefined,
  ): void => {
    // A throwing `saveWork` is treated as a FAILED push: the slot is kept for the recovery retry
    // rather than released over work that may never have been committed.
    let pushSucceeded: boolean;
    try {
      ({ pushSucceeded } = runners.saveWork());
    } catch (error) {
      console.error('close.ts: saveWork threw; keeping the slot for recovery:', error);
      pushSucceeded = false;
    }
    executed.push('saveWork');

    const details = buildBlockDetails({
      reason,
      question,
      compareUrl,
      branch: context.branch,
      logPath: context.logPath,
      attempt: context.attempt,
      maxAttempts: context.maxAttempts ?? DEFAULT_DISPATCH_LIMITS.maxAttempts,
    });

    if (pushSucceeded) {
      runners.block(details);
      executed.push('block');
      runners.releaseSlot();
      executed.push('releaseSlot');
    } else {
      runners.blockKeepSlot(details);
      executed.push('blockKeepSlot');
    }
  };

  for (let index = 0; index < plan.length; index += 1) {
    const step = plan[index];
    switch (step.kind) {
      case 'board-check': {
        const result = attempt('board-check', runners.boardCheck);
        executed.push('boardCheck');
        if (!result.ok) {
          divert(result.reason ?? 'board-check-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'scope-check': {
        const result = attempt('scope-check', runners.scopeCheck);
        executed.push('scopeCheck');
        if (!result.ok) {
          divert(result.reason ?? 'scope-check-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'format-lint-test': {
        const result = attempt('format-lint-test', runners.formatLintTest);
        executed.push('formatLintTest');
        if (!result.ok) {
          divert(result.reason ?? 'format-lint-test-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'mirror-regen': {
        const result = attempt('mirror-regen', runners.mirrorRegen);
        executed.push('mirrorRegen');
        if (!result.ok) {
          divert(result.reason ?? 'mirror-regen-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'reviewer': {
        const result = attempt('reviewer', runners.reviewer);
        executed.push('reviewer');
        if (!result.ok) {
          divert(result.reason ?? 'reviewer-rejected', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'ac-check': {
        const result = attempt('ac-check', runners.acCheck);
        executed.push('acCheck');
        if (!result.ok) {
          divert(result.reason ?? 'ac-check-failed', result.question, undefined);
          return executed;
        }
        break;
      }
      case 'open-pr': {
        const result = attempt('open-pr', runners.openPr) as OpenPrResult;
        executed.push('openPr');
        if (!result.ok) {
          divert(result.reason ?? 'open-pr-failed', result.question, result.compareUrl);
          return executed;
        }
        break;
      }
      case 'release-slot':
        runners.releaseSlot();
        executed.push('releaseSlot');
        break;
      case 'recompute-parent':
        runners.recomputeParent();
        executed.push('recomputeParent');
        break;
      case 'drain':
        runners.drain();
        executed.push('drain');
        break;
      case 'save-work': {
        // The plan already starts here: a session-level failure (needs-guidance, timeout, budget,
        // crash) with no mechanical step attempted. The failure's reason/question travel in the
        // block/block-keep-slot step the caller's planClose call already built right after this
        // one — peek it, then let `divert` recompute authoritative details from the REAL push
        // result (which may differ from what the caller assumed when it built this plan).
        const failureContext = peekFailureContext(plan[index + 1]);
        divert(
          failureContext?.reason ?? 'session-failed',
          failureContext?.question,
          failureContext?.compareUrl,
        );
        return executed;
      }
      case 'block':
        // `planClose` never produces this reached directly — `divert` always precedes it with
        // `save-work` and handles it itself. `checkBranchNotMerged` (AU-8 point 4) is the one
        // producer that DOES start a plan directly at a block step (`block-keep-slot`, never this
        // one, since it never pushes); this case exists so the executor stays correct for either
        // shape rather than silently doing nothing for a plan it does not recognise.
        runners.block(step.details);
        executed.push('block');
        break;
      case 'block-keep-slot':
        runners.blockKeepSlot(step.details);
        executed.push('blockKeepSlot');
        break;
    }
  }
  return executed;
}
