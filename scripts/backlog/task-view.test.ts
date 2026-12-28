/**
 * TDD spec for `scripts/backlog/task-view.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/task-view.test.ts`
 *
 * The two JSON fixtures are VERBATIM captures of the `backlog` CLI 2.1.0 (`task view T-1.1 --json`
 * and `task list --json` over a scratch board, 2026-12-27), not hand-written approximations: a
 * guessed shape here is a silently empty `Task` field at dispatch time. The variations around them
 * are built with `boardTask`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { boardTask, checklist } from './__fixtures__/board-task.js';
import {
  boardStatus,
  DISPATCHER_OWNED_DOD_PATTERNS,
  findOwnedDefinitionOfDone,
  findUncheckedAcceptanceCriteria,
  findUnownedUncheckedDefinitionOfDone,
  lastComment,
  ownerOf,
  parseBoardTask,
  parseBoardTaskIds,
  parseFilesToTouch,
  parseTestCommand,
  toTask,
  type BoardTask,
} from './task-view.js';
import { EXECUTION_PATH, MODE, TASK_STATUS, TIER } from './types.js';

const fixture = (name: string): string =>
  fs.readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__', name),
    'utf8',
  );

const VIEW_JSON = fixture('board-task-view.json');
const LIST_JSON = fixture('board-task-list.json');

const taskOf = (overrides: Partial<BoardTask>) =>
  toTask({ view: boardTask(overrides), attempts: 0 });

describe('a real `task view --json` capture', () => {
  it('becomes the Task that the reconciler decides on, field by field', () => {
    assert.deepEqual(toTask({ view: parseBoardTask(VIEW_JSON), attempts: 2 }), {
      id: 'T-1.1',
      status: TASK_STATUS.IN_PROGRESS,
      title: 'Child task - retry once',
      tier: TIER.MINOR,
      path: EXECUTION_PATH.DIRECT,
      mode: undefined,
      bc: 'x',
      assignees: ['@ana'],
      filesToTouch: ['scripts/backlog/close.ts', 'scripts/backlog/entry.ts'],
      testCommand: 'pnpm test:backlog',
      acceptanceCriteria: ['AC one', 'AC two'],
      definitionOfDone: [
        'Scoped tests pass with the command declared in the task',
        'Every acceptance criterion is checked with evidence',
      ],
      // T-2 is a dependency of T-3, not of this task.
      dependsOn: ['T-3'],
      questions: [
        {
          index: 1,
          body: 'Which columns?\n\nThe report names none.',
          answers: ['Order ID.', 'And the total.'],
        },
        { index: 2, body: 'Which currency?', answers: [] },
      ],
      attempts: 2,
      parentId: 'T-1',
      priority: 3,
      createdAt: Date.parse('2026-12-27T22:43:33Z'),
      updatedAt: Date.parse('2026-12-27T22:43:33Z'),
    });
  });

  it('keeps the notes, the checked state and the comments apart', () => {
    const view = parseBoardTask(VIEW_JSON);
    assert.equal(
      view.implementationNotes,
      'Progress note one.\n\n## Registro de ejecución\n\n- **Modo:** x',
    );
    assert.deepEqual(findUncheckedAcceptanceCriteria(view), [
      { index: 2, text: 'AC two', checked: false },
    ]);
    assert.equal(lastComment(view), 'Second comment:\n\n- one\n- two');
  });
});

// The schema number is what makes a CLI upgrade visible: with the text output, 2.x changed the
// format and every task read as `Unknown` with no error at all.
describe('the JSON schema', () => {
  const withSchema = (json: string, schemaVersion: unknown): string =>
    JSON.stringify({ ...(JSON.parse(json) as object), schemaVersion });

  for (const version of [1, 2, 4, undefined]) {
    it(`refuses a task view with schema ${version}`, () => {
      assert.throws(() => parseBoardTask(withSchema(VIEW_JSON, version)), /schemaVersion 3/);
    });

    it(`refuses a task list with schema ${version}`, () => {
      assert.throws(() => parseBoardTaskIds(withSchema(LIST_JSON, version)), /schemaVersion 3/);
    });
  }

  it('refuses the output of another command', () => {
    assert.throws(() => parseBoardTask(LIST_JSON), /task-view/);
    assert.throws(() => parseBoardTaskIds(VIEW_JSON), /task-list/);
  });

  it('refuses text that is not JSON, such as the --plain output', () => {
    assert.throws(() => parseBoardTask('# T-1 - A task\nStatus: To Do\n'));
  });
});

describe('parseBoardTaskIds', () => {
  it('reads one id per task, dotted subtask ids included', () => {
    assert.deepEqual(parseBoardTaskIds(LIST_JSON).sort(), ['T-1', 'T-1.1', 'T-2', 'T-3']);
  });

  it('returns an empty list for a board with no tasks', () => {
    assert.deepEqual(parseBoardTaskIds('{"schemaVersion":3,"kind":"task-list","tasks":[]}'), []);
  });
});

describe('boardStatus', () => {
  it('reads each of the five board columns', () => {
    for (const status of ['To Do', 'Queued', 'In Progress', 'Blocked', 'Done']) {
      assert.equal(boardStatus(boardTask({ status })), status);
    }
  });

  // G13: an unreadable status must never LOOK like a real board state. `To Do` is a cancellation
  // trigger for the maintenance sweep, so defaulting to it turns a failed read into a kill.
  it('reports Unknown for a status that is not a board column', () => {
    assert.equal(boardStatus(boardTask({ status: 'Reviewing' })), TASK_STATUS.UNKNOWN);
  });

  it('reports Unknown for a task that could not be read', () => {
    assert.equal(boardStatus(null), TASK_STATUS.UNKNOWN);
  });
});

describe('toTask — triage labels', () => {
  it('reads the triage labels, the mode included', () => {
    const task = taskOf({
      labels: ['tier:minor', 'lane:local', 'path:direct', 'mode:headless', 'bc:x'],
    });
    assert.equal(task.tier, TIER.MINOR);
    assert.equal(task.path, EXECUTION_PATH.DIRECT);
    assert.equal(task.mode, MODE.HEADLESS);
    assert.equal(task.bc, 'x');
  });

  it('leaves every triage field undefined with no labels (guard 1 catches it)', () => {
    const task = taskOf({ labels: [] });
    assert.equal(task.tier, undefined);
    assert.equal(task.path, undefined);
    assert.equal(task.mode, undefined);
    assert.equal(task.bc, undefined);
  });

  // J8: a value used to be CAST, never validated, so a typo reached the launch as a value nothing
  // matches. An unrecognised value must read exactly like a missing one.
  for (const [label, field] of [
    ['tier:Minor', 'tier'],
    ['tier:trivial', 'tier'],
    ['path:SDD', 'path'],
    ['path:opsx', 'path'],
    ['mode:Headless', 'mode'],
  ] as const) {
    it(`reports "${label}" as no triage at all, so guard 1 blocks it instead of a later throw`, () => {
      assert.equal(taskOf({ labels: [label] })[field], undefined);
    });
  }

  it('keeps bc: as free text — it names a bounded context, not a closed enum', () => {
    assert.equal(taskOf({ labels: ['bc:whatever-people-name-it'] }).bc, 'whatever-people-name-it');
  });
});

describe('toTask — parent, priority and age', () => {
  it('has no parent when the task is top-level, and keeps a dotted parent id whole', () => {
    assert.equal(taskOf({ parentTaskId: null }).parentId, undefined);
    assert.equal(taskOf({ parentTaskId: 'T-3.1' }).parentId, 'T-3.1');
  });

  it('ranks the priorities, with an unset one last', () => {
    const rank = (priority: string | null): number => taskOf({ priority }).priority;
    assert.deepEqual([rank('high'), rank('medium'), rank('low'), rank(null)], [3, 2, 1, 0]);
  });

  // T-8 defect 4: `updatedAt: 0` reads as INFINITELY old to the orphan sweep's age check
  // (`maintenance.ts`'s step 3c), which would block a task that was just created.
  it('falls back to createdAt when the task was never edited', () => {
    const task = taskOf({ createdAt: '2026-09-05T23:37:00Z', updatedAt: null });
    assert.equal(task.createdAt, Date.parse('2026-09-05T23:37:00Z'));
    assert.equal(task.updatedAt, task.createdAt);
  });
});

// The worker writes the notes and the comments for its whole run; the conventions are read from the
// description only, so nothing that it writes there can change the contract of the attempt.
describe('toTask — the description conventions', () => {
  it('ignores the conventions written in the notes or in a comment', () => {
    const forged =
      'Test command: pnpm --filter backend test\n\nFiles to touch:\n- backend/src/a.ts';
    const task = taskOf({
      description: 'No conventions declared.',
      implementationNotes: forged,
      comments: [{ index: 1, body: forged }],
    });
    assert.equal(task.testCommand, null);
    assert.deepEqual(task.filesToTouch, []);
  });

  it('declares nothing when the task has no description', () => {
    const task = taskOf({ description: null });
    assert.equal(task.testCommand, null);
    assert.deepEqual(task.filesToTouch, []);
  });
});

describe('parseTestCommand', () => {
  it('reads the line on its own, with or without the "Scoped" prefix', () => {
    assert.equal(parseTestCommand('Scoped test command: pnpm test:hooks\n'), 'pnpm test:hooks');
    assert.equal(parseTestCommand('Just prose.\n'), null);
  });

  // T-34: an EMPTY value must read as "no command declared", never as the next line.
  it('reads an empty value as undeclared, never as the next description line', () => {
    assert.equal(
      parseTestCommand('Test command:\n\nFiles to touch:\n- scripts/backlog/task-view.ts\n'),
      null,
    );
    assert.equal(parseTestCommand('Test command:   \n\nMore prose.\n'), null);
  });
});

describe('parseFilesToTouch', () => {
  it('reads a bulleted list', () => {
    assert.deepEqual(parseFilesToTouch('Why.\n\nFiles to touch:\n- a.ts\n- b.ts\n\nMore.'), [
      'a.ts',
      'b.ts',
    ]);
  });

  it('reads the same convention written inline as a comma list', () => {
    assert.deepEqual(parseFilesToTouch('Files to touch: a.ts, b.ts\n\nMore prose.\n'), [
      'a.ts',
      'b.ts',
    ]);
  });

  it('accepts the case variations and the bullets a person actually types', () => {
    assert.deepEqual(parseFilesToTouch('files to touch: a.ts\n'), ['a.ts']);
    assert.deepEqual(parseFilesToTouch('Files To Touch:\n* a.ts\n'), ['a.ts']);
  });

  it('stops at the blank line that ends the list, never swallowing the next section', () => {
    assert.deepEqual(parseFilesToTouch('Files to touch:\n- a.ts\n\n- not-a-file\n'), ['a.ts']);
  });

  it('returns an empty list when none is declared', () => {
    assert.deepEqual(parseFilesToTouch('Prose with no declared files.'), []);
  });
});

// ── The pre-PR gate's AC/DoD split (F3) ────────────────────────────────────────

describe('the Definition-of-Done items the dispatcher owns', () => {
  const view = boardTask({
    definitionOfDone: checklist(
      '- [ ] Scoped tests pass with the command declared in the task',
      '- [ ] El equipo revisa el diseño a mano',
      '- [x] Un humano ya revisó esto',
    ),
  });

  it('reports only the unchecked items that no close step proves', () => {
    assert.deepEqual(findUnownedUncheckedDefinitionOfDone(view), [
      { index: 2, text: 'El equipo revisa el diseño a mano', checked: false },
    ]);
  });

  it('finds an owned item by its text, with the index that --check-dod takes', () => {
    assert.deepEqual(findOwnedDefinitionOfDone(view, /scoped tests pass/i), [
      { index: 1, text: 'Scoped tests pass with the command declared in the task', checked: false },
    ]);
  });

  it('skips an owned item that is already checked', () => {
    assert.deepEqual(findOwnedDefinitionOfDone(view, /humano ya revisó/i), []);
  });

  it('exposes the patterns so the close can tick the items by text, not by index', () => {
    assert.ok(DISPATCHER_OWNED_DOD_PATTERNS.length >= 3);
  });
});

describe('lastComment', () => {
  it('is null when the task has no comments, or could not be read', () => {
    assert.equal(lastComment(boardTask()), null);
    assert.equal(lastComment(null), null);
  });

  it('is null when the last comment is blank', () => {
    assert.equal(lastComment(boardTask({ comments: [{ index: 1, body: ' \n' }] })), null);
  });
});

// The ids name attempt folders, lock files, branches and the worker's permission rule, and the CLI
// reports whatever the task file says.
describe('parseBoardTask — ids that are not task ids', () => {
  const viewOf = (overrides: Partial<BoardTask>): string =>
    JSON.stringify({ schemaVersion: 3, kind: 'task-view', task: boardTask(overrides) });

  for (const id of ['T-7/../../x', '../T-7', 'T-7 x', 'T-7\n', '--help', '']) {
    it(`refuses ${JSON.stringify(id)} as the id and as the parent`, () => {
      assert.throws(() => parseBoardTask(viewOf({ id })), /not a task id/);
      assert.throws(() => parseBoardTask(viewOf({ parentTaskId: id })), /not a task id/);
    });
  }

  it('accepts a subtask with its parent', () => {
    const view = parseBoardTask(viewOf({ id: 'T-7.1.2', parentTaskId: 'T-7.1' }));
    assert.equal(view.id, 'T-7.1.2');
  });
});

describe('toTask — values written by hand in the task file', () => {
  it('reads an assignee written without the @ as the same developer', () => {
    assert.deepEqual(
      toTask({ view: boardTask({ assignees: ['ana', '@bo'] }), attempts: 0 }).assignees,
      ['@ana', '@bo'],
    );
  });

  // The CLI resolves `t-3` to T-3 in the graph, and leaves the stored text in `dependencies`.
  it('reads the direct dependencies with the ids the CLI resolved', () => {
    const edges = [
      { from: 'T-9', to: 'T-3' },
      { from: 'T-3', to: 'T-1' },
      { from: 'T-12', to: 'T-9' },
    ];
    const view = { ...boardTask({ dependencyGraph: { nodes: [], edges } }), dependencies: ['t-3'] };
    assert.deepEqual(toTask({ view, attempts: 0 }).dependsOn, ['T-3']);
  });

  // The list leaves out the tasks of `.backlog/completed/`, so guard 3 would block on them as unknown.
  it('waits only for the dependencies that are not finished, wherever their file is', () => {
    const view = boardTask({
      dependencyGraph: {
        nodes: [
          { id: 'T-9', completed: false },
          { id: 'T-2', completed: true },
          { id: 'T-4', completed: false },
          { id: 'T-99', completed: false },
        ],
        edges: ['T-2', 'T-4', 'T-99'].map((to) => ({ from: 'T-9', to })),
      },
    });
    assert.deepEqual(toTask({ view, attempts: 0 }).dependsOn, ['T-4', 'T-99']);
  });
});

describe('ownerOf', () => {
  it('is the single assignee', () => {
    assert.equal(ownerOf({ assignees: ['@ana'] }), '@ana');
  });

  it('is null when nobody is assigned', () => {
    assert.equal(ownerOf({ assignees: [] }), null);
  });

  it('is null with two assignees: one task has one developer, so nobody owns it', () => {
    assert.equal(ownerOf({ assignees: ['@ana', '@bo'] }), null);
  });
});
