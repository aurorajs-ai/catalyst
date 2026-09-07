/**
 * worker-edit.ts — the dispatcher-owned wrapper a dispatched worker writes to its own board task
 * through, and the pure validator behind it.
 *
 * It exists because a Claude Code permission rule matches a PREFIX and cannot narrow what follows
 * it: `Bash(backlog task edit AU-12 --notes:*)` admits `--notes x --status Done`, so the four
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
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

export type WorkerEditValidation =
  | { kind: 'ok'; taskId: string; args: string[] }
  | { kind: 'view'; taskId: string }
  | { kind: 'refused'; reason: string };

const refuse = (reason: string): WorkerEditValidation => ({ kind: 'refused', reason });

/**
 * Validates the whole argv a worker passed to this wrapper: exactly the dispatched task id, then
 * one or more allowed flags, each at most once, each with a value that is not itself a flag.
 * Anything else — a second id, a repeated flag, a trailing `--status`, a value that opens a new
 * flag — is refused outright rather than trimmed, because a command that half means what it says
 * is a command nobody can audit.
 */
export function validateWorkerEditArgs(argv: readonly string[], expectedTaskId: string): WorkerEditValidation {
  const [taskId, ...rest] = argv;
  if (taskId !== expectedTaskId) {
    return refuse(`el primer argumento debe ser la tarea despachada (${expectedTaskId}), no "${taskId ?? ''}".`);
  }
  if (rest.length === 0) {
    return refuse('no hay nada que hacer: falta la bandera y su valor.');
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

/**
 * The exact command the worker is granted and told to run. `launch.ts` turns it into a
 * `Bash(<command>:*)` rule and the executor prompt prints it verbatim, so both come from here.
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
  const cliArgs =
    result.kind === 'view' ? ['task', 'view', result.taskId, '--plain'] : ['task', 'edit', result.taskId, ...result.args];
  execFileSync('backlog', cliArgs, {
    cwd: boardCwd,
    stdio: 'inherit',
  });
}

// Entry-point guard: the module is imported by `launch.ts` and `dispatch.ts` for the command
// string, which must never spawn the CLI. `fileURLToPath`, not `new URL(...).pathname` — a space
// in the path would break the comparison.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
