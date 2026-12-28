/**
 * TDD spec for `scripts/backlog/worker-edit.ts` (K1).
 *
 * Runner: `node --import tsx --test scripts/backlog/worker-edit.test.ts`
 *
 * The wrapper exists because a permission rule cannot narrow what comes AFTER the prefix it
 * matches: `Bash(backlog task edit T-12 --notes:*)` admits `--notes x --status Done`, so the
 * per-flag grant it replaced only looked narrow. Everything the executor is allowed to write to
 * the board now goes through `validateWorkerEditArgs`, which reads the whole argv instead of a
 * prefix — so the trailing-flag shapes below are the cases that used to slip through.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  BOARD_CWD_ENV,
  TASK_ID_ENV,
  validateWorkerEditArgs,
  workerEditCommand,
  WORKER_EDIT_FLAGS,
} from './worker-edit.js';

describe('validateWorkerEditArgs — accepted shapes', () => {
  it('accepts the task own id followed by one allowed flag and its value', () => {
    assert.deepEqual(validateWorkerEditArgs(['T-12', '--check-ac', '3'], 'T-12'), {
      kind: 'ok',
      taskId: 'T-12',
      args: ['--check-ac', '3'],
    });
  });

  it('accepts every allowed flag once, in any order', () => {
    const argv = ['T-12', '--plan', 'a plan', '--append-notes', 'evidence', '--notes', 'notes', '--check-ac', '1'];
    const result = validateWorkerEditArgs(argv, 'T-12');
    assert.equal(result.kind, 'ok');
    if (result.kind === 'ok') {
      assert.deepEqual(result.args, argv.slice(1));
    }
  });

  it('accepts a value that merely CONTAINS a dash, since a note is free text', () => {
    const result = validateWorkerEditArgs(['T-12', '--notes', 'fixed the pre-flight check'], 'T-12');
    assert.equal(result.kind, 'ok');
  });

  // The READ side goes through the same wrapper, so the worker holds ONE granted command instead of
  // two: a second `Bash(backlog task view <id>:*)` rule is a prefix, and a prefix cannot narrow what
  // follows it — a longer command line starting with those words matches it just as well.
  it('accepts --view on its own, as a read of the worker own task', () => {
    assert.deepEqual(validateWorkerEditArgs(['T-12', '--view'], 'T-12'), { kind: 'view', taskId: 'T-12' });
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
    { name: 'a trailing --status after an allowed flag', argv: ['T-12', '--notes', 'x', '--status', 'Done'], expected: /no permitida: "--status"/ },
    { name: 'a trailing -s after an allowed flag', argv: ['T-12', '--check-ac', '1', '-s', 'Done'], expected: /no permitida: "-s"/ },
    { name: 'a trailing --description', argv: ['T-12', '--plan', 'x', '--description', 'rewritten'], expected: /no permitida: "--description"/ },
    { name: 'a trailing --ac that rewrites the criteria it is judged against', argv: ['T-12', '--notes', 'x', '--ac', 'easier'], expected: /no permitida: "--ac"/ },
    { name: 'a second task id', argv: ['T-12', 'T-13', '--notes', 'x'], expected: /no permitida: "T-13"/ },
    { name: 'a task id that is not the one dispatched', argv: ['T-99', '--notes', 'x'], expected: /tarea despachada \(T-12\), no "T-99"/ },
    { name: 'a repeated flag', argv: ['T-12', '--notes', 'a', '--notes', 'b'], expected: /repetida: "--notes"/ },
    { name: 'an unknown flag', argv: ['T-12', '--comment', 'x'], expected: /no permitida: "--comment"/ },
    { name: 'a flag with no value', argv: ['T-12', '--notes'], expected: /"--notes" no lleva valor/ },
    { name: 'a non-numeric --check-ac index', argv: ['T-12', '--check-ac', 'all'], expected: /--check-ac espera el número #N del criterio, no "all"/ },
    { name: 'a value that is itself a flag', argv: ['T-12', '--notes', '--status'], expected: /valor de "--notes" no puede ser otra bandera \("--status"\)/ },
    { name: 'no arguments at all', argv: [], expected: /tarea despachada \(T-12\), no ""/ },
    { name: 'a bare id with nothing to write', argv: ['T-12'], expected: /falta la bandera y su valor/ },
    // A read and a write in one command line: the wrapper does one thing per invocation, so there is
    // no argv where `--view` and a write flag are both honoured.
    { name: '--view mixed with a write flag', argv: ['T-12', '--view', '--notes', 'x'], expected: /"--view" solo se acepta a solas/ },
    { name: '--view with a value of its own', argv: ['T-12', '--view', 'plain'], expected: /"--view" solo se acepta a solas/ },
  ];

  for (const { name, argv, expected } of refusals) {
    it(`refuses ${name}`, () => {
      const result = validateWorkerEditArgs(argv, 'T-12');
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
  const dispatched = { [TASK_ID_ENV]: 'T-12', [BOARD_CWD_ENV]: '/repo' };

  it('exits 2 and explains itself when the argv smuggles a flag past the allowed one', () => {
    const { status, stderr } = runWrapper(['T-12', '--notes', 'x', '--status', 'Done'], dispatched);
    assert.equal(status, 2);
    assert.match(stderr, /--status/);
  });

  it('exits 2 when the task id is not the dispatched one', () => {
    const { status } = runWrapper(['T-99', '--notes', 'x'], dispatched);
    assert.equal(status, 2);
  });

  // Fail closed outside a dispatch: with no expected id there is nothing to compare the argv to.
  it('exits 2 when it runs outside a dispatched worker', () => {
    const { status, stderr } = runWrapper(['T-12', '--notes', 'x'], { [BOARD_CWD_ENV]: '/repo' });
    assert.equal(status, 2);
    assert.match(stderr, new RegExp(TASK_ID_ENV));
  });

  // M8: `execFileSync` with `cwd: undefined` runs in the CALLER's directory — the slot, whose
  // `.backlog/` copy holds no tasks. The write would land on the wrong board (or silently on
  // nothing) instead of refusing, so the wrapper requires the main checkout to be named.
  it('exits 2 when the main checkout is not named in the environment', () => {
    const { status, stderr } = runWrapper(['T-12', '--notes', 'x'], { [TASK_ID_ENV]: 'T-12' });
    assert.equal(status, 2);
    assert.match(stderr, new RegExp(BOARD_CWD_ENV));
  });
});

describe('workerEditCommand', () => {
  // The rule granted at launch is a PREFIX of this exact string, and the worker prompt prints it
  // verbatim: a drift between the two is a permission nobody can use.
  it('names the MAIN checkout copy of the wrapper, never the slot one', () => {
    assert.equal(
      workerEditCommand('/Users/carlos/Projects/aurora/aurora-catalyst', 'T-12'),
      'npx --loglevel=error tsx /Users/carlos/Projects/aurora/aurora-catalyst/scripts/backlog/worker-edit.ts T-12',
    );
  });
});

// ── --subtask: the headless split's only way to create a subtask ──────────────
//
// A headless Complex task's SDD design phase splits it into subtasks, and `backlog task
// create`/`task edit` and the backlog MCP write tools are all denied to a dispatched worker — this
// wrapper is its only board write. `--subtask` is the mode that lets it create one, bound to its
// own task id as the parent (never a `--parent` the argv names itself).

const SUBTASK_DESC =
  'Split into IPC bridge work.\n\nTest command: pnpm --filter aurora-desktop test';
const SUBTASK_LABELS = 'tier:medium,path:direct,mode:headless,bc:desktop';

const validSubtaskArgv = (): string[] => [
  'T-10',
  '--subtask',
  '--title',
  'IPC bridge',
  '--desc',
  SUBTASK_DESC,
  '--labels',
  SUBTASK_LABELS,
];

describe('validateWorkerEditArgs — subtask accepted shapes', () => {
  it('accepts the minimal valid subtask (title, desc, labels)', () => {
    const result = validateWorkerEditArgs(validSubtaskArgv(), 'T-10');
    assert.deepEqual(result, {
      kind: 'subtask',
      fields: {
        parentId: 'T-10',
        title: 'IPC bridge',
        desc: SUBTASK_DESC,
        labels: SUBTASK_LABELS,
        ac: [],
        priority: undefined,
        type: undefined,
        dependsOn: undefined,
      },
    });
  });

  it('accepts two repeated --ac flags, in order', () => {
    const argv = [...validSubtaskArgv(), '--ac', 'Renderer can invoke a main-process handler', '--ac', 'The result reaches the caller'];
    const result = validateWorkerEditArgs(argv, 'T-10');
    assert.equal(result.kind, 'subtask');
    if (result.kind === 'subtask') {
      assert.deepEqual(result.fields.ac, ['Renderer can invoke a main-process handler', 'The result reaches the caller']);
    }
  });

  it('accepts --depends-on alongside --priority and --type', () => {
    const argv = [...validSubtaskArgv(), '--depends-on', 'T-9,T-8', '--priority', 'Medium', '--type', 'feature'];
    const result = validateWorkerEditArgs(argv, 'T-10');
    assert.equal(result.kind, 'subtask');
    if (result.kind === 'subtask') {
      assert.equal(result.fields.dependsOn, 'T-9,T-8');
      assert.equal(result.fields.priority, 'Medium');
      assert.equal(result.fields.type, 'feature');
    }
  });
});

describe('validateWorkerEditArgs — subtask refusals', () => {
  const withoutFlag = (argv: string[], flag: string): string[] => {
    const index = argv.indexOf(flag);
    assert.notEqual(index, -1, `fixture must contain ${flag}`);
    return [...argv.slice(0, index), ...argv.slice(index + 2)];
  };

  const withLabels = (labels: string): string[] => {
    const argv = validSubtaskArgv();
    argv[argv.indexOf('--labels') + 1] = labels;
    return argv;
  };

  const withDesc = (desc: string): string[] => {
    const argv = validSubtaskArgv();
    argv[argv.indexOf('--desc') + 1] = desc;
    return argv;
  };

  const subtaskRefusals: Array<{ name: string; argv: string[]; expected: RegExp }> = [
    { name: 'missing --title', argv: withoutFlag(validSubtaskArgv(), '--title'), expected: /falta "--title"/ },
    { name: 'missing --desc', argv: withoutFlag(validSubtaskArgv(), '--desc'), expected: /falta "--desc"/ },
    { name: 'missing --labels', argv: withoutFlag(validSubtaskArgv(), '--labels'), expected: /falta "--labels"/ },
    {
      name: 'a bad tier value',
      argv: withLabels('tier:huge,path:direct,mode:headless,bc:desktop'),
      expected: /valor de "tier:" no permitido: "huge"/,
    },
    {
      name: 'no mode: label at all',
      argv: withLabels('tier:medium,path:direct,bc:desktop'),
      expected: /--labels debe declarar exactamente un "mode:" \(encontrados: 0\)/,
    },
    {
      name: 'two mode: labels',
      argv: withLabels('tier:medium,path:direct,mode:headless,mode:supervised,bc:desktop'),
      expected: /--labels debe declarar exactamente un "mode:" \(encontrados: 2\)/,
    },
    {
      name: 'an illegal mode value',
      argv: withLabels('tier:medium,path:direct,mode:sometimes,bc:desktop'),
      expected: /valor de "mode:" no permitido: "sometimes"/,
    },
    {
      name: 'a description with no "Test command:" line',
      argv: withDesc('Split into IPC bridge work, no test line here.'),
      expected: /debe declarar la línea "Test command:"/,
    },
    {
      name: 'a "Test command:" the allowlist refuses',
      argv: withDesc('Split into IPC bridge work.\n\nTest command: rm -rf /'),
      expected: /no pasa la allowlist/,
    },
    { name: '--parent smuggled', argv: [...validSubtaskArgv(), '--parent', 'T-1'], expected: /no se acepta "--parent"/ },
    { name: '--status smuggled', argv: [...validSubtaskArgv(), '--status', 'Done'], expected: /no permitida: "--status"/ },
    { name: 'mixed with --check-ac', argv: [...validSubtaskArgv(), '--check-ac', '3'], expected: /no se puede combinar con "--check-ac"/ },
    { name: 'mixed with --view', argv: [...validSubtaskArgv(), '--view'], expected: /no se puede combinar con "--view"/ },
  ];

  for (const { name, argv, expected } of subtaskRefusals) {
    it(`refuses ${name}`, () => {
      const result = validateWorkerEditArgs(argv, 'T-10');
      assert.equal(result.kind, 'refused', `${argv.join(' ')} must be refused`);
      if (result.kind === 'refused') {
        assert.match(result.reason, expected);
      }
    });
  }
});

// ── T-6: --desc-file, the robust way to pass multi-line text without `$'…\n…'` ──────────
//
// Four of five `--subtask` invocations were measured DENIED by the permission matcher for using
// `$'…\n…'` ANSI-C quoting: `$'` reads to it as a `$` expansion, not a quoted literal. `--desc-file`
// reads the description from a file instead, so a multi-line body never has to survive that quoting
// at all.

describe('validateWorkerEditArgs — subtask --desc-file', () => {
  const argvWithDescFile = (relativePath: string): string[] => {
    const argv = validSubtaskArgv();
    const descIndex = argv.indexOf('--desc');
    argv.splice(descIndex, 2, '--desc-file', relativePath);
    return argv;
  };

  it('reads the description from the file via the injected reader', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('notes/subtask-desc.txt'), 'T-10', {
      readSlotFile: (relativePath) => {
        assert.equal(relativePath, 'notes/subtask-desc.txt');
        return SUBTASK_DESC;
      },
    });
    assert.equal(result.kind, 'subtask');
    if (result.kind === 'subtask') {
      assert.equal(result.fields.desc, SUBTASK_DESC);
    }
  });

  it('refuses --desc and --desc-file together — the two are mutually exclusive', () => {
    const argv = [...validSubtaskArgv(), '--desc-file', 'notes/x.txt'];
    const result = validateWorkerEditArgs(argv, 'T-10', { readSlotFile: () => SUBTASK_DESC });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /mutuamente excluyentes/);
    }
  });

  it('refuses when neither --desc nor --desc-file is given', () => {
    const argv = validSubtaskArgv();
    const descIndex = argv.indexOf('--desc');
    argv.splice(descIndex, 2);
    const result = validateWorkerEditArgs(argv, 'T-10');
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /falta "--desc" o "--desc-file"/);
    }
  });

  it('refuses an absolute --desc-file path', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('/etc/passwd'), 'T-10', {
      readSlotFile: () => SUBTASK_DESC,
    });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /ruta absoluta/);
    }
  });

  it('refuses a --desc-file path starting with ~', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('~/notes.txt'), 'T-10', {
      readSlotFile: () => SUBTASK_DESC,
    });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /ruta absoluta/);
    }
  });

  it('refuses a --desc-file path with a ".." segment', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('../../etc/passwd'), 'T-10', {
      readSlotFile: () => SUBTASK_DESC,
    });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /no admite "\.\."/);
    }
  });

  it('refuses when the file cannot be read, without throwing', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('notes/missing.txt'), 'T-10', {
      readSlotFile: () => {
        throw new Error('ENOENT: no such file or directory');
      },
    });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /no se pudo leer/);
    }
  });

  it('still validates the file\'s content against the Test command:/Files to touch: rules', () => {
    const result = validateWorkerEditArgs(argvWithDescFile('notes/subtask-desc.txt'), 'T-10', {
      readSlotFile: () => 'Split into IPC bridge work, no test line here.',
    });
    assert.equal(result.kind, 'refused');
    if (result.kind === 'refused') {
      assert.match(result.reason, /debe declarar la línea "Test command:"/);
    }
  });
});

describe('the executable itself — --subtask', () => {
  it('runs the exact "backlog task create" argv, with -p binding the parent', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');

    const binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-edit-fake-backlog-'));
    const logPath = path.join(binDir, 'backlog-argv.json');
    fs.writeFileSync(
      path.join(binDir, 'backlog'),
      `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(logPath)}, JSON.stringify(process.argv.slice(2)));\n`,
      { mode: 0o755 },
    );

    const argv = [
      ...validSubtaskArgv(),
      '--ac',
      'Renderer can invoke a main-process handler and receive its result',
      '--priority',
      'Medium',
      '--type',
      'feature',
      '--depends-on',
      'T-9',
    ];
    const result = spawnSync(process.execPath, ['--import', 'tsx', path.join(import.meta.dirname, 'worker-edit.ts'), ...argv], {
      encoding: 'utf8',
      // Unlike the refusal-path tests above, this one actually reaches `execFileSync`, so
      // `BOARD_CWD_ENV` must name a directory that really exists — a nonexistent `cwd` fails
      // `spawnSync` with an ENOENT that Node reports against the executable name, not the cwd,
      // which would misreport this as "fake backlog not found" instead of "bad fixture cwd".
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`, [TASK_ID_ENV]: 'T-10', [BOARD_CWD_ENV]: binDir },
    });

    assert.equal(result.status, 0, result.stderr);
    const loggedArgv = JSON.parse(fs.readFileSync(logPath, 'utf8'));
    assert.deepEqual(loggedArgv, [
      'task',
      'create',
      'IPC bridge',
      '-p',
      'T-10',
      '--desc',
      SUBTASK_DESC,
      '-l',
      SUBTASK_LABELS,
      '--ac',
      'Renderer can invoke a main-process handler and receive its result',
      '--priority',
      'Medium',
      '--type',
      'feature',
      '--depends-on',
      'T-9',
    ]);
  });

  // End to end, with NO injected reader: the real `fs.readFileSync` path, resolved against the
  // spawned process's own cwd. `spawnSync` inherits the test runner's cwd (the repo root) when no
  // `cwd` override is given — the worker's real slot has its own `node_modules`, which a scratch
  // temp directory does not, and `tsx` needs to resolve from wherever the child's cwd lands.
  it('reads --desc-file relative to the process cwd with the real filesystem, end to end', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');

    const descFileRelativePath = path.join('scripts', 'backlog', '__fixtures__', '.desc-file-test.txt');
    const descFileAbsolutePath = path.join(import.meta.dirname, '__fixtures__', '.desc-file-test.txt');
    fs.writeFileSync(descFileAbsolutePath, SUBTASK_DESC, 'utf8');

    const binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-edit-fake-backlog-'));
    const logPath = path.join(binDir, 'backlog-argv.json');
    fs.writeFileSync(
      path.join(binDir, 'backlog'),
      `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(logPath)}, JSON.stringify(process.argv.slice(2)));\n`,
      { mode: 0o755 },
    );

    try {
      const argv = [
        'T-10',
        '--subtask',
        '--title',
        'IPC bridge',
        '--desc-file',
        descFileRelativePath,
        '--labels',
        SUBTASK_LABELS,
      ];
      const result = spawnSync(
        process.execPath,
        ['--import', 'tsx', path.join(import.meta.dirname, 'worker-edit.ts'), ...argv],
        {
          encoding: 'utf8',
          env: {
            ...process.env,
            PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`,
            [TASK_ID_ENV]: 'T-10',
            [BOARD_CWD_ENV]: binDir,
          },
        },
      );

      assert.equal(result.status, 0, result.stderr);
      const loggedArgv = JSON.parse(fs.readFileSync(logPath, 'utf8'));
      assert.ok(
        loggedArgv.includes(SUBTASK_DESC),
        'the logged backlog argv must carry the file content as --desc',
      );
    } finally {
      fs.rmSync(descFileAbsolutePath, { force: true });
    }
  });
});

// ── A subtask carries no lane ─────────────────────────────────────────────────

describe('validateWorkerEditArgs — subtask lane labels', () => {
  const withLabels = (labels: string): string[] => {
    const argv = validSubtaskArgv();
    argv[argv.indexOf('--labels') + 1] = labels;
    return argv;
  };

  for (const labels of [
    'tier:complex,path:sdd,mode:headless,bc:desktop',
    'tier:medium,lane:local,path:direct,mode:headless,bc:desktop',
    'tier:medium,lane:frontire,path:direct,mode:headless,bc:desktop',
  ]) {
    it(`accepts "${labels}"`, () => {
      assert.equal(validateWorkerEditArgs(withLabels(labels), 'T-10').kind, 'subtask');
    });
  }
});

describe('validateWorkerEditArgs — --ask-file', () => {
  const ask = (argv: string[], text = 'Which columns?\n\n---\n\nThe report names `none`.\n') =>
    validateWorkerEditArgs(['T-12', ...argv], 'T-12', { readSlotFile: () => text });

  it('takes the whole text of the file as one question', () => {
    assert.deepEqual(ask(['--ask-file', 'question.md']), {
      kind: 'ask',
      taskId: 'T-12',
      file: 'question.md',
      question: 'Which columns?\n\n---\n\nThe report names `none`.',
    });
  });

  const refusals: Array<{ name: string; argv: string[]; text?: string; expected: RegExp }> = [
    { name: 'no path', argv: ['--ask-file'], expected: /"--ask-file" espera/ },
    { name: 'another flag beside it', argv: ['--ask-file', 'q.md', '--status', 'Done'], expected: /a solas/ },
    { name: 'two questions at once', argv: ['--ask-file', 'a.md', '--ask-file', 'b.md'], expected: /a solas/ },
    { name: 'a subtask beside it', argv: ['--subtask', '--ask-file', 'q.md'], expected: /--ask-file/ },
    { name: 'an absolute path', argv: ['--ask-file', '/etc/hosts'], expected: /"--ask-file" no admite una ruta absoluta/ },
    { name: 'a path out of the slot', argv: ['--ask-file', 'a/../../q.md'], expected: /"--ask-file" no admite "\.\."/ },
    { name: 'an empty file', argv: ['--ask-file', 'q.md'], text: ' \n', expected: /vacío/ },
  ];
  for (const { name, argv, text, expected } of refusals) {
    it(`refuses ${name}`, () => {
      const result = ask(argv, text);
      assert.equal(result.kind, 'refused');
      assert.match(result.kind === 'refused' ? result.reason : '', expected);
    });
  }
});

// A slot carries links to the secrets of the main checkout (`scripts/worktree-link.sh`), and what these
// flags read ends up on the board, which is pushed.
describe('the files that --ask-file and --desc-file read — links', () => {
  for (const [flag, argv] of [
    ['--ask-file', (link: string) => ['--ask-file', link]],
    ['--desc-file', (link: string) => ['--subtask', '--title', 'x', '--labels', 'tier:medium,path:direct,mode:headless,bc:x', '--desc-file', link]],
  ] as const) {
    it(`refuses a link that leaves the slot in ${flag}`, () => {
      const outside = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'worker-edit-outside-')), 'target.txt');
      fs.writeFileSync(outside, 'NOT FOR THE BOARD\n\nTest command: pnpm test');
      const link = `worker-edit-link-${process.pid}.md`;
      fs.symlinkSync(outside, link);
      try {
        const result = validateWorkerEditArgs(['T-12', ...argv(link)], 'T-12');
        assert.equal(result.kind, 'refused');
        assert.match((result as { reason: string }).reason, /fuera del slot/);
      } finally {
        fs.rmSync(link);
      }
    });
  }
});

describe('the executable itself — --ask-file', () => {
  // The child runs from the repo root, as the --desc-file test above explains, so the question file
  // is written there under a name of its own.
  const askWithFakeCli = (exitCode: number) => {
    const binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-edit-fake-backlog-'));
    const logPath = path.join(binDir, 'argv.json');
    fs.writeFileSync(
      path.join(binDir, 'backlog'),
      `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(logPath)}, JSON.stringify(process.argv.slice(2)));\nprocess.exit(${exitCode});\n`,
      { mode: 0o755 },
    );
    const file = `worker-edit-question-${process.pid}-${exitCode}.md`;
    const question = `--starts like a flag\n\n${'x'.repeat(5000)}`;
    fs.writeFileSync(file, question);
    const result = spawnSync(
      process.execPath,
      ['--import', 'tsx', path.join(import.meta.dirname, 'worker-edit.ts'), 'T-12', '--ask-file', file],
      {
        encoding: 'utf8',
        env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`, [TASK_ID_ENV]: 'T-12', [BOARD_CWD_ENV]: binDir },
      },
    );
    const fileSurvived = fs.existsSync(file);
    fs.rmSync(file, { force: true });
    return { status: result.status, argv: JSON.parse(fs.readFileSync(logPath, 'utf8')) as string[], question, fileSurvived };
  };

  it('records the question uncut and removes the file, so the close never commits it', () => {
    const { status, argv, question, fileSurvived } = askWithFakeCli(0);
    assert.equal(status, 0);
    assert.deepEqual(argv, ['task', 'ask', 'T-12', '--author', 'worker', '--', question]);
    assert.equal(fileSurvived, false);
  });

  it('keeps the file when the board did not take the question', () => {
    const { status, fileSurvived } = askWithFakeCli(1);
    assert.notEqual(status, 0);
    assert.equal(fileSurvived, true);
  });
});
