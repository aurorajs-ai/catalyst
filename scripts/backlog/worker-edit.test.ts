/**
 * TDD spec for `scripts/backlog/worker-edit.ts` (K1).
 *
 * Runner: `node --import tsx --test scripts/backlog/worker-edit.test.ts`
 *
 * The wrapper exists because a permission rule cannot narrow what comes AFTER the prefix it
 * matches: `Bash(backlog task edit AU-12 --notes:*)` admits `--notes x --status Done`, so the
 * per-flag grant it replaced only looked narrow. Everything the executor is allowed to write to
 * the board now goes through `validateWorkerEditArgs`, which reads the whole argv instead of a
 * prefix — so the trailing-flag shapes below are the cases that used to slip through.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BOARD_CWD_ENV, TASK_ID_ENV, validateWorkerEditArgs, workerEditCommand, WORKER_EDIT_FLAGS } from './worker-edit.js';

describe('validateWorkerEditArgs — accepted shapes', () => {
  it('accepts the task own id followed by one allowed flag and its value', () => {
    assert.deepEqual(validateWorkerEditArgs(['AU-12', '--check-ac', '3'], 'AU-12'), {
      kind: 'ok',
      taskId: 'AU-12',
      args: ['--check-ac', '3'],
    });
  });

  it('accepts every allowed flag once, in any order', () => {
    const argv = ['AU-12', '--plan', 'a plan', '--append-notes', 'evidence', '--notes', 'notes', '--check-ac', '1'];
    const result = validateWorkerEditArgs(argv, 'AU-12');
    assert.equal(result.kind, 'ok');
    if (result.kind === 'ok') {
      assert.deepEqual(result.args, argv.slice(1));
    }
  });

  it('accepts a value that merely CONTAINS a dash, since a note is free text', () => {
    const result = validateWorkerEditArgs(['AU-12', '--notes', 'fixed the pre-flight check'], 'AU-12');
    assert.equal(result.kind, 'ok');
  });

  // The READ side goes through the same wrapper, so the worker holds ONE granted command instead of
  // two: a second `Bash(backlog task view <id>:*)` rule is a prefix, and a prefix cannot narrow what
  // follows it — a longer command line starting with those words matches it just as well.
  it('accepts --view on its own, as a read of the worker own task', () => {
    assert.deepEqual(validateWorkerEditArgs(['AU-12', '--view'], 'AU-12'), { kind: 'view', taskId: 'AU-12' });
  });

  it('exposes exactly the four flags a worker legitimately needs', () => {
    assert.deepEqual([...WORKER_EDIT_FLAGS], ['--check-ac', '--notes', '--append-notes', '--plan']);
  });
});

describe('validateWorkerEditArgs — refusals', () => {
  // Each case pins the DISCRIMINATING fragment of its reason, not merely that some reason exists: a
  // message that named the wrong problem would still pass a "reason is non-empty" assertion, and the
  // message is the whole value of the refusal — it is what a worker (or a person reading `run.log`)
  // has to act on.
  const refusals: Array<{ name: string; argv: string[]; expected: RegExp }> = [
    // The whole reason the wrapper exists: a prefix rule stops matching where the prefix ends.
    { name: 'a trailing --status after an allowed flag', argv: ['AU-12', '--notes', 'x', '--status', 'Done'], expected: /no permitida: "--status"/ },
    { name: 'a trailing -s after an allowed flag', argv: ['AU-12', '--check-ac', '1', '-s', 'Done'], expected: /no permitida: "-s"/ },
    { name: 'a trailing --description', argv: ['AU-12', '--plan', 'x', '--description', 'rewritten'], expected: /no permitida: "--description"/ },
    { name: 'a trailing --ac that rewrites the criteria it is judged against', argv: ['AU-12', '--notes', 'x', '--ac', 'easier'], expected: /no permitida: "--ac"/ },
    { name: 'a second task id', argv: ['AU-12', 'AU-13', '--notes', 'x'], expected: /no permitida: "AU-13"/ },
    { name: 'a task id that is not the one dispatched', argv: ['AU-99', '--notes', 'x'], expected: /tarea despachada \(AU-12\), no "AU-99"/ },
    { name: 'a repeated flag', argv: ['AU-12', '--notes', 'a', '--notes', 'b'], expected: /repetida: "--notes"/ },
    { name: 'an unknown flag', argv: ['AU-12', '--comment', 'x'], expected: /no permitida: "--comment"/ },
    { name: 'a flag with no value', argv: ['AU-12', '--notes'], expected: /"--notes" no lleva valor/ },
    { name: 'a non-numeric --check-ac index', argv: ['AU-12', '--check-ac', 'all'], expected: /--check-ac espera el número #N del criterio, no "all"/ },
    { name: 'a value that is itself a flag', argv: ['AU-12', '--notes', '--status'], expected: /valor de "--notes" no puede ser otra bandera \("--status"\)/ },
    { name: 'no arguments at all', argv: [], expected: /tarea despachada \(AU-12\), no ""/ },
    { name: 'a bare id with nothing to write', argv: ['AU-12'], expected: /falta la bandera y su valor/ },
    // A read and a write in one command line: the wrapper does one thing per invocation, so there is
    // no argv where `--view` and a write flag are both honoured.
    { name: '--view mixed with a write flag', argv: ['AU-12', '--view', '--notes', 'x'], expected: /"--view" solo se acepta a solas/ },
    { name: '--view with a value of its own', argv: ['AU-12', '--view', 'plain'], expected: /"--view" solo se acepta a solas/ },
  ];

  for (const { name, argv, expected } of refusals) {
    it(`refuses ${name}`, () => {
      const result = validateWorkerEditArgs(argv, 'AU-12');
      assert.equal(result.kind, 'refused', `${argv.join(' ')} must be refused`);
      if (result.kind === 'refused') {
        assert.match(result.reason, expected);
      }
    });
  }
});

describe('the executable itself', () => {
  const runWrapper = (argv: string[], env: Record<string, string>): { status: number | null; stderr: string } => {
    const result = spawnSync(process.execPath, ['--import', 'tsx', path.join(import.meta.dirname, 'worker-edit.ts'), ...argv], {
      encoding: 'utf8',
      // Only refusal paths are exercised here: an accepted argv would spawn the real `backlog` CLI
      // against the real board.
      env: { ...process.env, [TASK_ID_ENV]: '', [BOARD_CWD_ENV]: '', ...env },
    });
    return { status: result.status, stderr: result.stderr };
  };

  /** Both env vars the wrapper requires, so a refusal under test is the one the test named. */
  const dispatched = { [TASK_ID_ENV]: 'AU-12', [BOARD_CWD_ENV]: '/repo' };

  it('exits 2 and explains itself when the argv smuggles a flag past the allowed one', () => {
    const { status, stderr } = runWrapper(['AU-12', '--notes', 'x', '--status', 'Done'], dispatched);
    assert.equal(status, 2);
    assert.match(stderr, /--status/);
  });

  it('exits 2 when the task id is not the dispatched one', () => {
    const { status } = runWrapper(['AU-99', '--notes', 'x'], dispatched);
    assert.equal(status, 2);
  });

  // Fail closed outside a dispatch: with no expected id there is nothing to compare the argv to.
  it('exits 2 when it runs outside a dispatched worker', () => {
    const { status, stderr } = runWrapper(['AU-12', '--notes', 'x'], { [BOARD_CWD_ENV]: '/repo' });
    assert.equal(status, 2);
    assert.match(stderr, new RegExp(TASK_ID_ENV));
  });

  // M8: `execFileSync` with `cwd: undefined` runs in the CALLER's directory — the slot, whose
  // `.backlog/` copy holds no tasks. The write would land on the wrong board (or silently on
  // nothing) instead of refusing, so the wrapper requires the main checkout to be named.
  it('exits 2 when the main checkout is not named in the environment', () => {
    const { status, stderr } = runWrapper(['AU-12', '--notes', 'x'], { [TASK_ID_ENV]: 'AU-12' });
    assert.equal(status, 2);
    assert.match(stderr, new RegExp(BOARD_CWD_ENV));
  });
});

describe('workerEditCommand', () => {
  // The rule granted at launch is a PREFIX of this exact string, and the worker prompt prints it
  // verbatim: a drift between the two is a permission nobody can use.
  it('names the MAIN checkout copy of the wrapper, never the slot one', () => {
    assert.equal(
      workerEditCommand('/Users/carlos/Projects/aurora/aurora-catalyst', 'AU-12'),
      'npx --loglevel=error tsx /Users/carlos/Projects/aurora/aurora-catalyst/scripts/backlog/worker-edit.ts AU-12',
    );
  });
});
