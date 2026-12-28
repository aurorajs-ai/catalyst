/**
 * launch.ts — launch preparation: the dispatcher's configuration, the exact `claude` command of the
 * worker, and the async line-streamed spawn of that command (design.md — Component design, `launch`
 * row: "Build the command, env and prompt; spawn; stream `stream-json` to disk").
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "One worker profile";
 * `specs/headless-harness-execution/spec.md` — "Headless worker launch configuration", "Model of
 * the sub-agents of a worker".
 *
 * Every function here is pure or takes its side effects injected (`onLine`), so the module is
 * unit-testable without a real `claude` process or a real filesystem beyond the temp dirs the tests
 * create — `spawnWorker` is driven against a short-lived `node` process instead.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {
  describePermissionConflict,
  findPermissionConflict,
  grantCovers,
  isDeadBashRule,
  normalizeRule,
  resolveTestCommand,
} from './guards.js';
import {
  type DispatchLimits,
  type SettingsAllowRule,
  type SettingsAllowSource,
  type SlotInfo,
  type Task,
} from './types.js';
import { TASK_ID_ENV, workerEditCommand } from './worker-edit.js';

// ── dispatcher.json (native JSON.parse — no hand-rolled parser to own) ──
//
// A private YAML parser was unowned complexity: JSON needs none, since `JSON.parse` is a native,
// already-owned primitive. The shape-validation helpers below stay — `JSON.parse` guarantees valid
// syntax, not the right field types — but there is no tokenizer/parser left to maintain or test.

function asRecord(value: unknown, path_: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`dispatcher.json: expected an object at "${path_}"`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, path_: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`dispatcher.json: expected a string at "${path_}"`);
  }
  return value;
}

function asNumber(value: unknown, path_: string): number {
  if (typeof value !== 'number') {
    throw new Error(`dispatcher.json: expected a number at "${path_}"`);
  }
  return value;
}

/**
 * `maxBudgetUsd` is the one worker field that is OPTIONAL: on a claude.ai subscription login
 * nothing is billed per token, so Claude Code's cost ESTIMATE is not a real dollar figure and the
 * cap only truncates legitimate work. A
 * machine authenticating with an API key still wants a hard stop, so the field stays supported —
 * absent → `undefined` (no flag emitted), present → must be a positive number, same as every other
 * declared field (zero or negative would silently make `--max-budget-usd` abort the very first
 * turn).
 */
function asOptionalPositiveNumber(value: unknown, path_: string): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = asNumber(value, path_);
  if (parsed <= 0) {
    throw new Error(`dispatcher.json: expected a positive number at "${path_}"`);
  }
  return parsed;
}

/**
 * A GitHub user login: 1-39 characters, alphanumerics and single interior hyphens, never leading or
 * trailing. This is GitHub's own rule, not a guess.
 */
const GITHUB_LOGIN = /^[A-Za-z\d](?:[A-Za-z\d]|-(?=[A-Za-z\d])){0,38}$/;

/** A team slug, the second half of the `org/team` form `gh --add-reviewer` also accepts. */
const GITHUB_TEAM_SLUG = /^[A-Za-z\d][A-Za-z\d._-]{0,99}$/;

/**
 * `harnessReviewer` is the one top-level field that is OPTIONAL, same reasoning as `maxBudgetUsd`
 * (design.md decision 8, T-31): the dispatcher opens every pull request as the same account, so
 * `gh pr create --reviewer <self>` — and the equivalent `pr edit` — fails when the reviewer named IS
 * the author. Absent → `undefined` (no reviewer call attempted, recorded once instead).
 *
 * Present → validated for its SHAPE, not merely for being a string. The value becomes an argv TOKEN
 * in `gh pr edit <branch> --add-reviewer <value>` (`close.ts`'s `buildPrReviewerArgs`). No shell is
 * involved, so this is not injection — but `gh` parses a token starting with `-` as a FLAG, so a
 * handle like `--add-label` or `-R owner/other` would silently become a second option on the
 * dispatcher's own command line. `resolveTestCommand` validates the other operator-supplied string
 * this process spawns for exactly the same reason, with the same anchored, non-dash first character
 * (`guards.ts`'s `PACKAGE_NAME`); this is that discipline applied here.
 *
 * Two accepted shapes, both of them things `--add-reviewer` really takes: a user login, and an
 * `org/team-slug`.
 */
function asOptionalGitHubHandle(value: unknown, path_: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const handle = asString(value, path_);
  const [login, teamSlug, ...rest] = handle.split('/');
  const isUserLogin = rest.length === 0 && teamSlug === undefined && GITHUB_LOGIN.test(login);
  const isTeamHandle =
    rest.length === 0 &&
    teamSlug !== undefined &&
    GITHUB_LOGIN.test(login) &&
    GITHUB_TEAM_SLUG.test(teamSlug);
  if (!isUserLogin && !isTeamHandle) {
    throw new Error(
      `dispatcher.json: expected a GitHub handle ("octocat" or "org/team-slug") at "${path_}", got ${JSON.stringify(handle)}`,
    );
  }
  return handle;
}

function asStringArray(value: unknown, path_: string): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`dispatcher.json: expected an array at "${path_}"`);
  }
  return value.map((item, index) => asString(item, `${path_}[${index}]`));
}

/**
 * `orphanInProgressThresholdHours` accepts `0` on purpose (defect 12, 2026-09-08) — see that
 * field's own JSDoc on `DispatcherConfig`. A NEGATIVE value has no sane reading as a duration: silently
 * treating it as "even more aggressive than 0" is not a threshold an operator would configure on
 * purpose, so it is rejected here, at load time, same as every other malformed field.
 */
function asNonNegativeNumber(value: unknown, path_: string): number {
  const parsed = asNumber(value, path_);
  if (parsed < 0) {
    throw new Error(`dispatcher.json: expected a non-negative number at "${path_}"`);
  }
  return parsed;
}

export interface WorkerProfile {
  settings: string;
  /** The concurrency cap — `dispatchLimitsFrom` turns it into guard 6's capacity. */
  maxParallel: number;
  /** The model of every worker, by its full name: an alias would move to the next one on its own. */
  model: string;
  /**
   * The model of a sub-agent that declares none. A model an agent definition or an agent call
   * declares is kept, and the built-in `Explore` and `Plan` agents inherit the worker's.
   */
  subagentModel: string;
  maxTurns: number;
  /**
   * A hard dollar stop on Claude Code's cost ESTIMATE, or `undefined` to omit it. Set a number when
   * the machine authenticates with an API key and a real dollar cap matters; omit it on a
   * subscription login, where the estimate is not billed and the cap only truncates legitimate work
   * — `maxTurns` and `timeoutMinutes` are the guards that always apply regardless.
   */
  maxBudgetUsd?: number;
  timeoutMinutes: number;
}

export interface DispatcherConfig {
  slotsRoot: string;
  slots: string[];
  /** The dispatch attempt ceiling — `dispatchLimitsFrom` turns it into guard 5's cap. */
  attempts: number;
  /**
   * T-8 point 10's threshold, in hours: how long an `In Progress` task may carry no lock, no slot
   * and no attempt directory before the maintenance sweep's step 3c blocks it as an orphan.
   * `dispatch.ts` converts this to ms via `resolveOrphanInProgressThresholdMs` and passes it as
   * `MaintenanceContext.orphanInProgressThresholdMs` — see that field's own JSDoc for why the
   * sweep step it gates is a no-op until this is wired. MANDATORY: `dispatcher.json` is the only source
   * of truth for this value — there is no code-level fallback, so omitting it from the file is a
   * load-time error, not a silent default.
   *
   * `0` is a legal, DELIBERATE value (defect 12, 2026-09-08): it is what an operator writes to turn
   * the whole sweep off, and `resolveOrphanInProgressThresholdMs` is where that reads as "disabled"
   * rather than as a 0 ms threshold — the most aggressive setting a config could produce, which a
   * bare multiplication used to make it instead. `loadDispatcherConfig` rejects a NEGATIVE value outright:
   * a duration cannot be negative, and silently treating one as "even more aggressive than 0" is not
   * a threshold anyone would configure on purpose.
   */
  orphanInProgressThresholdHours: number;
  /**
   * The human-review mark's optional reviewer handle (T-31, design.md decision 8) — see
   * `asOptionalGitHubHandle`'s own doc comment for why it ships unset, and for the shape it must
   * take. `dispatch.ts` threads it into
   * `buildCloseRunners`, whose `openPr` runner reads it.
   */
  harnessReviewer?: string;
  worker: WorkerProfile;
}

/** Reads and parses `dispatcher.json` into a typed `DispatcherConfig`. */
export function loadDispatcherConfig(configPath: string): DispatcherConfig {
  const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
  const worker = asRecord(parsed.worker, 'worker');

  return {
    slotsRoot: asString(parsed.slotsRoot, 'slotsRoot'),
    slots: asStringArray(parsed.slots, 'slots'),
    attempts: asNumber(parsed.attempts, 'attempts'),
    orphanInProgressThresholdHours: asNonNegativeNumber(
      parsed.orphanInProgressThresholdHours,
      'orphanInProgressThresholdHours',
    ),
    harnessReviewer: asOptionalGitHubHandle(parsed.harnessReviewer, 'harnessReviewer'),
    worker: {
      settings: asString(worker.settings, 'worker.settings'),
      maxParallel: asNumber(worker.maxParallel, 'worker.maxParallel'),
      model: asString(worker.model, 'worker.model'),
      subagentModel: asString(worker.subagentModel, 'worker.subagentModel'),
      maxTurns: asNumber(worker.maxTurns, 'worker.maxTurns'),
      maxBudgetUsd: asOptionalPositiveNumber(worker.maxBudgetUsd, 'worker.maxBudgetUsd'),
      timeoutMinutes: asNumber(worker.timeoutMinutes, 'worker.timeoutMinutes'),
    },
  };
}

/**
 * Converts `DispatcherConfig.orphanInProgressThresholdHours` into what
 * `MaintenanceContext.orphanInProgressThresholdMs` expects. Defect 12 (2026-09-08): `0` — already
 * validated non-negative by `loadDispatcherConfig` — is the value an operator reaches for to turn the
 * whole orphan sweep OFF, and `dispatch.ts` used to convert it with a bare multiplication, landing
 * `0` ms as the threshold instead: the MOST aggressive setting a config could produce (`ageMs <= 0`
 * is false for any real task age, so step 3c blocked every orphan candidate on its very first
 * pass), not the least. `0` here maps to `undefined` — step 3c's own "disabled entirely" signal
 * (see that field's JSDoc on `MaintenanceContext`). Any other value (already non-negative) converts
 * to ms as-is; `undefined` is never a legal input to this function — the field itself always
 * carries a real number once `loadDispatcherConfig` has run (default or declared).
 */
export function resolveOrphanInProgressThresholdMs(hours: number): number | undefined {
  return hours === 0 ? undefined : hours * 3_600_000;
}

/**
 * The dispatch caps, read off the loaded config. Guard 5 (`attempts`), guard 6 and `acquireSlot`
 * (`maxParallel`) all take their numbers from here, so editing `dispatcher.json` actually changes
 * what the dispatcher does — the three used to read module constants, which made those fields
 * decoration.
 */
export function dispatchLimitsFrom(config: DispatcherConfig): DispatchLimits {
  return {
    maxParallel: config.worker.maxParallel,
    maxAttempts: config.attempts,
  };
}

// ── buildLaunch ────────────────────────────────────────────────────────────────

/**
 * The worker's settings file. It declares NO `model`: `dispatcher.json` owns it and the launch
 * passes it as `--model`, so a `model` here would be a second source of truth that never wins.
 * Everything else Claude Code understands is honoured: `permissions` become
 * `--allowedTools`/`--disallowedTools`, and `env` is injected into the spawn.
 */
export interface WorkerSettings {
  env?: Record<string, string>;
  permissions?: { allow?: string[]; deny?: string[] };
}

/**
 * Env forced on every headless worker, spread LAST over the settings file's own `env` so that file
 * cannot override it. Measured 2026-09-15 on Claude Code 2.1.272: a headless `-p` session ends its own
 * turn the moment the model stops, killing a backgrounded Bash call immediately, while a
 * backgrounded Agent survives at most one extra relay turn before longer work is killed too (the
 * kill is a `task_updated` event whose `patch.status` reads `"killed"`). This undocumented
 * variable makes both tools run synchronously instead, so the work survives.
 */
const HEADLESS_FORCED_ENV = {
  CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1',
} as const satisfies Record<string, string>;

export interface Launch {
  command: string;
  args: string[];
  env: Record<string, string>;
  cwd: string;
  timeoutMs: number;
}

/**
 * The `backlog` access a worker gets: ONE command, the dispatcher-owned wrapper
 * (`worker-edit.ts`), bound to its own task id — it both reads the task (`--view`) and writes to
 * it, never the CLI directly.
 *
 * The raw write was granted here in two earlier shapes, and both were wider than they read:
 *
 *   - a bare `Bash(backlog task edit:*)` let a worker edit, comment on and re-status ANY task on
 *     the board, including moving another one to `Queued` for the dispatcher to pick up;
 *   - one rule per allowed flag (`Bash(backlog task edit <id> --notes:*)`) fixed the id and the
 *     first flag — but a rule matches a PREFIX and cannot narrow what comes AFTER it, so
 *     `--notes x --status Done` matched: the worker could still set its own task to `Done` and
 *     rewrite the very acceptance criteria the pre-PR gate judges it against.
 *
 * The READ was a second rule for the same reason it is now a wrapper flag: `Bash(backlog task view
 * <id>:*)` is a prefix too, and a command line that merely STARTS with it matched — so the narrow
 * write channel sat next to an open-ended one.
 *
 * The wrapper is the barrier because it reads the WHOLE argv before anything reaches the CLI; the
 * close's `checkBoardIntegrity` is the detector behind it. The granted path is the MAIN checkout's
 * copy: the slot's `scripts/` is a directory the worker could write to if a deny rule ever failed
 * to match.
 */
export function backlogRulesForTask(taskId: string, mainCheckoutPath: string): string[] {
  return [`Bash(${workerEditCommand(mainCheckoutPath, taskId)}:*)`];
}

/**
 * The Bash rule for the task's OWN test command, or nothing when it declared none — or one the
 * close would refuse to run anyway (`resolveTestCommand` is the single allowlist; granting a rule
 * for a command the close then refuses would be a permission nobody can use).
 *
 * Granted per launch rather than as a standing `Bash(pnpm --filter * test*)` in the worker settings:
 * that trailing glob matched every pnpm subcommand whose words happened to line up, while TDD is
 * mandatory when a task changes behavior and the executor needs exactly one command to run.
 */
export function testCommandRuleForTask(declared: string | null): string[] {
  const resolved = resolveTestCommand(declared);
  return resolved.kind === 'ok'
    ? [`Bash(${[resolved.command, ...resolved.args.map(requoteIfSpaced)].join(' ')}:*)`]
    : [];
}

/**
 * Puts back the quotes `resolveTestCommand`'s tokenizer removed. A declared
 * `pnpm --filter backend test "my file.spec.ts"` comes back as an argv whose last entry carries a
 * space, and re-joining that on a bare space produces a rule for a command line nobody will ever
 * run — the worker is told to run one string and granted a different one.
 */
function requoteIfSpaced(arg: string): string {
  return /\s/.test(arg) ? `"${arg}"` : arg;
}

// ── The allow list a worker also loads from its settings sources ──────────────
//
// The launch names its settings sources explicitly (`user,project`), because it runs the FULL
// harness and needs the project's hooks. Measured (T-5, 2026-09-07): with no `--setting-sources`
// a worker gets the DEFAULT set (user + project + the local overlay), even under `--bare`, and that
// executor duly ran `python3 -c` — writing a file in the MAIN checkout, outside its slot — plus
// `npx prettier` and `pnpm exec prettier`, through rules its own allow list granted nowhere.
//
// What a worker may not inherit is `.claude/settings.local.json`, the file a person's
// click-approvals accumulate in: measured on this machine it holds 61 rules, `Bash(git *)`,
// `Bash(pnpm *)` and `Bash(python3 -c *)` among them — every git and every pnpm subcommand,
// including the ones the launch deliberately withholds — and since Claude Code 2.1.211 a worktree
// reads the MAIN checkout's copy, so a slot would inherit it whole. Excluded at the source: not
// loaded, therefore nothing to subtract, and no dilemma between revoking a reviewed grant and
// refusing the launch.
//
// The user file also loads; measured on this machine its `enabledPlugins` merely duplicates what
// the project file already turns on for every plugin `check-required-setup.ts` requires, so that
// alone would not justify loading it. What it uniquely contributes here is its own `hooks`, its
// `mcpServers` entry, its `model` override, and the enablement of plugins the project file does not
// require (`.mcp.json` is not a settings source and loads anyway).
//
// Whatever DOES load still brings its `permissions.allow` with it, and `--allowedTools` ADDS to
// what that grants rather than replacing it. So writing the worker's allowance out explicitly
// bounds only what the LAUNCH grants. A deny is the only thing that takes an allow away — Claude
// Code evaluates deny rules before allow rules from ANY source — so each launch composes one deny
// per rule its sources contribute and it does not grant.

/** `.claude/settings.json`, relative to a checkout root or to a home directory. */
export const SETTINGS_RELATIVE_PATH = '.claude/settings.json';

/**
 * The settings sources a worker loads, in the order Claude Code reads them. ONE list, used twice:
 * `settingSourcesFlag` joins it into the `--setting-sources` value the launch passes, and
 * `settingsSourcePaths` turns it into the files the deny list is subtracted from — so the flag and
 * the subtraction cannot describe different sets. The click-approval overlay (`local`) is absent on
 * purpose.
 */
export const WORKER_SETTING_SOURCES: readonly SettingsAllowSource[] = ['user', 'project'];

/** The exact `--setting-sources` value the launch passes. */
export function settingSourcesFlag(): string {
  return WORKER_SETTING_SOURCES.join(',');
}

/** One loadable settings file, tagged with WHICH of the two sources it is. */
export interface SettingsSource {
  source: SettingsAllowSource;
  path: string;
}

/** Where each settings source lives: the user file in the home directory, the project file in a checkout. */
const SETTINGS_SOURCE_FILE: Record<
  SettingsAllowSource,
  (checkoutPath: string, homeDir: string) => string
> = {
  user: (_checkoutPath, homeDir) => path.join(homeDir, SETTINGS_RELATIVE_PATH),
  project: (checkoutPath) => path.join(checkoutPath, SETTINGS_RELATIVE_PATH),
};

/**
 * The settings files the worker loads, in the order Claude Code reads them, matching the
 * `--setting-sources` value rule for rule. The checkout is the DISPATCHER's own, never the slot:
 * the list that bounds a worker cannot be a file that worker edits, and both operands of the
 * subtraction must come from the same place.
 */
export function settingsSourcePaths(checkoutPath: string, homeDir: string): SettingsSource[] {
  return WORKER_SETTING_SOURCES.map((source) => ({
    source,
    path: SETTINGS_SOURCE_FILE[source](checkoutPath, homeDir),
  }));
}

/**
 * The union of `permissions.allow` across the given settings sources, in load order and without
 * duplicates: what the loaded files grant this worker, as one list to subtract from.
 *
 * Each rule keeps the source it came from, because a path glob means different things in the two
 * files: `Edit(**)` in the project file is the checkout the worker runs in, and in the USER file it
 * is the whole home directory. A rule two sources both declare keeps the FIRST — the user file, the
 * wider reading of the two, which is the one guard 1b must not lose.
 */
export function loadSettingsAllowRules(sources: readonly SettingsSource[]): SettingsAllowRule[] {
  const byRule = new Map<string, SettingsAllowRule>();
  for (const { source, path: settingsPath } of sources) {
    for (const rule of readAllowRules(settingsPath)) {
      if (!byRule.has(rule)) {
        byRule.set(rule, { rule, source });
      }
    }
  }
  return [...byRule.values()];
}

/**
 * Reads `permissions.allow` out of ONE settings file. Missing file → no rules, because there is
 * then nothing for the harness to load either. Unreadable or wrong-shaped → throws: "I cannot parse
 * it" is not "it grants nothing", and treating it as empty would hand the worker every rule the
 * file holds with no deny to cancel them.
 */
function readAllowRules(settingsPath: string): string[] {
  if (!fs.existsSync(settingsPath)) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  } catch (error) {
    throw new Error(
      `launch.ts: cannot parse ${settingsPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const allow = (parsed as { permissions?: { allow?: unknown } } | null)?.permissions?.allow;
  if (allow === undefined || allow === null) {
    return [];
  }
  if (!Array.isArray(allow) || allow.some((rule) => typeof rule !== 'string')) {
    throw new Error(
      `launch.ts: ${settingsPath} declares a permissions.allow that is not a list of strings`,
    );
  }
  return (allow as string[]).map(normalizeRule);
}

/**
 * The deny rules that cancel the loaded allow list for a worker that loads it: every rule those
 * settings sources contribute and the launch does not grant itself.
 *
 * "Does not grant" is not string inequality. A deny is COARSE — it outranks every allow — so
 * denying `Bash(openspec status:*)` because it is not spelled like the worker's `Bash(openspec:*)`
 * would revoke the launch's own grant, and with it the SDD flow a `path:sdd` task runs. A project
 * rule the granted list already covers more broadly grants nothing new and is skipped.
 *
 * The overlaps with no safe answer are `guards.ts`'s `findPermissionConflict`, and guard 1b decides
 * them BEFORE a slot is acquired: a rule broader than one this launch grants (the project's
 * `Bash(pnpm test:hooks:*)` over a task whose test command is `pnpm test:hooks <file>`) is either
 * denied, revoking the task's own test grant, or kept, handing the worker a runner that executes
 * files out of a tree it can write to. The throw here is the last-resort invariant behind that
 * guard, for a caller that composed a launch without evaluating it.
 *
 * `grantedAllow` is the WHOLE granted surface — the worker's allow list plus the per-task grants —
 * for exactly that reason: the per-task test rule is a grant a project rule can swallow.
 */
export function settingsAllowRulesToDeny(
  settingsAllow: readonly SettingsAllowRule[],
  grantedAllow: readonly string[],
): string[] {
  const conflict = findPermissionConflict(settingsAllow, grantedAllow);
  if (conflict !== null) {
    throw new Error(`launch.ts: ${describePermissionConflict(conflict)}`);
  }
  const granted = grantedAllow.map(normalizeRule);
  const deny = new Set<string>();
  for (const rule of settingsAllow.map((entry) => normalizeRule(entry.rule))) {
    if (!granted.some((grant) => grantCovers(grant, rule))) {
      deny.add(rule);
    }
  }
  return [...deny];
}

/**
 * The WHOLE surface a launch grants this task: the worker's own allow list plus the two per-task
 * grants — the `worker-edit.ts` wrapper bound to the task id, and the task's validated test command.
 *
 * One function because the list is needed twice, in two different modules: guard 1b compares it
 * against the loaded settings rules BEFORE a slot is taken, and `buildLaunch` writes it into
 * `--allowedTools`. Composed separately, the two could disagree — and then the guard would have
 * approved a surface the launch does not grant, or the launch would grant one nobody compared.
 */
export function composeGrantedAllow(
  task: Task,
  workerAllow: readonly string[],
  mainCheckoutPath: string,
): string[] {
  return [
    ...new Set([
      ...workerAllow,
      ...backlogRulesForTask(task.id, mainCheckoutPath),
      ...testCommandRuleForTask(task.testCommand),
    ]),
  ];
}

/** A rule granting the `Read` tool — bare, or path-scoped as `Read(<glob>)`. */
const READ_RULE = /^Read(?:\(|$)/;
/** A rule granting a file WRITE — `Edit`/`Write`, bare or path-scoped. */
const WRITE_RULE = /^(?:Edit|Write)(?:\(|$)/;

/**
 * Asserts the worker's allow list — minus the per-task rules every launch adds on top — actually
 * grants the two capabilities a coding worker cannot work without.
 *
 * "The list is non-empty" was the wrong question. Under `--permission-mode dontAsk` a tool with no
 * allow rule is DENIED, and a list of `Bash(...)`/`mcp__*` rules is non-empty while holding not one
 * file tool: a list like that passed the old check and then left no way to open a file, let alone
 * change one — an attempt that burns its whole budget being denied. So the check names the
 * capabilities: at least one read rule and at least one write rule, or the caller blocks the task
 * with this reason instead of dispatching a worker that cannot do the job.
 */
function assertGrantsFileAccess(workerRules: readonly string[]): void {
  const missing = [
    workerRules.some((rule) => READ_RULE.test(rule)) ? null : 'lectura (Read)',
    workerRules.some((rule) => WRITE_RULE.test(rule)) ? null : 'escritura (Edit/Write)',
  ].filter((capability): capability is string => capability !== null);

  if (missing.length > 0) {
    throw new Error(
      `launch.ts: the worker's allow list grants no ${missing.join(' nor ')}; refusing to dispatch. ` +
        'Check the worker settings file and .claude/settings.json.',
    );
  }
}

/**
 * Refuses to build a launch whose worker settings carry a dead Bash rule — a mid-rule `*` combined
 * with a trailing `:*` (`isDeadBashRule`, guards.ts). Measured (T-7, 2026-09-07): that shape
 * matches nothing at all, so a rule spelled that way is not a narrow grant a reviewer approved, it
 * is a silent hole — the settings file reads as if it grants a scoped command and actually grants
 * nothing, with no visible symptom until the declared command is refused at runtime for a reason
 * nobody can see in the settings file. Checked over BOTH the allow and the deny list of the
 * worker's OWN settings file, before either becomes part of the launch — a project/user rule loaded
 * through `--setting-sources` is a different file this dispatcher does not own and is out of scope
 * here.
 */
function assertNoDeadBashRules(rules: readonly string[]): void {
  const dead = rules.filter(isDeadBashRule);
  if (dead.length > 0) {
    throw new Error(
      `launch.ts: the worker settings carry a dead Bash rule (a mid-rule "*" combined with a trailing ` +
        `":*" matches nothing — measured 2026-09-07): ${dead.join(', ')}. Rewrite it as an exact-form/` +
        'with-arguments glob pair instead (e.g. `Bash(cmd * sub)` + `Bash(cmd * sub *)`).',
    );
  }
}

/**
 * The worker's own system prompt must be an ABSOLUTE path (T-31 round 4). `cwd` below is the SLOT, so
 * a relative `--append-system-prompt-file` is read FROM the slot: the attempt supplies the brief that
 * binds it. Asserted HERE, where the argv is built, rather than in the producer: the property belongs
 * to the flag, not to one way of computing its value.
 *
 * A throw aborts the launch: the abort path releases the slot and blocks the task, which is the right
 * outcome for a worker whose brief cannot be trusted — the same discipline as the dead-Bash-rule and
 * file-access assertions above.
 */
function assertAbsoluteWorkerSystemPrompt(promptPath: string): void {
  if (!path.isAbsolute(promptPath)) {
    throw new Error(
      `launch.ts: the worker's --append-system-prompt-file must be an ABSOLUTE path; got ` +
        `"${promptPath}". The worker runs with cwd = the slot, so a relative path would read its own ` +
        'system prompt out of the tree it is writing.',
    );
  }
}

export interface BuildLaunchInput {
  task: Task;
  slot: SlotInfo;
  attempt: number;
  prompt: string;
  mainCheckoutPath: string;
  /**
   * The file appended to the worker's system prompt (`--append-system-prompt-file`): this attempt's
   * RENDERED addendum (`prompt.ts`'s `buildWorkerAddendum`, written under the attempt directory).
   * The harness gives the worker `CLAUDE.md`, which describes an interactive session and knows
   * nothing about the `worker-edit.ts` wrapper — so without it the worker reached for
   * `backlog task edit`, was denied, and left every acceptance criterion unticked for the close's
   * gate to fail.
   */
  workerSystemPromptPath: string;
  profile: WorkerProfile;
  settings: WorkerSettings;
  /**
   * Every `permissions.allow` rule the loaded settings sources contribute to THIS worker — the
   * union of the user and project files (`loadSettingsAllowRules` over `settingsSourcePaths`).
   * Required rather than optional: a launch that forgets it silently reopens every rule those files
   * hold, which is the whole reason the deny list below is computed.
   *
   * Read from the dispatcher's own checkout, never from the slot — the worker cannot be the source
   * of the list that bounds it. `.claude/settings.json` is in `guards.ts`'s hard list
   * (`SLOT_EXECUTED_PATHS`, `close.ts` reads it) and the worker settings deny writing it, but "the
   * file it edited decides what it may do" is not a property to rest on two other mechanisms
   * holding.
   */
  settingsAllow: readonly SettingsAllowRule[];
}

/**
 * Builds the worker's exact `claude` command: flags in the design-mandated order, env carrying the
 * dispatcher's own sentinel vars plus the settings file's env (Phase 1 spike 1.1's finding:
 * spawn-env is the default injection mechanism, NOT `--settings`, which stays a validated
 * fallback), `cwd` set to the slot, and `timeoutMs` from the profile's `timeoutMinutes`. Pure — no
 * filesystem or process access.
 */
export function buildLaunch(input: BuildLaunchInput): Launch {
  assertAbsoluteWorkerSystemPrompt(input.workerSystemPromptPath);
  const baseEnv: Record<string, string> = {
    BACKLOG_DISPATCH_ACTIVE: '1',
    BACKLOG_CWD: input.mainCheckoutPath,
    // Read back by `worker-edit.ts` as the id every board write must name — through the constant
    // that module owns, so the two cannot drift. The permission rule pins the id too, but a wrapper
    // taking the expected id from its own argv would compare it to itself.
    [TASK_ID_ENV]: input.task.id,
    CLAUDE_PROJECT_DIR: input.slot.path,
  };

  const permissions = input.settings.permissions;
  // ALWAYS both flags, even when either list is empty. `--permission-mode dontAsk` with no
  // `--allowedTools` is not "the defaults" — it is unrestricted, and a worker running with every
  // tool available is exactly what the deny list exists to prevent.
  // The WORKER SETTINGS FILE and nothing else. This list used to be the repo's own
  // `.claude/settings.json` allowlist minus a deny-by-prefix filter, on the theory that the rules
  // people maintain should stay one list — but a subtraction over a list somebody else maintains
  // reopens with every rule they add: the filter had to be right about commands that did not exist
  // when it was written, and was silently wrong the moment one did. The allowance is now written out
  // in `worker.settings.json`, where what SURVIVES review is the list itself.
  const workerRules = [...new Set(permissions?.allow ?? [])];
  assertNoDeadBashRules([...workerRules, ...(permissions?.deny ?? [])]);
  assertGrantsFileAccess(workerRules);
  const allow = composeGrantedAllow(input.task, workerRules, input.mainCheckoutPath);
  // The settings file's static deny list PLUS one deny per rule the loaded settings sources
  // contribute and this launch does not grant. `--allowedTools` adds to the settings files the
  // worker loads on purpose; a deny is what removes an allow from any source, so the explicit allow
  // list above only becomes the whole surface once the rest of those sources is denied out.
  const deny = [
    ...new Set([
      ...(permissions?.deny ?? []).map(normalizeRule),
      ...settingsAllowRulesToDeny(input.settingsAllow, allow),
    ]),
  ];
  const args = [
    '-p',
    input.prompt,
    // The settings sources this worker inherits, named rather than defaulted. The default loads
    // `.claude/settings.local.json` too — a person's click-approvals, which on this machine grant
    // `Bash(git *)` and `Bash(pnpm *)`, and which a worktree reads from the MAIN checkout since
    // Claude Code 2.1.211. A headless worker must never inherit that file; `user,project` keeps what
    // it does need (the project hooks; the user file's own hooks/mcpServers/model — see the
    // section comment above) and stops there.
    '--setting-sources',
    settingSourcesFlag(),
    // Measured 2026-09-09 (`claude -p "ok" --output-format stream-json --verbose --max-turns 1
    // --model haiku`, reading the `system`/`init` event): without this flag, the worker's init event
    // listed 101 tools, 68 of them `mcp__*`. `mcp_servers` declared six entries (chrome-devtools,
    // context7, backlog, spartan-ng-mcp, angular-cli, thesvg), but only four actually supplied a
    // tool — chrome-devtools 29, backlog 20, spartan-ng-mcp 14, angular-cli 5, summing to the 68 —
    // while context7 was `status: "failed"` and thesvg `status: "pending"`, neither contributing
    // one. With the flag: 30 tools, 0 of them `mcp__*`, no declared servers at all. The 26 allow
    // rules the settings file held then granted none of those 68 tools, so they were loaded only to
    // be denied by omission under `--permission-mode dontAsk` — the flag removes that dead weight at
    // the source instead of leaving the allowlist as the only barrier.
    '--strict-mcp-config',
    '--append-system-prompt-file',
    input.workerSystemPromptPath,
    '--permission-mode',
    'dontAsk',
    '--allowedTools',
    allow.join(' '),
    '--disallowedTools',
    deny.join(' '),
    '--max-turns',
    String(input.profile.maxTurns),
    // Omitted entirely when the profile carries no value (a subscription login, where the estimate
    // is not billed) — never emitted as `--max-budget-usd undefined`, which is not a flag Claude
    // Code parses as "no cap".
    ...(input.profile.maxBudgetUsd === undefined
      ? []
      : ['--max-budget-usd', String(input.profile.maxBudgetUsd)]),
    '--output-format',
    'stream-json',
    '--verbose',
    '--model',
    input.profile.model,
  ];
  return {
    command: 'claude',
    args,
    // The two forced values go LAST, so the settings file's `env` cannot replace them.
    env: {
      ...baseEnv,
      ...(input.settings.env ?? {}),
      ...HEADLESS_FORCED_ENV,
      CLAUDE_CODE_SUBAGENT_MODEL: input.profile.subagentModel,
    },
    cwd: input.slot.path,
    timeoutMs: input.profile.timeoutMinutes * 60_000,
  };
}

// ── spawnWorker: async, line-streamed ─────────────────────────────────────────

/**
 * Every environment key the dispatcher must NOT hand a child. The reconciler is itself launched
 * from a Claude Code session, so its own process env carries the account's `ANTHROPIC_*`
 * credentials and `CLAUDE_CODE_*` state. Inheriting them hands the worker a live API key, and
 * `CLAUDE_CODE_*` leaks the PARENT session's identity into a headless child. The launch's own `env`
 * is layered back on top afterwards.
 */
const INHERITED_ENV_DENY = /^(ANTHROPIC_|CLAUDE_CODE_)/;

/**
 * Every OTHER credential a worker must not inherit. The reconciler runs from a developer's session
 * or from launchd, so its env is whatever that shell exports — and a worker holding one of these
 * reaches straight past the worker's deny list: `GITHUB_TOKEN`/`GH_TOKEN` push and open PRs through
 * the API with no `gh` binary involved, `NPM_TOKEN`/`NODE_AUTH_TOKEN` publish, and the SOPS and
 * cloud keys decrypt this repo's own secrets. Prefix-matched by vendor, plus a suffix rule for the
 * names that only their ENDING identifies (`*_TOKEN`, `*_SECRET`, `*_PASSWORD`, `*_API_KEY`,
 * `*_PRIVATE_KEY`) — anchored at the end so an ordinary `TOKEN_BUDGET` still travels.
 */
const CREDENTIAL_ENV_PREFIX_DENY =
  /^(GH_|GITHUB_|NPM_|NODE_AUTH_|SOPS_|AWS_|AZURE_|GOOGLE_|OPENAI_)/;
const CREDENTIAL_ENV_SUFFIX_DENY = /(TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY)$/i;

/** Whether an env key names a credential no dispatched child needs. */
function isCredentialEnvKey(key: string): boolean {
  return CREDENTIAL_ENV_PREFIX_DENY.test(key) || CREDENTIAL_ENV_SUFFIX_DENY.test(key);
}

/** `process.env` minus every key the dispatcher must not pass on. Pure, so it is testable. */
export function sanitizeInheritedEnv(
  parentEnv: NodeJS.ProcessEnv = process.env,
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(parentEnv)) {
    if (value !== undefined && !INHERITED_ENV_DENY.test(key) && !isCredentialEnvKey(key)) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export interface SpawnWorkerHooks {
  /**
   * Called with the CHILD's pid the moment it exists. The dispatch lock records this as
   * `workerPid`: without it, cancelling a task kills the reconciler process itself and leaves the
   * `claude` worker orphaned, still writing to the slot nobody is watching any more.
   */
  onSpawn?: (pid: number) => void;
}

/**
 * Spawns the worker described by `launch` and resolves when it exits, feeding every stdout LINE to
 * `onLine` as it arrives.
 *
 * `detached: true` puts the worker in its OWN process group. A `claude` worker spawns children of
 * its own (hooks, `pnpm test`, sub-agents); killing only its pid leaves those running and holding
 * the slot. With a group, one `process.kill(-pid)` reaches the whole tree.
 *
 * Async, not `spawnSync`, and that is the point: the reconciler drops its single-flight lock as
 * soon as the slot is taken, so a blocking wait here would still pin the whole dispatcher to one
 * worker for up to the worker timeout — making the cap of 2 unreachable, stalling the
 * close's `drain`, and starving the maintenance pass that is supposed to be able to cancel this
 * very worker. Line-oriented via `readline` rather than raw chunks, because a `stream-json` event
 * routinely exceeds a pipe chunk and half a JSON object is not an event.
 *
 * Never rejects: a non-zero exit, a missing binary, or the wall-clock timeout all resolve with
 * whatever lines were emitted, and the close classifies that partial stream (a stream with no
 * terminal `result` event is a crash — `render.ts`'s `classifyStreamOutcome`). A rejection here
 * would skip the save-work-before-release path entirely, which is the one thing design.md decision
 * (k) forbids.
 */
export function spawnWorker(
  launch: Launch,
  onLine: (line: string) => void,
  hooks: SpawnWorkerHooks = {},
): Promise<void> {
  return new Promise((resolve) => {
    const child = spawn(launch.command, launch.args, {
      cwd: launch.cwd,
      env: { ...sanitizeInheritedEnv(), ...launch.env },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    });

    if (child.pid !== undefined) {
      hooks.onSpawn?.(child.pid);
    }

    const timer = setTimeout(() => killProcessTree(child.pid), launch.timeoutMs);
    readline.createInterface({ input: child.stdout }).on('line', onLine);
    child.stderr.on('data', (chunk: Buffer) => process.stderr.write(chunk));

    const finish = (): void => {
      clearTimeout(timer);
      resolve();
    };
    child.on('close', finish);
    child.on('error', (error) => {
      console.error(`launch.ts: worker spawn failed (${launch.command}):`, error.message);
      finish();
    });
  });
}

/**
 * SIGTERMs a worker's whole process GROUP, falling back to the single pid when the group is gone
 * (or was never created — a child that failed to spawn has no pid at all). Exported so the
 * maintenance pass's cancellation step kills exactly what `spawnWorker` created.
 */
export function killProcessTree(
  pid: number | undefined,
  kill: (target: number) => void = defaultKill,
): void {
  if (pid === undefined) {
    return;
  }
  try {
    kill(-pid); // negative pid = the whole process group (see `detached: true` above).
  } catch {
    try {
      kill(pid);
    } catch {
      // Already gone — nothing to do.
    }
  }
}

function defaultKill(target: number): void {
  process.kill(target, 'SIGTERM');
}

// ── Per-attempt injector cache reset (Phase 1 spike 1.3 finding) ──────────────

/**
 * `business-rules-injector.ts` writes `.claude/.cache/br-injected.json`, a running set of
 * already-injected rule ids that persists across invocations outside a real session (no
 * SessionStart hook to wipe it in a dispatched worker). Without resetting it before each dispatch
 * attempt, a rule injected for a previous task on this slot silently fails to surface again.
 */
export function resetInjectorCache(slotDir: string): void {
  const cacheFile = path.join(slotDir, '.claude', '.cache', 'br-injected.json');
  if (fs.existsSync(cacheFile)) {
    fs.rmSync(cacheFile);
  }
}
