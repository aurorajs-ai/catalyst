/**
 * worker-edit.ts — the dispatcher-owned wrapper a dispatched worker writes to its own board task
 * through, and the pure validator behind it.
 *
 * It exists because a Claude Code permission rule matches a PREFIX and cannot narrow what follows
 * it: `Bash(backlog task edit T-12 --notes:*)` admits `--notes x --status Done`, so the four
 * per-flag grants this replaced were only as narrow as they looked. The worker is granted ONE
 * command — this script, bound to its own task id — and everything after that prefix is read here,
 * as a whole argv, before anything reaches the `backlog` CLI.
 *
 * The launch grant names the MAIN checkout's copy (`launch.ts`'s `backlogRulesForTask`), never the
 * slot's: the slot's `scripts/` is a directory the worker could write to if a deny rule ever failed
 * to match, and a barrier the thing under test can edit is not a barrier.
 *
 * The close's `checkBoardIntegrity` remains the DETECTOR behind this barrier — it re-reads the
 * board and fails the attempt when the status, the criteria, the title or the declared scope moved.
 *
 * `--subtask` is the same wrapper's second capability: the ONLY way a headless Complex task's SDD
 * design phase can create the subtasks a split produces, since raw `backlog task create`/`task
 * edit` and the backlog MCP write tools are all denied to a dispatched worker (design.md Tramo 4,
 * `catalyst-backlog/SKILL.md` §6). It is mutually exclusive with the edit flags and `--view` — one
 * invocation edits the worker's own task, reads it back, or creates a subtask under it, never two
 * of those at once — and it never accepts `--parent`: the parent is the worker's OWN task id,
 * already the first argv token this wrapper validates against `BACKLOG_TASK_ID`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveTestCommand } from './guards.js';
import { parseTestCommand } from './task-view.js';
import { EXECUTION_PATH, MODE, TIER } from './types.js';

/**
 * The write flags a worker legitimately needs on its own task: tick a criterion it has evidence
 * for, and record what it did. Verified against `backlog task edit --help`.
 *
 * An allowlist rather than a denylist of the dangerous ones, so a flag the CLI adds later is
 * refused by default instead of granted by omission.
 */
export const WORKER_EDIT_FLAGS: readonly string[] = ['--check-ac', '--notes', '--append-notes', '--plan'];

/** `--check-ac` takes the `#N` the CLI prints; anything else is a typo or an attempt at something else. */
const CHECK_AC_INDEX = /^\d+$/;

/**
 * `--view` is the READ side, deliberately the same wrapper: a separate
 * `Bash(backlog task view <id>:*)` grant is a prefix rule, and a prefix cannot narrow what follows
 * it. One granted command, one argv-whole validator.
 */
const VIEW_FLAG = '--view';

/**
 * Records one question on the worker's own task, read from a file for the same reason `--desc-file`
 * is: the permission matcher denies a command line that carries ordinary question text. There is no
 * inline variant and no flag to answer: answering is the person's part.
 */
const ASK_FILE_FLAG = '--ask-file';

/** Who asked, as the board shows it. Not the assignee: that is the person who answers. */
const QUESTION_AUTHOR = 'worker';

/** The subtask fields a validated `--subtask` invocation carries, ready for `backlog task create`. */
export interface SubtaskFields {
  parentId: string;
  title: string;
  desc: string;
  labels: string;
  ac: string[];
  priority?: string;
  type?: string;
  dependsOn?: string;
}

export type WorkerEditValidation =
  | { kind: 'ok'; taskId: string; args: string[] }
  | { kind: 'view'; taskId: string }
  | { kind: 'subtask'; fields: SubtaskFields }
  | { kind: 'ask'; taskId: string; file: string; question: string }
  | { kind: 'refused'; reason: string };

const refuse = (reason: string): WorkerEditValidation => ({ kind: 'refused', reason });

// ── Subtask creation mode ───────────────────────────────────────────────────────

const SUBTASK_FLAG = '--subtask';

/** The two fields a subtask cannot be created without on top of its description (see `--desc`/`--desc-file` below). */
const SUBTASK_REQUIRED_FLAGS = ['--title', '--labels'] as const;
/** Accepted once each, like the required ones — only `--ac` may repeat. */
const SUBTASK_OPTIONAL_SINGLE_FLAGS = ['--priority', '--type', '--depends-on'] as const;
/**
 * `--desc-file <path>` reads the description from a file instead of the argv, so a multi-line
 * body never has to survive `$'…\n…'` ANSI-C quoting — T-6 measured four of five `--subtask`
 * invocations DENIED by the permission matcher for exactly that shape: `$'` reads to it as a `$`
 * expansion, not a quoted literal. Mutually exclusive with `--desc` — exactly one of the two is
 * required, checked below rather than in `SUBTASK_REQUIRED_FLAGS`, since "required" there means
 * "always", and here it is "required unless the other one is present".
 */
const DESC_FLAG = '--desc';
const DESC_FILE_FLAG = '--desc-file';
const SUBTASK_SINGLE_FLAGS: readonly string[] = [
  ...SUBTASK_REQUIRED_FLAGS,
  DESC_FLAG,
  DESC_FILE_FLAG,
  ...SUBTASK_OPTIONAL_SINGLE_FLAGS,
];
/** `backlog task create --ac` is itself repeatable — one acceptance criterion per occurrence. */
const SUBTASK_AC_FLAG = '--ac';
const SUBTASK_ALL_FLAGS: readonly string[] = [...SUBTASK_SINGLE_FLAGS, SUBTASK_AC_FLAG];

/** A refusal narrowed to just that variant, so the two sub-validators below need no cast. */
type Refused = { kind: 'refused'; reason: string };
const refuseSubtask = (reason: string): Refused => ({ kind: 'refused', reason });

/**
 * The one thing validation needs from outside: the file behind `--desc-file` or `--ask-file`.
 * Injected so the validator stays testable without a real filesystem; `main()` uses the real reader.
 */
export interface WorkerEditDeps {
  /** Reads an already-validated path (relative, no `..`) as UTF-8 text. */
  readSlotFile?: (relativePath: string) => string;
}

const slotFile = (relativePath: string): string => path.resolve(process.cwd(), relativePath);

/**
 * Follows links before it reads: a slot holds links to the secrets of the main checkout
 * (`scripts/worktree-link.sh`), and the text read here goes to the board, which is pushed.
 */
function readInsideSlot(relativePath: string): string {
  const target = fs.realpathSync(slotFile(relativePath));
  if (!target.startsWith(fs.realpathSync(process.cwd()) + path.sep)) {
    throw new Error('es un enlace a un fichero fuera del slot');
  }
  return fs.readFileSync(target, 'utf8');
}

/**
 * Reads the file a flag names. The path must stay inside the worker's own cwd (the worktree slot): no
 * absolute path (which could name anything on the machine) and no `..` segment (which climbs out of
 * the slot through an otherwise-relative-looking path) — the same shape `guards.ts`'s `--dir` test
 * command validation requires, for the same reason. A read failure is a refusal like any other — exit
 * 2, nothing written — rather than an uncaught throw.
 */
function readSlotFile(
  flag: string,
  rawPath: string,
  deps: WorkerEditDeps,
): { kind: 'ok'; text: string } | Refused {
  if (rawPath.startsWith('/') || rawPath.startsWith('~')) {
    return refuseSubtask(`"${flag}" no admite una ruta absoluta: "${rawPath}".`);
  }
  if (rawPath.split('/').includes('..')) {
    return refuseSubtask(`"${flag}" no admite ".." en la ruta: "${rawPath}".`);
  }
  try {
    const read = deps.readSlotFile ?? readInsideSlot;
    return { kind: 'ok', text: read(rawPath) };
  } catch (error) {
    return refuseSubtask(`"${flag}" no se pudo leer "${rawPath}": ${String(error)}`);
  }
}

/**
 * Resolves the subtask's description from whichever of `--desc`/`--desc-file` was collected: exactly
 * one is required.
 */
function resolveSubtaskDesc(
  descValue: string | undefined,
  descFileValue: string | undefined,
  deps: WorkerEditDeps,
): { kind: 'ok'; desc: string } | Refused {
  if (descValue !== undefined && descFileValue !== undefined) {
    return refuseSubtask(`"${DESC_FLAG}" y "${DESC_FILE_FLAG}" son mutuamente excluyentes; usa solo una.`);
  }
  if (descValue !== undefined) {
    return { kind: 'ok', desc: descValue };
  }
  if (descFileValue === undefined) {
    return refuseSubtask(`falta "${DESC_FLAG}" o "${DESC_FILE_FLAG}", una de las dos es obligatoria en modo ${SUBTASK_FLAG}.`);
  }
  const file = readSlotFile(DESC_FILE_FLAG, descFileValue, deps);
  return file.kind === 'refused' ? file : { kind: 'ok', desc: file.text };
}

/**
 * Every `tier:`/`path:`/`mode:`/`bc:` label a subtask must carry, read against the SAME
 * const maps `types.ts` exports for the board taxonomy — a typo here must fail the same way a typo
 * in an interactive `backlog task create -l ...` invocation would eventually fail guard 1, not
 * silently create a task guard 1 then blocks.
 */
function validateSubtaskLabels(labelsRaw: string): { kind: 'ok' } | Refused {
  const entries = labelsRaw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  const findPrefix = (prefix: string): string[] => entries.filter((entry) => entry.startsWith(prefix));

  const tierEntries = findPrefix('tier:');
  const pathEntries = findPrefix('path:');
  const modeEntries = findPrefix('mode:');
  const bcEntries = findPrefix('bc:');
  if (tierEntries.length !== 1) {
    return refuseSubtask(`--labels debe declarar exactamente un "tier:" (encontrados: ${tierEntries.length}).`);
  }
  if (pathEntries.length !== 1) {
    return refuseSubtask(`--labels debe declarar exactamente un "path:" (encontrados: ${pathEntries.length}).`);
  }
  // `mode:` joins the other presence checks here on purpose — it is a mandatory
  // triage label (design.md decision 3), not an optional extra, so a subtask missing it is exactly
  // as untriaged as one missing `tier:`/`path:` and must be refused the same way, before it
  // ever reaches the board.
  if (modeEntries.length !== 1) {
    return refuseSubtask(`--labels debe declarar exactamente un "mode:" (encontrados: ${modeEntries.length}).`);
  }
  if (bcEntries.length !== 1) {
    return refuseSubtask(`--labels debe declarar exactamente un "bc:" (encontrados: ${bcEntries.length}).`);
  }

  const tierValue = tierEntries[0].slice('tier:'.length);
  const pathValue = pathEntries[0].slice('path:'.length);
  const modeValue = modeEntries[0].slice('mode:'.length);
  const legalTiers: readonly string[] = Object.values(TIER);
  const legalPaths: readonly string[] = Object.values(EXECUTION_PATH);
  const legalModes: readonly string[] = Object.values(MODE);

  if (!legalTiers.includes(tierValue)) {
    return refuseSubtask(`valor de "tier:" no permitido: "${tierValue}". Válidos: ${legalTiers.join(', ')}.`);
  }
  if (!legalPaths.includes(pathValue)) {
    return refuseSubtask(`valor de "path:" no permitido: "${pathValue}". Válidos: ${legalPaths.join(', ')}.`);
  }
  if (!legalModes.includes(modeValue)) {
    return refuseSubtask(`valor de "mode:" no permitido: "${modeValue}". Válidos: ${legalModes.join(', ')}.`);
  }
  return { kind: 'ok' };
}

/**
 * The description convention guard 1 enforces on an already-queued task (SKILL.md's field-mapping
 * Note), checked here BEFORE the subtask is ever created: a `Test command:` line the allowlist
 * accepts.
 */
function validateSubtaskDescription(desc: string): { kind: 'ok' } | Refused {
  const declaredTestCommand = parseTestCommand(desc);
  if (!declaredTestCommand) {
    return refuseSubtask('la descripción debe declarar la línea "Test command:".');
  }
  const resolved = resolveTestCommand(declaredTestCommand);
  if (resolved.kind !== 'ok') {
    return refuseSubtask(`el "Test command:" declarado no pasa la allowlist: "${declaredTestCommand}".`);
  }
  return { kind: 'ok' };
}

/**
 * Validates a `--subtask` invocation's argv (with the leading parent id already stripped and
 * confirmed to be the worker's own task, and `--subtask` itself still present). Every other allowed
 * edit flag or `--view` mixed in is refused outright — see the module doc comment for why.
 */
function validateSubtaskArgs(rest: readonly string[], parentId: string, deps: WorkerEditDeps): WorkerEditValidation {
  const mixedWith = rest.find((token) => WORKER_EDIT_FLAGS.includes(token) || token === VIEW_FLAG);
  if (mixedWith !== undefined) {
    return refuse(`"${SUBTASK_FLAG}" no se puede combinar con "${mixedWith}".`);
  }

  const tokens = rest.filter((token) => token !== SUBTASK_FLAG);
  const collected = new Map<string, string[]>();
  for (let index = 0; index < tokens.length; index += 2) {
    const flag = tokens[index];
    if (flag === '--parent' || flag === '-p') {
      return refuse(`no se acepta "${flag}": el padre de un --subtask es la tarea despachada (${parentId}), no un argumento.`);
    }
    if (!SUBTASK_ALL_FLAGS.includes(flag)) {
      return refuse(`bandera no permitida: "${flag}". En modo ${SUBTASK_FLAG} solo ${SUBTASK_ALL_FLAGS.join(', ')}.`);
    }
    const value = tokens[index + 1];
    if (value === undefined) {
      return refuse(`la bandera "${flag}" no lleva valor.`);
    }
    if (value.startsWith('--')) {
      return refuse(`el valor de "${flag}" no puede ser otra bandera ("${value}").`);
    }
    if (flag !== SUBTASK_AC_FLAG && collected.has(flag)) {
      return refuse(`bandera repetida: "${flag}".`);
    }
    collected.set(flag, [...(collected.get(flag) ?? []), value]);
  }

  for (const required of SUBTASK_REQUIRED_FLAGS) {
    if (!collected.get(required)?.[0]) {
      return refuse(`falta "${required}", obligatorio en modo ${SUBTASK_FLAG}.`);
    }
  }

  const title = collected.get('--title')![0];
  const descValue = collected.get(DESC_FLAG)?.[0];
  const descFileValue = collected.get(DESC_FILE_FLAG)?.[0];
  const labels = collected.get('--labels')![0];
  const ac = collected.get(SUBTASK_AC_FLAG) ?? [];
  const priority = collected.get('--priority')?.[0];
  const type = collected.get('--type')?.[0];
  const dependsOn = collected.get('--depends-on')?.[0];

  const descResolution = resolveSubtaskDesc(descValue, descFileValue, deps);
  if (descResolution.kind === 'refused') {
    return descResolution;
  }
  const desc = descResolution.desc;

  const labelsResult = validateSubtaskLabels(labels);
  if (labelsResult.kind === 'refused') {
    return labelsResult;
  }
  const descResult = validateSubtaskDescription(desc);
  if (descResult.kind === 'refused') {
    return descResult;
  }

  return {
    kind: 'subtask',
    fields: { parentId, title, desc, labels, ac, priority, type, dependsOn },
  };
}

/**
 * The arguments of `pnpm backlog:create` for a validated subtask, in one fixed order: they reach it
 * directly (never through a shell), so the order only has to match what a person reading `run.log`
 * expects — the SKILL.md command examples' own order (title, `-p`, `--desc`, `-l`, then
 * the repeatable/optional fields).
 */
export function buildSubtaskCreateArgs(fields: SubtaskFields): string[] {
  const args = [fields.title, '-p', fields.parentId, '--desc', fields.desc, '-l', fields.labels];
  for (const criterion of fields.ac) {
    args.push('--ac', criterion);
  }
  if (fields.priority) {
    args.push('--priority', fields.priority);
  }
  if (fields.type) {
    args.push('--type', fields.type);
  }
  if (fields.dependsOn) {
    args.push('--depends-on', fields.dependsOn);
  }
  return args;
}

/** `--ask-file <path>` alone: one question per invocation, so each one gets its own number. */
function validateAskArgs(
  rest: readonly string[],
  taskId: string,
  deps: WorkerEditDeps,
): WorkerEditValidation {
  const [flag, file, ...extra] = rest;
  if (flag !== ASK_FILE_FLAG || extra.length > 0) {
    return refuse(`"${ASK_FILE_FLAG} <ruta>" solo se acepta a solas, con una pregunta por invocación.`);
  }
  if (!file) {
    return refuse(`"${ASK_FILE_FLAG}" espera la ruta de un fichero con la pregunta.`);
  }
  const content = readSlotFile(ASK_FILE_FLAG, file, deps);
  if (content.kind === 'refused') {
    return content;
  }
  const question = content.text.trim();
  return question
    ? { kind: 'ask', taskId, file, question }
    : refuse(`el fichero de "${ASK_FILE_FLAG}" está vacío: "${file}".`);
}

/**
 * Validates the whole argv a worker passed to this wrapper: exactly the dispatched task id, then
 * one or more allowed flags, each at most once, each with a value that is not itself a flag.
 * Anything else — a second id, a repeated flag, a trailing `--status`, a value that opens a new
 * flag — is refused outright rather than trimmed, because a command that half means what it says
 * is a command nobody can audit.
 */
export function validateWorkerEditArgs(
  argv: readonly string[],
  expectedTaskId: string,
  deps: WorkerEditDeps = {},
): WorkerEditValidation {
  const [taskId, ...rest] = argv;
  if (taskId !== expectedTaskId) {
    return refuse(`el primer argumento debe ser la tarea despachada (${expectedTaskId}), no "${taskId ?? ''}".`);
  }
  if (rest.length === 0) {
    return refuse('no hay nada que hacer: falta la bandera y su valor.');
  }
  // Checked before `--view` on purpose: `--subtask` mixed with `--view` must report the
  // subtask-specific "cannot combine" reason, not the unrelated "--view alone" one.
  if (rest.includes(SUBTASK_FLAG)) {
    return validateSubtaskArgs(rest, taskId, deps);
  }
  if (rest.includes(ASK_FILE_FLAG)) {
    return validateAskArgs(rest, taskId, deps);
  }
  // One thing per invocation: a read and a write in the same command line has no honest meaning, so
  // `--view` is accepted only alone.
  if (rest.includes(VIEW_FLAG)) {
    if (rest.length > 1) {
      return refuse(`"${VIEW_FLAG}" solo se acepta a solas, sin nada más en la línea.`);
    }
    return { kind: 'view', taskId };
  }

  const seen = new Set<string>();
  for (let index = 0; index < rest.length; index += 2) {
    const flag = rest[index];
    if (!WORKER_EDIT_FLAGS.includes(flag)) {
      return refuse(`bandera no permitida: "${flag}". Solo ${WORKER_EDIT_FLAGS.join(', ')}.`);
    }
    if (seen.has(flag)) {
      return refuse(`bandera repetida: "${flag}".`);
    }
    seen.add(flag);

    const value = rest[index + 1];
    if (value === undefined) {
      return refuse(`la bandera "${flag}" no lleva valor.`);
    }
    if (value.startsWith('--')) {
      return refuse(`el valor de "${flag}" no puede ser otra bandera ("${value}").`);
    }
    if (flag === '--check-ac' && !CHECK_AC_INDEX.test(value)) {
      return refuse(`--check-ac espera el número #N del criterio, no "${value}".`);
    }
  }

  return { kind: 'ok', taskId, args: [...rest] };
}

/** Where this script lives inside a checkout — one string, so the rule and the prompt cannot drift. */
const WORKER_EDIT_SCRIPT = 'scripts/backlog/worker-edit.ts';

/** `pnpm backlog:create`, the one way a task is created: it publishes the task with its final number. */
const CREATE_SCRIPT_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'create.ts');

/**
 * The exact command the worker is granted and told to run. `launch.ts` turns it into a
 * `Bash(<command>:*)` rule and the worker addendum prints it verbatim, so both come from here.
 */
export function workerEditCommand(mainCheckoutPath: string, taskId: string): string {
  return `npx --loglevel=error tsx ${path.join(mainCheckoutPath, WORKER_EDIT_SCRIPT)} ${taskId}`;
}

/** Refusal exit code: distinct from the `backlog` CLI's own 1, so a denial is never read as a CLI error. */
const REFUSED_EXIT_CODE = 2;

/**
 * The dispatched task id, injected into the worker env by `buildLaunch`. It is what makes the
 * validator's id check mean something at runtime: taking the expected id from the command line
 * would compare the argument against itself.
 */
export const TASK_ID_ENV = 'BACKLOG_TASK_ID';

/**
 * The MAIN checkout, injected into the worker env by `buildLaunch`. Board state lives only there
 * (design.md decision (l)), never in the slot this command runs from. Required, not optional:
 * `execFileSync` with `cwd: undefined` inherits the CALLER's directory — the slot, whose `.backlog/`
 * copy holds no tasks — so a missing value would write to the wrong board instead of refusing.
 */
export const BOARD_CWD_ENV = 'BACKLOG_CWD';

function main(argv: string[]): void {
  const expectedTaskId = process.env[TASK_ID_ENV];
  const boardCwd = process.env[BOARD_CWD_ENV];
  if (!expectedTaskId) {
    console.error(`worker-edit: sin ${TASK_ID_ENV} en el entorno; este wrapper solo corre dentro de un worker despachado.`);
    process.exit(REFUSED_EXIT_CODE);
  }
  if (!boardCwd) {
    console.error(`worker-edit: sin ${BOARD_CWD_ENV} en el entorno; no hay checkout principal donde escribir el tablero.`);
    process.exit(REFUSED_EXIT_CODE);
  }

  const result = validateWorkerEditArgs(argv, expectedTaskId);
  if (result.kind === 'refused') {
    console.error(`worker-edit: ${result.reason}`);
    process.exit(REFUSED_EXIT_CODE);
  }
  if (result.kind === 'subtask') {
    // As a process, not an import: `create.ts` imports `dispatch.ts`, which imports this module
    // through `launch.ts`. It finds the board through `BOARD_CWD_ENV`.
    execFileSync(
      process.execPath,
      [...process.execArgv, CREATE_SCRIPT_PATH, ...buildSubtaskCreateArgs(result.fields)],
      { stdio: 'inherit' },
    );
    return;
  }
  execFileSync('backlog', backlogArgs(result), {
    cwd: boardCwd,
    stdio: 'inherit',
  });
  // Only once the board has the question: the close runs `git add -A` and would commit the file, and a
  // failed write keeps it for another try.
  if (result.kind === 'ask') {
    fs.rmSync(slotFile(result.file));
  }
}

/** The `backlog` argv for a validated invocation. */
function backlogArgs(
  result: Exclude<WorkerEditValidation, Refused | { kind: 'subtask' }>,
): string[] {
  switch (result.kind) {
    case 'view':
      return ['task', 'view', result.taskId, '--plain'];
    case 'ask':
      // `--` first: a question may start with a dash.
      return ['task', 'ask', result.taskId, '--author', QUESTION_AUTHOR, '--', result.question];
    case 'ok':
      return ['task', 'edit', result.taskId, ...result.args];
  }
}

// Entry-point guard: the module is imported by `launch.ts` and `dispatch.ts` for the command
// string, which must never spawn the CLI. `fileURLToPath`, not `new URL(...).pathname` — a space
// in the path would break the comparison.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
