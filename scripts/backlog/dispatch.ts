/**
 * dispatch.ts — the reconciler's executable entry point. Every trigger (`onStatusChange`, the
 * launchd timer, a `gh`-poll) invokes exactly this script (spec: "Three dispatch triggers").
 *
 * Builds the REAL collaborators (real fs under `.backlog/.dispatch/`, real `git`/`gh`/`backlog`
 * CLI shell-outs, a real `claude` spawn) and calls `runOnce` from `entry.ts` — every actual
 * decision (maintenance order, the anti-loop guard, task selection, the six guards, the close
 * ordering) lives in the pure/injectable modules this file only wires together. See those
 * modules' own tests for the decisions themselves; this file has no test of its own beyond the
 * manual smoke run recorded in tasks.md 9.
 *
 * Known simplifications, intentionally out of this change's scope (3.15–3.20) and left for the
 * executor-prompt-assets phase (tasks.md group 4) and later hardening:
 *   - `buildPrompt` now assembles the full five-block executor prompt (`prompt.ts`) for a
 *     `lane:local` task — hook precompute, matched skill paths, the delegation contract, and the
 *     operating envelope, with `filesToTouch` still empty per the simplification noted below — and
 *     keeps the minimal "trabajemos <id>" entry for `lane:frontier` (spec: "Headless orchestrator
 *     entry" — a frontier worker enters the SAME way an interactive session would).
 *   - The local lane's Sonnet reviewer and the mechanical format/lint/test triad are wired through
 *     `close.ts`'s existing runner shape but with a minimal real implementation (prettier --check
 *     only); the fuller reviewer subprocess and scoped-test wiring are the same follow-up.
 *   - The board loader below parses `backlog task list/view --plain` text output with a handful of
 *     regexes — good enough for real operation today, not a hardened parser. `filesToTouch` is not
 *     yet extracted from a task's references, so the close-time scope check runs with an empty
 *     declared list until that's added.
 *   - `ctx.tasks` is fetched once per pass, before maintenance's edits; a maintenance-driven status
 *     change is only visible to task selection on the NEXT pass. Every trigger re-invokes this
 *     script, so this self-heals within one interval — never a permanent staleness.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSkillTriggerIndex, loadJsonIndex } from '../_catalog-runtime/index.js';
import { findRepoRoot } from '../_catalog-runtime/repo-root.js';
import type { CloseRunners } from './close.js';
import {
  acquireSingleFlight,
  releaseSingleFlight,
  resolveContext,
  runOnce,
  shouldDispatchFromCallback,
  type RunOnceContext,
  type SingleFlightFs,
} from './entry.js';
import { SECURITY_PATH_PATTERNS } from './guards.js';
import { loadLaneConfig, resetInjectorCache, type FrontierLaneSettings, type Launch, type LocalLaneSettings } from './launch.js';
import type { MaintenanceContext, MaintenanceGit } from './maintenance.js';
import { notify } from './notify.js';
import {
  assembleExecutorPrompt,
  computeHookOutputs,
  extractDelegationContract,
  matchSkillPaths,
  parseAcceptanceCriteria,
  parseDefinitionOfDone,
  parseLastComment,
  parseTestCommand,
  type HookRunners,
  type OperatingEnvelope,
} from './prompt.js';
import { isProcessAlive } from './slots.js';
import { LANE, TASK_STATUS, type DispatchLock, type SlotRegistry, type Task, type TaskStatus } from './types.js';

const DISPATCH_SUBDIR = '.backlog/.dispatch';
const SKILL_TRIGGERS_INDEX_FILE = '.claude/skills-triggers-index.json';
const DELEGATION_CONTRACT_FILE = '.claude/skills/catalyst-delegation/SKILL.md';
const WORKER_SYSTEM_PROMPT_PATH = '.claude/skills/catalyst-backlog/worker-system-prompt.md';

// ── Board loader: `backlog task list/view --plain` → `Task[]` ─────────────────

const PRIORITY_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };
const STATUS_LINE = /^Status:\s*[^\s]*\s*(.+)$/m;
const PRIORITY_LINE = /^Priority:\s*(\w+)$/m;
const LABELS_LINE = /^Labels:\s*(.+)$/m;
const CREATED_LINE = /^Created:\s*(.+?)(?:\s*\(UTC\))?$/m;
const PARENT_LINE = /^Parent:\s*([A-Za-z]+-\d+)/m;
const DEPENDENCIES_LINE = /^Dependencies?:\s*(.+)$/m;

function countAttempts(mainCheckoutPath: string, taskId: string): number {
  const taskDir = path.join(mainCheckoutPath, DISPATCH_SUBDIR, taskId);
  if (!fs.existsSync(taskDir)) {
    return 0;
  }
  return fs.readdirSync(taskDir).filter((name) => /^intento-\d+$/.test(name)).length;
}

function parseTaskView(mainCheckoutPath: string, id: string, output: string): Task {
  const status = (STATUS_LINE.exec(output)?.[1].trim() as TaskStatus | undefined) ?? TASK_STATUS.TO_DO;
  const priority = PRIORITY_RANK[PRIORITY_LINE.exec(output)?.[1].toLowerCase() ?? ''] ?? 0;
  const labels = (LABELS_LINE.exec(output)?.[1] ?? '').split(',').map((label) => label.trim()).filter(Boolean);
  const labelValue = (prefix: string): string | undefined => labels.find((label) => label.startsWith(prefix))?.slice(prefix.length);
  const createdRaw = CREATED_LINE.exec(output)?.[1];
  const queuedAt = createdRaw ? Date.parse(createdRaw) || 0 : 0;
  const dependsOn = Array.from((DEPENDENCIES_LINE.exec(output)?.[1] ?? '').matchAll(/[A-Za-z]+-\d+/g)).map((match) => match[0]);

  return {
    id,
    status,
    tier: labelValue('tier:') as Task['tier'],
    lane: labelValue('lane:') as Task['lane'],
    path: labelValue('path:') as Task['path'],
    bc: labelValue('bc:'),
    filesToTouch: [], // known simplification — see file header.
    dependsOn,
    attempts: countAttempts(mainCheckoutPath, id),
    parentId: PARENT_LINE.exec(output)?.[1],
    priority,
    queuedAt,
  };
}

function loadAllTasks(mainCheckoutPath: string): Task[] {
  let listOutput: string;
  try {
    listOutput = execFileSync('backlog', ['task', 'list', '--plain'], { cwd: mainCheckoutPath, encoding: 'utf8' });
  } catch (error) {
    console.error('dispatch.ts: backlog task list failed, treating the board as empty:', error);
    return [];
  }
  const ids = Array.from(new Set(Array.from(listOutput.matchAll(/\b([A-Za-z]+-\d+)\b/g)).map((match) => match[1].toUpperCase())));

  return ids.map((id) => {
    try {
      const viewOutput = execFileSync('backlog', ['task', 'view', id, '--plain'], { cwd: mainCheckoutPath, encoding: 'utf8' });
      return parseTaskView(mainCheckoutPath, id, viewOutput);
    } catch (error) {
      console.error(`dispatch.ts: backlog task view ${id} failed:`, error);
      return { id, status: TASK_STATUS.TO_DO, filesToTouch: [], dependsOn: [], attempts: 0, priority: 0, queuedAt: 0 } satisfies Task;
    }
  });
}

// ── Real collaborators ─────────────────────────────────────────────────────────

/**
 * `mainCheckoutPath` (possibly `BACKLOG_CWD`-overridden) is where BOARD DATA lives — `backlog` CLI
 * calls, dispatch locks, `slots.json`. `repoRoot` (never overridden — always this machine's
 * aurora-catalyst checkout, via `findRepoRoot`) is where the CODE assets `lanes.json` describes
 * live: `scripts/backlog/lanes.json` itself, the lane settings files, and every worktree slot
 * (`.claude/worktrees/dispatch-*`) is a checkout of THIS repo, not of whatever `BACKLOG_CWD`
 * points at. These two axes coincide in real production (the reconciler always runs from the main
 * checkout with no `BACKLOG_CWD` override) and only diverge for an isolated test run.
 */
function realMaintenanceFs(mainCheckoutPath: string, repoRoot: string) {
  const dispatchDir = path.join(mainCheckoutPath, DISPATCH_SUBDIR);
  const slotsPath = path.join(dispatchDir, 'slots.json');
  const locksDir = path.join(dispatchDir, 'locks');

  return {
    readSlots: (): SlotRegistry => {
      if (!fs.existsSync(slotsPath)) {
        const laneConfig = loadLaneConfig(path.join(repoRoot, 'scripts/backlog/lanes.json'));
        return {
          slots: laneConfig.slots.map((name) => ({
            name,
            path: path.join(repoRoot, laneConfig.slotsRoot, name),
            lane: null,
            taskId: null,
            pid: null,
            lockfileHash: null,
          })),
        };
      }
      return JSON.parse(fs.readFileSync(slotsPath, 'utf8')) as SlotRegistry;
    },
    writeSlots: (registry: SlotRegistry): void => {
      fs.mkdirSync(dispatchDir, { recursive: true });
      fs.writeFileSync(slotsPath, JSON.stringify(registry, null, 2));
    },
    readLocks: (): DispatchLock[] => {
      if (!fs.existsSync(locksDir)) {
        return [];
      }
      return fs
        .readdirSync(locksDir)
        .filter((name) => name.endsWith('.json'))
        .map((name) => JSON.parse(fs.readFileSync(path.join(locksDir, name), 'utf8')) as DispatchLock);
    },
    removeLock: (taskId: string): void => {
      const file = path.join(locksDir, `${taskId}.json`);
      if (fs.existsSync(file)) {
        fs.rmSync(file);
      }
    },
  };
}

function realGh() {
  return {
    isPrMerged: (branch: string): boolean => {
      try {
        const output = execFileSync('gh', ['pr', 'view', branch, '--json', 'state,mergedAt'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        const parsed = JSON.parse(output) as { state?: string; mergedAt?: string | null };
        return parsed.state === 'MERGED' && Boolean(parsed.mergedAt);
      } catch {
        return false; // no PR yet, gh unavailable, or not authenticated — fail closed.
      }
    },
  };
}

function realBacklog(mainCheckoutPath: string) {
  return {
    setStatus: (taskId: string, status: TaskStatus, comment?: string): void => {
      const args = ['task', 'edit', taskId, '-s', status];
      if (comment) {
        args.push('--comment', comment);
      }
      execFileSync('backlog', args, { cwd: mainCheckoutPath, stdio: 'ignore' });
    },
  };
}

/**
 * Looks up the worktree slot currently assigned to `taskId` in `slots.json`, falling back to the
 * main checkout when no slot is assigned yet (e.g. the lookup runs before slot acquisition writes
 * the registry). Shared by every real collaborator below that needs "the directory this task's
 * work actually lives in" — the git helpers, the close runners, and the executor-prompt assembly.
 */
function findSlotPathForTask(mainCheckoutPath: string, taskId: string): string {
  const slotsPath = path.join(mainCheckoutPath, DISPATCH_SUBDIR, 'slots.json');
  if (fs.existsSync(slotsPath)) {
    const registry = JSON.parse(fs.readFileSync(slotsPath, 'utf8')) as SlotRegistry;
    const slot = registry.slots.find((entry) => entry.taskId === taskId);
    if (slot) {
      return slot.path;
    }
  }
  return mainCheckoutPath;
}

function realGit(mainCheckoutPath: string): MaintenanceGit {
  const resolveSlotPath = (branch: string): string => findSlotPathForTask(mainCheckoutPath, branch.replace(/^task\//, ''));

  return {
    hasPendingBacklogChanges: (): boolean => {
      try {
        const output = execFileSync('git', ['status', '--porcelain', '--', '.backlog'], {
          cwd: mainCheckoutPath,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'], // a non-git BACKLOG_CWD (e.g. an isolated test project) fails loudly on stderr otherwise, even though the catch below already handles it silently.
        });
        return output.trim().length > 0;
      } catch {
        return false; // not a git repo (e.g. a scratch smoke-test project) — nothing to commit.
      }
    },
    commitBacklogChanges: (message: string): void => {
      execFileSync('git', ['add', '.backlog'], { cwd: mainCheckoutPath, stdio: 'ignore' });
      execFileSync('git', ['commit', '-m', message], { cwd: mainCheckoutPath, stdio: 'ignore' });
    },
    saveWipAndPush: (branch: string) => {
      const cwd = resolveSlotPath(branch);
      try {
        execFileSync('git', ['add', '-A'], { cwd, stdio: 'ignore' });
        execFileSync('git', ['commit', '-m', 'wip: dispatcher auto-save', '--allow-empty'], { cwd, stdio: 'ignore' });
        execFileSync('git', ['push', 'origin', branch], { cwd, stdio: 'ignore' });
        return { pushSucceeded: true };
      } catch {
        return { pushSucceeded: false };
      }
    },
  };
}

function runOsascript(args: string[]): void {
  try {
    execFileSync('osascript', args, { stdio: 'ignore' });
  } catch {
    // Best-effort: a missing osascript (non-Mac, sandboxed CI) must never fail the pass.
  }
}

function buildCloseRunners(mainCheckoutPath: string, repoRoot: string, task: Task, attempt: number, branch: string): CloseRunners {
  const slotPath = (): string => findSlotPathForTask(mainCheckoutPath, task.id);

  return {
    scopeCheck: () => ({ ok: true }), // real diffing against declaredFiles is a follow-up — see file header.
    formatLintTest: () => {
      const result = spawnSync('npx', ['prettier', '--check', '.'], { cwd: slotPath(), encoding: 'utf8' });
      return result.status === 0 ? { ok: true } : { ok: false, reason: 'format-lint-test-failed' };
    },
    reviewer: () => ({ ok: true }), // the real Sonnet-reviewer subprocess is task-group 4 work.
    acCheck: () => ({ ok: true }),
    openPr: () => {
      try {
        const output = execFileSync(
          'gh',
          ['pr', 'create', '--head', branch, '--title', `${task.id}`, '--body', `Dispatched attempt ${attempt} for ${task.id}.`],
          { cwd: slotPath(), encoding: 'utf8' },
        );
        notify(`${task.id}: PR abierta`, output.trim(), runOsascript);
        return { ok: true, compareUrl: output.trim() };
      } catch (error) {
        return { ok: false, reason: 'open-pr-failed', question: String(error) };
      }
    },
    releaseSlot: () => {
      const fs_ = realMaintenanceFs(mainCheckoutPath, repoRoot);
      fs_.writeSlots({
        slots: fs_.readSlots().slots.map((slot) => (slot.taskId === task.id ? { ...slot, lane: null, taskId: null, pid: null } : slot)),
      });
    },
    recomputeParent: () => {
      // The next reconciler pass's maintenance step already recomputes every parent; nothing
      // needed synchronously here.
    },
    drain: () => {
      // The next trigger (timer, or this same process re-invoked) drains the queue; `runOnce`
      // dispatches at most one task per pass by design.
    },
    saveWork: () => {
      const git = realGit(mainCheckoutPath);
      return git.saveWipAndPush(branch);
    },
    block: (details) => {
      realBacklog(mainCheckoutPath).setStatus(task.id, TASK_STATUS.BLOCKED, `${details.reason}. ${details.whatToDo}`);
      notify(`${task.id} blocked: ${details.reason}`, details.logPath, runOsascript);
    },
    blockKeepSlot: (details) => {
      realBacklog(mainCheckoutPath).setStatus(task.id, TASK_STATUS.BLOCKED, `${details.reason}. ${details.whatToDo}`);
      notify(`${task.id} blocked: ${details.reason}`, details.logPath, runOsascript);
    },
  };
}

// ── Executor prompt assembly (tasks.md 4.2/4.3) ───────────────────────────────
//
// Runs the two hooks the SAME way the harness itself does (`npx --loglevel=error tsx <hook>`,
// see `.claude/settings.json`), just fed synthetic stdin instead of a live UserPromptSubmit/
// PreToolUse event — Phase 1 spike 1.3's confirmed approach. `cwd` is always the task's own
// worktree slot, so both hooks resolve their repo root (and, for the BR injector, its per-slot
// `.claude/.cache/br-injected.json`) against that checkout, not the main one.

function runHookScript(repoRoot: string, hookRelativePath: string, cwd: string, stdinPayload: unknown): string {
  try {
    const result = execFileSync('npx', ['--loglevel=error', 'tsx', path.join(repoRoot, hookRelativePath)], {
      input: JSON.stringify(stdinPayload),
      cwd,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    return result;
  } catch {
    return ''; // Fail open — an unavailable/erroring hook must never block prompt assembly.
  }
}

function buildHookRunners(repoRoot: string, cwd: string): HookRunners {
  return {
    resetInjectorCache: () => resetInjectorCache(cwd),
    runInjectPromptContext: (prompt) => runHookScript(repoRoot, '.claude/hooks/inject-prompt-context.ts', cwd, { prompt, cwd }),
    runBusinessRulesInjector: (filePath) => {
      const raw = runHookScript(repoRoot, '.claude/hooks/business-rules-injector.ts', cwd, {
        tool_name: 'Edit',
        tool_input: { file_path: filePath },
        cwd,
      });
      try {
        const parsed = JSON.parse(raw) as { hookSpecificOutput?: { additionalContext?: string } };
        return parsed.hookSpecificOutput?.additionalContext ?? '';
      } catch {
        return ''; // No JSON on stdout — the hook found nothing to inject for this file.
      }
    },
  };
}

/**
 * Builds the local lane's full five-block executor prompt (design.md's "Executor prompt
 * contract"; `prompt.ts`'s `assembleExecutorPrompt`). `taskText` is the same
 * `backlog task view --plain` output the board loader already knows how to fetch; the operating
 * envelope's acceptance criteria, Definition of Done, and test command are parsed back out of that
 * same text (there is no structured CLI field for any of the three — see prompt.ts's own header),
 * and a retry (`attempt > 1`) carries the task's most recent comment plus the prior attempt's
 * `review.md`, when one was written.
 */
function buildLocalExecutorPrompt(mainCheckoutPath: string, repoRoot: string, task: Task, attempt: number): string {
  let taskText: string;
  try {
    taskText = execFileSync('backlog', ['task', 'view', task.id, '--plain'], { cwd: mainCheckoutPath, encoding: 'utf8' });
  } catch (error) {
    taskText = `Task ${task.id} (backlog task view failed: ${String(error)})`;
  }

  const declaredFiles = task.filesToTouch;
  const slotDir = findSlotPathForTask(mainCheckoutPath, task.id);
  const hookOutputs = computeHookOutputs(buildHookRunners(repoRoot, slotDir), task, declaredFiles);
  const triggersIndex = loadJsonIndex(repoRoot, SKILL_TRIGGERS_INDEX_FILE, isSkillTriggerIndex) ?? { skills: [] };
  const skillPaths = matchSkillPaths(declaredFiles, triggersIndex);
  const contract = extractDelegationContract(fs.readFileSync(path.join(repoRoot, DELEGATION_CONTRACT_FILE), 'utf8'));

  const envelope: OperatingEnvelope = {
    allowedFiles: declaredFiles,
    forbiddenPaths: SECURITY_PATH_PATTERNS,
    testCommand: parseTestCommand(taskText) ?? 'No test command declared on the task — stop and return needs-guidance.',
    acceptanceCriteria: parseAcceptanceCriteria(taskText),
    dod: parseDefinitionOfDone(taskText),
  };

  const blockedComment = attempt > 1 ? parseLastComment(taskText) : null;
  const reviewPath = path.join(mainCheckoutPath, DISPATCH_SUBDIR, task.id, `intento-${attempt - 1}`, 'review.md');
  const reviewerFindings = attempt > 1 && fs.existsSync(reviewPath) ? fs.readFileSync(reviewPath, 'utf8') : undefined;

  return assembleExecutorPrompt({
    task: taskText,
    hookOutputs,
    skillPaths,
    contract,
    envelope,
    retry: blockedComment ? { blockedComment, reviewerFindings } : undefined,
  });
}

// ── main ────────────────────────────────────────────────────────────────────────

function main(): void {
  const { mainCheckoutPath } = resolveContext({ cwd: process.cwd(), env: { BACKLOG_CWD: process.env.BACKLOG_CWD }, findRepoRoot });
  // Never BACKLOG_CWD-overridden: the code assets lanes.json describes (settings files, worktree
  // slots) belong to THIS machine's aurora-catalyst checkout, regardless of which backlog project
  // BACKLOG_CWD points board data at (see realMaintenanceFs's doc comment).
  const repoRoot = findRepoRoot(process.cwd());
  const dispatchDir = path.join(mainCheckoutPath, DISPATCH_SUBDIR);
  fs.mkdirSync(dispatchDir, { recursive: true });

  const singleFlightFile = path.join(dispatchDir, 'dispatch.lock');
  const singleFlightFs: SingleFlightFs = {
    readLockPid: () => {
      if (!fs.existsSync(singleFlightFile)) {
        return null;
      }
      const raw = fs.readFileSync(singleFlightFile, 'utf8').trim();
      const pid = Number(raw);
      return Number.isFinite(pid) ? pid : null;
    },
    writeLockPid: (pid) => fs.writeFileSync(singleFlightFile, String(pid)),
    removeLock: () => {
      if (fs.existsSync(singleFlightFile)) {
        fs.rmSync(singleFlightFile);
      }
    },
  };

  const acquireResult = acquireSingleFlight(singleFlightFs, process.pid, isProcessAlive);
  if (acquireResult.kind === 'already-running') {
    console.error(`dispatch.ts: another reconciler pass is already running (pid ${acquireResult.pid}); exiting.`);
    process.exit(0);
  }

  try {
    const tasks = loadAllTasks(mainCheckoutPath);
    const laneConfig = loadLaneConfig(path.join(repoRoot, 'scripts/backlog/lanes.json'));
    const maintenance: MaintenanceContext = {
      now: Date.now(),
      ttlMs: 10 * 60_000,
      isPidAlive: isProcessAlive,
      tasks,
      fs: realMaintenanceFs(mainCheckoutPath, repoRoot),
      gh: realGh(),
      backlog: realBacklog(mainCheckoutPath),
      git: realGit(mainCheckoutPath),
      killProcess: (pid) => {
        try {
          process.kill(pid, 'SIGTERM');
        } catch {
          // Already dead — nothing to do.
        }
      },
    };

    const env = { NEW_STATUS: process.env.NEW_STATUS, OLD_STATUS: process.env.OLD_STATUS, BACKLOG_DISPATCH_ACTIVE: process.env.BACKLOG_DISPATCH_ACTIVE };
    const slotsFs = realMaintenanceFs(mainCheckoutPath, repoRoot);

    let remoteBranches: string[] = [];
    try {
      const output = execFileSync('git', ['branch', '-r', '--format=%(refname:short)'], { cwd: repoRoot, encoding: 'utf8' });
      remoteBranches = output
        .split('\n')
        .map((line) => line.trim().replace(/^origin\//, ''))
        .filter(Boolean);
    } catch {
      remoteBranches = [];
    }

    const ctx: RunOnceContext = {
      shouldSelect: shouldDispatchFromCallback(env),
      maintenance,
      tasks,
      slots: slotsFs.readSlots(),
      writeSlots: (registry) => slotsFs.writeSlots(registry),
      mainCheckoutPath,
      currentPid: process.pid,
      attempt: (task) => task.attempts + 1,
      onBlock: (task, guardResult) => {
        realBacklog(mainCheckoutPath).setStatus(task.id, TASK_STATUS.BLOCKED, guardResult.comment);
        notify(`${task.id} blocked: ${guardResult.reason}`, guardResult.comment, runOsascript);
      },
      remoteBranches,
      parentBranchOf: (parentId) => `task/${parentId}`,
      runGit: (args, cwd) => execFileSync('git', args, { cwd, stdio: 'ignore' }),
      writeLock: (lock) => {
        const file = path.join(dispatchDir, 'locks', `${lock.taskId}.json`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(lock, null, 2));
      },
      setInProgress: (taskId) => realBacklog(mainCheckoutPath).setStatus(taskId, TASK_STATUS.IN_PROGRESS),
      resetInjectorCache,
      buildPrompt: (task, attempt) =>
        task.lane === LANE.LOCAL
          ? buildLocalExecutorPrompt(mainCheckoutPath, repoRoot, task, attempt)
          : `trabajemos ${task.id}`, // frontier: same deterministic entry an interactive session uses.
      workerSystemPromptPath: WORKER_SYSTEM_PROMPT_PATH,
      laneConfig,
      loadLocalSettings: (): LocalLaneSettings =>
        JSON.parse(fs.readFileSync(path.join(repoRoot, laneConfig.lanes.local.settings), 'utf8')) as LocalLaneSettings,
      loadFrontierSettings: (): FrontierLaneSettings =>
        JSON.parse(fs.readFileSync(path.join(repoRoot, laneConfig.lanes.frontier.settings), 'utf8')) as FrontierLaneSettings,
      spawnWorker: (launch: Launch) => {
        const result = spawnSync(launch.command, launch.args, {
          cwd: launch.cwd,
          env: { ...process.env, ...launch.env },
          encoding: 'utf8',
          timeout: launch.timeoutMs,
        });
        const lines = (result.stdout ?? '').split('\n').filter((line) => line.trim().length > 0);
        return { lines };
      },
      logPathFor: (taskId, attempt) => path.join(DISPATCH_SUBDIR, taskId, `intento-${attempt}`, 'run.log'),
      buildCloseRunners: (task, attempt, branch) => buildCloseRunners(mainCheckoutPath, repoRoot, task, attempt, branch),
    };

    const result = runOnce(ctx);
    console.log(`dispatch.ts: pass complete — outcome=${result.outcome.kind}`);
  } finally {
    releaseSingleFlight(singleFlightFs);
  }
}

// Guarda de entry-point: el fichero se importa desde entry.ts y otros módulos, que no deben
// disparar un pase real del reconciliador. `fileURLToPath`, no `new URL(...).pathname` — ver
// release-cli.ts para el mismo razonamiento (un espacio en la ruta rompería la comparación).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
