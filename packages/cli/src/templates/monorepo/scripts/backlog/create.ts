/**
 * create.ts — `pnpm backlog:create`: creates a task and publishes it on `main` before it shows its
 * number, so two clones never end with the same one.
 *
 * Backlog.md takes the next number from the files of the clone, and git does not see two files with
 * different names as a conflict. The remote decides instead: the clone whose push arrives first keeps
 * the number, and the other undoes its creation and creates the task again over the updated `main`.
 *
 * Runs under the dispatcher's single-flight lock, because a pass rebases and commits the same checkout.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unsupportedBoardCli } from './board-cli.js';
import { syncBoard, type BoardSyncResult, type PushResult } from './board-sync.js';
import {
  describeExecFailure,
  EXTERNAL_CALL_TIMEOUT_MS,
  realBoardSyncGit,
  realGitCommonDir,
  realSingleFlightFs,
} from './dispatch.js';
import {
  acquireSingleFlight,
  releaseSingleFlight,
  resolveContext,
  type SingleFlightFs,
} from './entry.js';
import { isProcessAlive } from './slots.js';

/** One clone wins each round, so this is reached only after losing that many in a row. */
export const CREATE_MAX_ATTEMPTS = 5;

/** A pass keeps the lock until its slot is ready, and that can include an installation of dependencies. */
export const LOCK_WAIT_MAX_MS = 5 * 60_000;
const LOCK_POLL_MS = 500;

export interface CreatedTask {
  id: string;
  /** Relative to the main checkout. */
  file: string;
  /** What the `backlog` CLI printed. */
  output: string;
}

export interface CreateDeps {
  lock: SingleFlightFs;
  pid: number;
  isPidAlive: (pid: number) => boolean;
  now: () => number;
  wait: (ms: number) => void;
  log: (line: string) => void;
  sync: () => BoardSyncResult;
  create: () => CreatedTask;
  /** Commits only the file of the task and returns the commit. */
  commit: (task: CreatedTask) => string;
  push: () => PushResult;
  /** Removes the commit, when there is one, and the file. */
  undo: (task: CreatedTask, commit: string | null) => void;
}

/** The creation could not be undone, so "the task was not created" would be false. */
export class UndoError extends Error {}

function undo(deps: CreateDeps, task: CreatedTask, commit: string | null, cause: string): void {
  try {
    deps.undo(task, commit);
  } catch (error) {
    throw new UndoError(
      `${cause}\n${task.id} no está en el remoto y no se ha podido deshacer aquí ` +
        `(${commit ? `commit ${commit}, ` : ''}fichero ${task.file}): ${describeExecFailure(error)}`,
    );
  }
}

function waitForLock(deps: CreateDeps): void {
  const deadline = deps.now() + LOCK_WAIT_MAX_MS;
  let announced = false;
  for (;;) {
    const lock = acquireSingleFlight(deps.lock, deps.pid, deps.isPidAlive);
    if (lock.kind === 'acquired') return;
    if (deps.now() >= deadline) {
      throw new Error(`el proceso ${lock.pid} sigue usando el tablero después de ${LOCK_WAIT_MAX_MS / 60_000} minutos.`);
    }
    if (!announced) {
      deps.log(`esperando turno: el proceso ${lock.pid} está usando el tablero.`);
      announced = true;
    }
    deps.wait(LOCK_POLL_MS);
  }
}

/** Creates the task and returns it once it is on the remote. Throws with the cause otherwise. */
export function publishNewTask(deps: CreateDeps): CreatedTask {
  waitForLock(deps);
  try {
    for (let attempt = 1; attempt <= CREATE_MAX_ATTEMPTS; attempt += 1) {
      const sync = deps.sync();
      if (sync.kind === 'failed') throw new Error(sync.message);

      const task = deps.create();
      if (path.basename(path.dirname(task.file)) !== 'tasks') {
        const cause = 'un borrador no tiene número que publicar; créalo con `backlog task create`.';
        undo(deps, task, null, cause);
        throw new Error(cause);
      }

      let commit: string;
      try {
        commit = deps.commit(task);
      } catch (error) {
        const cause = describeExecFailure(error);
        undo(deps, task, null, cause);
        throw new Error(cause);
      }

      const push = deps.push();
      if (push.kind === 'ok') return task;
      const cause = push.kind === 'error' ? push.message : 'otro clon publicó antes.';
      undo(deps, task, commit, cause);
      if (push.kind === 'error') throw new Error(cause);
    }
    throw new Error(`otro clon publicó antes en los ${CREATE_MAX_ATTEMPTS} intentos; vuelve a ejecutar el comando.`);
  } finally {
    releaseSingleFlight(deps.lock, deps.pid);
  }
}

// ── Real collaborators ────────────────────────────────────────────────────────

function runBacklogCreate(mainCheckoutPath: string, argv: readonly string[]): string {
  try {
    return execFileSync('backlog', ['task', 'create', ...argv], {
      cwd: mainCheckoutPath,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: EXTERNAL_CALL_TIMEOUT_MS,
    });
  } catch (error) {
    // The message of `execFileSync` repeats the whole command, description included.
    const stderr = String((error as { stderr?: unknown }).stderr ?? '').trim();
    throw new Error(stderr || describeExecFailure(error));
  }
}

function parseCreatedTask(output: string): CreatedTask {
  const id = /^Created \w+ (\S+)$/m.exec(output)?.[1];
  const file = /^File: (.+)$/m.exec(output)?.[1];
  if (!id || !file) {
    throw new Error(`no se reconoce la respuesta de \`backlog task create\`: ${output.trim()}`);
  }
  // Rebuilt from its last two segments: the CLI prints an absolute path, and the main checkout can be
  // reached through another spelling of the same directory.
  return { id, file: path.join('.backlog', path.basename(path.dirname(file)), path.basename(file)), output };
}

function realCreateDeps(mainCheckoutPath: string, argv: readonly string[]): CreateDeps {
  // Literal pathspecs: a title can put `[x]` or `*` in the file name.
  const git = (...args: string[]): string =>
    execFileSync('git', ['--literal-pathspecs', ...args], {
      cwd: mainCheckoutPath,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: EXTERNAL_CALL_TIMEOUT_MS,
    }).trim();
  return {
    lock: realSingleFlightFs(path.join(mainCheckoutPath, '.backlog', '.dispatch')),
    pid: process.pid,
    isPidAlive: isProcessAlive,
    now: Date.now,
    wait: (ms) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms),
    log: (line) => console.error(`backlog:create: ${line}`),
    // A new adapter each time: it reads the pending board changes only once.
    sync: () => syncBoard(realBoardSyncGit(mainCheckoutPath)),
    create: () => parseCreatedTask(runBacklogCreate(mainCheckoutPath, argv)),
    commit: ({ id, file }) => {
      git('add', '--', file);
      git('commit', '-q', '-m', `chore(backlog): create ${id}`, '--no-verify', '--', file);
      return git('rev-parse', 'HEAD');
    },
    push: () => realBoardSyncGit(mainCheckoutPath).push(),
    undo: ({ file }, commit) => {
      if (commit) {
        // With the old value, git moves `main` only if this commit is still its tip: a commit that a
        // person made meanwhile is never dropped.
        git('update-ref', 'refs/heads/main', `${commit}^`, commit);
      }
      git('rm', '-q', '-f', '--ignore-unmatch', '--', file);
      fs.rmSync(path.join(mainCheckoutPath, file), { force: true });
    },
  };
}

function main(argv: string[]): void {
  const cwd = process.cwd();
  const { mainCheckoutPath } = resolveContext({
    cwd,
    env: { BACKLOG_CWD: process.env.BACKLOG_CWD },
    gitCommonDir: () => realGitCommonDir(cwd),
  });
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(runBacklogCreate(mainCheckoutPath, argv));
    return;
  }
  const unsupported = unsupportedBoardCli();
  if (unsupported !== null) throw new Error(unsupported);

  process.stdout.write(publishNewTask(realCreateDeps(mainCheckoutPath, argv)).output);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      error instanceof UndoError
        ? `backlog:create: ${message}`
        : `backlog:create: la tarea no se ha creado: ${message}`,
    );
    process.exit(1);
  }
}
