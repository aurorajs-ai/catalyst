/**
 * TDD spec for `scripts/backlog/create.ts` (`pnpm backlog:create`).
 *
 * Runner: `node --import tsx --test scripts/backlog/create.test.ts`
 *
 * The first suite proves the order, the retry and the waiting against fakes. The second runs the
 * command as a process over real git: whether nothing is left behind, or nothing of a person is lost,
 * is a fact about a repository, not about a call list.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { BoardSyncResult, PushResult } from './board-sync.js';
import {
  CREATE_MAX_ATTEMPTS,
  LOCK_WAIT_MAX_MS,
  publishNewTask,
  type CreateDeps,
} from './create.js';
import { git, publishedTasks, setupBoardClones } from './__fixtures__/board-clones.js';

// ── Order, retry and waiting ──────────────────────────────────────────────────

function makeDeps(
  options: {
    pushes?: PushResult[];
    sync?: BoardSyncResult;
    dir?: 'tasks' | 'drafts';
    commit?: () => string;
    /** How many polls another live process keeps the lock for. */
    lockedPolls?: number;
  } = {},
): { deps: CreateDeps; calls: string[] } {
  const calls: string[] = [];
  const pushes = [...(options.pushes ?? [{ kind: 'ok' } as PushResult])];
  let created = 1;
  let clock = 0;
  let polls = options.lockedPolls ?? 0;
  let holder: number | null = polls > 0 ? 99 : null;
  const deps: CreateDeps = {
    lock: {
      readLockPid: () => holder,
      writeLockPid: (pid) => {
        holder = pid;
        calls.push('lock');
      },
      removeLock: () => {
        holder = null;
        calls.push('unlock');
      },
      exclusively: (body) => body(),
    },
    pid: 42,
    isPidAlive: () => true,
    now: () => clock,
    wait: (ms) => {
      clock += ms;
      polls -= 1;
      if (polls === 0) holder = null;
    },
    log: (line) => calls.push(`log: ${line}`),
    sync: () => {
      calls.push('sync');
      return options.sync ?? { kind: 'synced', attempts: 1 };
    },
    create: () => {
      created += 1;
      calls.push(`create T-${created}`);
      const file = `.backlog/${options.dir ?? 'tasks'}/t-${created} - x.md`;
      return { id: `T-${created}`, file, output: `Created task T-${created}` };
    },
    commit: (task) => {
      calls.push(`commit ${task.id}`);
      return options.commit ? options.commit() : `sha-${task.id}`;
    },
    push: () => {
      calls.push('push');
      return pushes.shift() ?? { kind: 'rejected' };
    },
    undo: (task, commit) => calls.push(`undo ${task.id} ${commit}`),
  };
  return { deps, calls };
}

describe('publishNewTask', () => {
  it('synchronizes, creates, commits and pushes under the lock, and returns the published task', () => {
    const { deps, calls } = makeDeps();

    assert.equal(publishNewTask(deps).id, 'T-2');
    assert.deepEqual(calls, ['lock', 'sync', 'create T-2', 'commit T-2', 'push', 'unlock']);
  });

  it('undoes and creates again from a new synchronization when the push is rejected', () => {
    const { deps, calls } = makeDeps({ pushes: [{ kind: 'rejected' }, { kind: 'ok' }] });

    assert.equal(publishNewTask(deps).id, 'T-3');
    assert.deepEqual(calls, [
      'lock',
      'sync',
      'create T-2',
      'commit T-2',
      'push',
      'undo T-2 sha-T-2',
      'sync',
      'create T-3',
      'commit T-3',
      'push',
      'unlock',
    ]);
  });

  it('gives up after the bound, with every creation undone', () => {
    const { deps, calls } = makeDeps({ pushes: [] });

    assert.throws(() => publishNewTask(deps), /otro clon publicó antes/);
    assert.equal(calls.filter((call) => call === 'push').length, CREATE_MAX_ATTEMPTS);
    assert.equal(calls.filter((call) => call.startsWith('undo')).length, CREATE_MAX_ATTEMPTS);
    assert.equal(calls.at(-1), 'unlock');
  });

  it('undoes and does not retry when the push fails for any other cause', () => {
    const { deps, calls } = makeDeps({ pushes: [{ kind: 'error', message: 'permission denied' }] });

    assert.throws(() => publishNewTask(deps), /permission denied/);
    assert.deepEqual(calls.slice(-3), ['push', 'undo T-2 sha-T-2', 'unlock']);
  });

  it('creates nothing when the synchronization fails', () => {
    const { deps, calls } = makeDeps({
      sync: { kind: 'failed', reason: 'fetch-failed', message: 'no network' },
    });

    assert.throws(() => publishNewTask(deps), /no network/);
    assert.deepEqual(calls, ['lock', 'sync', 'unlock']);
  });

  it('removes the file when the commit fails', () => {
    const { deps, calls } = makeDeps({
      commit: () => {
        throw new Error('no identity');
      },
    });

    assert.throws(() => publishNewTask(deps), /no identity/);
    assert.deepEqual(calls.slice(-2), ['undo T-2 null', 'unlock']);
  });

  it('refuses a draft and removes it, because it has no number to publish', () => {
    const { deps, calls } = makeDeps({ dir: 'drafts' });

    assert.throws(() => publishNewTask(deps), /borrador/);
    assert.ok(calls.includes('undo T-2 null'));
    assert.ok(!calls.includes('push'));
  });

  it('waits while another process holds the lock, says so once, and then creates', () => {
    const { deps, calls } = makeDeps({ lockedPolls: 3 });

    assert.equal(publishNewTask(deps).id, 'T-2');
    assert.equal(calls.filter((call) => call.startsWith('log:') && call.includes('99')).length, 1);
  });

  it('gives up after the waiting bound, without removing the lock of the other process', () => {
    const { deps, calls } = makeDeps({ lockedPolls: Number.POSITIVE_INFINITY });

    assert.throws(() => publishNewTask(deps), /99/);
    assert.ok(deps.now() >= LOCK_WAIT_MAX_MS);
    assert.ok(!calls.includes('sync'));
    assert.ok(!calls.includes('unlock'));
  });
});

// ── The command over real repositories ────────────────────────────────────────

// Resolved from here: the command runs with a clone as its directory, which has no `node_modules`.
const TSX = createRequire(import.meta.url).resolve('tsx');

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCreate(cwd: string, env: NodeJS.ProcessEnv, ...args: string[]): Promise<Run> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ['--import', TSX, path.join(import.meta.dirname, 'create.ts'), ...args],
      { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

const shownId = (run: Run): string => /Created task (\S+)/.exec(run.stdout)?.[1] ?? '';

/** Publishes `t-<n>` from the other clone the first time this clone pushes, before the push lands. */
function publishFromOtherCloneOnPush(clone: string, other: string, n: number): void {
  const hook = path.join(clone, '.git', 'hooks', 'pre-push');
  const marker = path.join(clone, '.git', 'raced');
  fs.writeFileSync(
    hook,
    `#!/bin/sh
grep -q "$(git -C '${clone}' rev-parse origin/main)" && [ "$(git -C '${clone}' rev-parse main)" != "$(git -C '${clone}' rev-parse origin/main)" ] || exit 0
[ -e '${marker}' ] && exit 0
touch '${marker}'
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_PREFIX
cd '${other}' && echo other > '.backlog/tasks/t-${n} - other.md' && git add -A && git commit -q -m other && git push -q origin main
`,
    { mode: 0o755 },
  );
}

describe('pnpm backlog:create over real repositories', () => {
  it('publishes the task with all its arguments in a commit of its own, and shows its number', async () => {
    const { remote, a, env } = setupBoardClones();
    fs.writeFileSync(path.join(a, 'notes.txt'), 'of a person\n');
    // A board commit runs no repository hook, so these must not stop it.
    for (const hook of ['pre-commit', 'commit-msg']) {
      fs.writeFileSync(path.join(a, '.git', 'hooks', hook), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    }

    const run = await runCreate(a, env, 'Año [x]', '--desc', 'línea 1\n`$HOME`', '--ac', 'uno');

    assert.equal(run.status, 0, run.stderr);
    assert.equal(shownId(run), 'T-2');
    assert.deepEqual(publishedTasks(remote), ['t-2 - Año-[x].md']);
    assert.deepEqual(
      JSON.parse(git(remote, 'show', 'main:.backlog/tasks/t-2 - Año-[x].md')),
      ['task', 'create', 'Año [x]', '--desc', 'línea 1\n`$HOME`', '--ac', 'uno'],
    );
    assert.equal(git(remote, 'log', '-1', '--format=%s', 'main'), 'chore(backlog): create T-2');
    assert.equal(
      git(remote, '-c', 'core.quotePath=false', 'show', '--name-only', '--format=', 'main'),
      '.backlog/tasks/t-2 - Año-[x].md',
    );
    assert.equal(git(a, 'status', '--porcelain'), '?? notes.txt');
  });

  it('refuses to create over a change of a person outside the board, and leaves it as it was', async () => {
    const { remote, a, env } = setupBoardClones();
    fs.appendFileSync(path.join(a, '.gitignore'), 'of a person\n');
    git(a, 'add', '.gitignore');

    const run = await runCreate(a, env, 'mine');

    assert.equal(run.status, 1);
    assert.match(run.stderr, /uncommitted changes/);
    assert.deepEqual(publishedTasks(remote), []);
    assert.equal(git(a, 'status', '--porcelain'), 'M  .gitignore');
  });

  it('publishes first the board edits that nobody had committed', async () => {
    const { remote, a, env } = setupBoardClones();
    fs.writeFileSync(path.join(a, '.backlog', 'tasks', 't-1 - seed.md'), 'edited\n');

    const run = await runCreate(a, env, 'new');

    assert.equal(run.status, 0, run.stderr);
    assert.equal(git(remote, 'show', 'main:.backlog/tasks/t-1 - seed.md'), 'edited');
    assert.equal(git(remote, 'show', '--name-only', '--format=', 'main'), '.backlog/tasks/t-2 - new.md');
  });

  it('takes the next number when another clone publishes the same one first', async () => {
    const { remote, a, b, env } = setupBoardClones();
    publishFromOtherCloneOnPush(a, b, 2);

    const run = await runCreate(a, env, 'mine');

    assert.equal(run.status, 0, run.stderr);
    assert.ok(fs.existsSync(path.join(a, '.git', 'raced')), 'the race did not happen');
    assert.equal(shownId(run), 'T-3');
    assert.deepEqual(publishedTasks(remote), ['t-2 - other.md', 't-3 - mine.md']);
    assert.equal(git(a, 'status', '--porcelain'), '');
  });

  it('gives a different number to every task of two clones that create at once', async () => {
    const { remote, a, b, env } = setupBoardClones();

    const runs = await Promise.all([
      runCreate(a, env, 'a1'),
      runCreate(a, env, 'a2'),
      runCreate(b, env, 'b1'),
      runCreate(b, env, 'b2'),
    ]);

    for (const run of runs) assert.equal(run.status, 0, run.stderr);
    const names = ['a1', 'a2', 'b1', 'b2'];
    assert.deepEqual(
      publishedTasks(remote).sort(),
      runs.map((run, index) => `${shownId(run).toLowerCase()} - ${names[index]}.md`).sort(),
    );
    assert.equal(new Set(runs.map(shownId)).size, 4);
  });

  it('leaves neither file nor commit when the remote refuses the push', async () => {
    const { remote, a, env } = setupBoardClones();
    const before = git(a, 'rev-parse', 'main');
    fs.writeFileSync(path.join(remote, 'hooks', 'pre-receive'), '#!/bin/sh\necho forbidden >&2\nexit 1\n', {
      mode: 0o755,
    });

    const run = await runCreate(a, env, 'mine');

    assert.equal(run.status, 1);
    assert.match(run.stderr, /la tarea no se ha creado/);
    assert.match(run.stderr, /forbidden/);
    assert.equal(run.stdout, '');
    assert.equal(git(a, 'rev-parse', 'main'), before);
    assert.equal(git(a, 'status', '--porcelain'), '');
    assert.ok(!fs.existsSync(path.join(a, '.backlog', '.dispatch', 'dispatch.lock')));
  });

  it('leaves neither file nor commit when the remote cannot be reached', async () => {
    const { remote, a, env } = setupBoardClones();
    const before = git(a, 'rev-parse', 'main');
    fs.renameSync(remote, `${remote}.gone`);

    const run = await runCreate(a, env, 'mine');

    assert.equal(run.status, 1);
    assert.match(run.stderr, /la tarea no se ha creado/);
    assert.equal(git(a, 'rev-parse', 'main'), before);
    assert.equal(git(a, 'status', '--porcelain'), '');
  });

  it('never drops a commit that a person made while the task was on its way', async () => {
    const { remote, a, env } = setupBoardClones();
    // The person commits between the commit of the command and the refusal of its push.
    fs.writeFileSync(
      path.join(a, '.git', 'hooks', 'pre-push'),
      `#!/bin/sh
[ "$(git rev-parse main)" = "$(git rev-parse origin/main)" ] && exit 0
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_PREFIX
cd '${a}' && git commit -q --allow-empty -m 'of a person'
exit 1
`,
      { mode: 0o755 },
    );

    const run = await runCreate(a, env, 'mine');

    assert.equal(run.status, 1);
    assert.equal(git(a, 'log', '-1', '--format=%s', 'main'), 'of a person');
    assert.match(run.stderr, /T-2/, 'the message must name what could not be undone');
    assert.deepEqual(publishedTasks(remote), []);
  });

  it('shows the error of the CLI and creates nothing when the arguments are wrong', async () => {
    const { remote, a, env } = setupBoardClones();

    const run = await runCreate(a, env, 'mine', '--nope');

    assert.equal(run.status, 1);
    assert.match(run.stderr, /unknown option '--nope'/);
    assert.deepEqual(publishedTasks(remote), []);
  });

  it('refuses a draft and leaves none', async () => {
    const { a, env } = setupBoardClones();

    const run = await runCreate(a, env, 'mine', '--draft');

    assert.equal(run.status, 1);
    assert.deepEqual(fs.readdirSync(path.join(a, '.backlog', 'drafts')), []);
  });

  it('creates in the main checkout when it runs in a worktree', async () => {
    const { remote, a, env } = setupBoardClones();
    const worktree = path.join(path.dirname(a), 'worktree');
    git(a, 'worktree', 'add', '-q', '-b', 'task/T-1', worktree);

    const run = await runCreate(worktree, env, 'mine');

    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(publishedTasks(remote), ['t-2 - mine.md']);
    assert.ok(fs.existsSync(path.join(a, '.backlog', 'tasks', 't-2 - mine.md')));
    assert.equal(git(worktree, 'status', '--porcelain'), '');
  });

  it('shows the help of the CLI without touching the board', async () => {
    const { remote, a, env } = setupBoardClones();
    fs.renameSync(remote, `${remote}.gone`);

    const run = await runCreate(a, env, '--help');

    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /Usage: backlog task create/);
  });
});
