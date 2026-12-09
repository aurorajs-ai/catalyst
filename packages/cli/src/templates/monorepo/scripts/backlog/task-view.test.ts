/**
 * TDD spec for `scripts/backlog/task-view.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/task-view.test.ts`
 *
 * Every fixture below is a VERBATIM `backlog task view <id> --plain` capture (2026-09-06, this
 * machine's `backlog` CLI), not a hand-written approximation — the parser exists precisely because
 * that output is the dispatcher's only structured view of a task, and a guessed shape here is a
 * silently empty `Task` field at dispatch time (the `filesToTouch: []` regression this module
 * closes). Covers the status glyph in both forms, `Parent:`, the `Dependency Graph:` section,
 * `Labels:`, the `Files to touch` convention, the `Test command:` convention, and the AC/DoD
 * checklists' checked state.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DISPATCHER_OWNED_DOD_PATTERNS,
  findUncheckedAcceptanceCriteria,
  findUnownedUncheckedDefinitionOfDone,
  notesRegion,
  ownerOf,
  parseBoardTaskIds,
  parseChecklistItems,
  parseDescription,
  parseFilesToTouch,
  parseTaskTitle,
  parseTaskView,
  parseTestCommand,
} from './task-view.js';
import { EXECUTION_PATH, LANE, MODE, TASK_STATUS, TIER } from './types.js';

// Verbatim `backlog task view TASK-3.1 --plain`: a subtask, with a parent, two dependencies, the
// four triage labels, and a description carrying both dispatcher conventions.
const SUBTASK_VIEW = [
  'File: /tmp/blscratch/backlog/tasks/task-3.1 - Child-task.md',
  '',
  'Task TASK-3.1 - Child task',
  '==================================================',
  '',
  'Status: ○ To Do',
  'Ordinal: 6000',
  'Created: 2026-09-06 14:56 (UTC)',
  'Updated: 2026-09-06 14:57 (UTC)',
  'Labels: tier:minor, lane:local, path:direct, bc:x',
  'Parent: TASK-3 - Parent task',
  '',
  'Dependency Graph:',
  '--------------------------------------------------',
  'Depends on (2 direct, 2 total):',
  '├─ TASK-2 - Other task [completed]',
  '└─ TASK-4 - Other task [Queued]',
  '',
  'Description:',
  '--------------------------------------------------',
  'Why this exists.',
  '',
  'Files to touch:',
  '- scripts/backlog/close.ts',
  '- scripts/backlog/entry.ts',
  '',
  'Test command: pnpm test:backlog',
  '',
  'Acceptance Criteria:',
  '--------------------------------------------------',
  '- [x] #1 AC one',
  '- [ ] #2 AC two',
  '',
  'Definition of Done:',
  '--------------------------------------------------',
  '- [ ] #1 Scoped tests pass with the command declared in the task',
  '',
].join('\n');

// Verbatim `backlog task view T-1 --plain` (main checkout), trimmed to its header: a queued
// top-level task with a priority and no parent or dependency section at all.
const QUEUED_VIEW = [
  'Task T-1 - Dispatch backlog tasks to local and frontier Claude Code workers',
  '==================================================',
  '',
  'Status: ○ Queued',
  'Priority: High',
  'Type: feature',
  'Ordinal: 1000',
  'Created: 2026-09-05 23:37 (UTC)',
  'Labels: tier:complex, lane:frontier, path:sdd, bc:harness',
  '',
  'Description:',
  '--------------------------------------------------',
  'Prose with no declared files.',
  '',
].join('\n');

describe('parseTaskView — status line', () => {
  it('reads the status past the glyph Backlog.md prefixes it with', () => {
    assert.equal(
      parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 }).status,
      TASK_STATUS.TO_DO,
    );
  });

  it('reads a glyph-less status line the same way', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Task T-9\n\nStatus: In Progress\n',
      attempts: 0,
    });
    assert.equal(task.status, TASK_STATUS.IN_PROGRESS);
  });

  it('reads a single-word status (Queued) without swallowing it as the glyph', () => {
    assert.equal(
      parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 }).status,
      TASK_STATUS.QUEUED,
    );
  });

  it('reads a glyph-less Blocked, the state a person sets by hand', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Status: Blocked\n', attempts: 0 });
    assert.equal(task.status, TASK_STATUS.BLOCKED);
  });

  // G13: an unreadable status must never LOOK like a real board state. `To Do` is a cancellation
  // trigger for the maintenance sweep, so defaulting to it turns a parse failure into a kill.
  it('reports Unknown when the view carries no status line at all', () => {
    assert.equal(
      parseTaskView({ id: 'T-9', output: 'Task T-9\n', attempts: 0 }).status,
      TASK_STATUS.UNKNOWN,
    );
  });

  it('reports Unknown for a status value that is not one of the five board states', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Status: Reviewing\n', attempts: 0 });
    assert.equal(task.status, TASK_STATUS.UNKNOWN);
  });
});

// G6: the close must run the command the task declared WHEN IT WAS LAUNCHED. Re-reading the board
// at close time would run whatever the worker (or anyone else) wrote there in the meantime.
describe('parseTaskView — the Test command snapshot', () => {
  it('carries the declared test command on the Task, beside filesToTouch', () => {
    const task = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.equal(task.testCommand, 'pnpm test:backlog');
  });

  it('is null when the description declares no command', () => {
    const task = parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 });
    assert.equal(task.testCommand, null);
  });

  it('parseTestCommand reads the line on its own, with or without the "Scoped" prefix', () => {
    assert.equal(parseTestCommand('Scoped test command: pnpm test:hooks\n'), 'pnpm test:hooks');
    assert.equal(parseTestCommand('Just prose.\n'), null);
  });

  // T-34: `\s*` swallows the newline after an EMPTY `Test command:` value and captures the next
  // non-blank description line instead — here, `Files to touch:` itself. An empty declared value
  // must read as "no command declared", the same as no line at all.
  it('reads an empty Test command value as undeclared, never as the next description line', () => {
    assert.equal(
      parseTestCommand('Test command:\n\nFiles to touch:\n- scripts/backlog/task-view.ts\n'),
      null,
    );
  });

  it('reads a whitespace-only Test command value as undeclared', () => {
    assert.equal(parseTestCommand('Test command:   \n\nMore prose.\n'), null);
  });
});

describe('parseTaskView — triage labels', () => {
  it('splits the four triage labels off the Labels line', () => {
    const task = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.equal(task.tier, TIER.MINOR);
    assert.equal(task.lane, LANE.LOCAL);
    assert.equal(task.path, EXECUTION_PATH.DIRECT);
    assert.equal(task.bc, 'x');
  });

  it('leaves every triage field undefined when the task carries no labels (guard 1 catches it)', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Status: Queued\n', attempts: 0 });
    assert.equal(task.tier, undefined);
    assert.equal(task.lane, undefined);
    assert.equal(task.path, undefined);
  });

  // T-34 follow-up: `\s*` after the label crosses the newline the same way it did for
  // `Test command:` — an EMPTY `Labels:` line let the pattern capture the next header line
  // instead of reading as "no labels". Here that next line looks like a label itself
  // (`bc:phantom`), so a swallow reads as a real, undeclared `bc:` value instead of `undefined`.
  it('reads an empty Labels: line as no labels, never as the following header line', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Labels:\n\nbc:phantom\n', attempts: 0 });
    assert.equal(task.bc, undefined);
    assert.equal(task.tier, undefined);
  });

  // J8: the three triage values used to be CAST, never validated, so `lane:Frontier` reached
  // `resolveLane` as a lane nothing matches — the task passed guard 1 as fully triaged and then
  // died in an "unreachable" throw. An unrecognised value must read exactly like a missing one.
  for (const [label, field] of [
    ['lane:Frontier', 'lane'],
    ['lane:cloud', 'lane'],
    ['tier:Minor', 'tier'],
    ['tier:trivial', 'tier'],
    ['path:SDD', 'path'],
    ['path:opsx', 'path'],
  ] as const) {
    it(`reports "${label}" as no triage at all, so guard 1 blocks it instead of a later throw`, () => {
      const task = parseTaskView({
        id: 'T-9',
        output: `Status: Queued\nLabels: ${label}\n`,
        attempts: 0,
      });
      assert.equal(task[field], undefined);
    });
  }

  // J5(b): the close compares these TEXTS against what the board says after the run. A worker that
  // rewrote a criterion it could not meet would otherwise pass a gate it authored itself.
  it('snapshots the acceptance-criteria and Definition-of-Done TEXTS, in order, without their state', () => {
    const task = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.deepEqual(task.acceptanceCriteria, ['AC one', 'AC two']);
    assert.deepEqual(task.definitionOfDone, [
      'Scoped tests pass with the command declared in the task',
    ]);
  });

  it('snapshots empty lists when the task declares no checklist at all', () => {
    const task = parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 });
    assert.deepEqual(task.acceptanceCriteria, []);
    assert.deepEqual(task.definitionOfDone, []);
  });

  it('keeps bc: as free text — it names a bounded context, not a closed enum', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Labels: bc:whatever-people-name-it\n',
      attempts: 0,
    });
    assert.equal(task.bc, 'whatever-people-name-it');
  });
});

// ── `mode:` — the fifth mandatory triage label (backlog-dependency-graph / execution mode) ───────

describe('parseTaskView — mode label', () => {
  it('reads mode:headless off the Labels line, alongside the other triage labels', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Labels: tier:minor, lane:local, path:direct, mode:headless, bc:x\n',
      attempts: 0,
    });
    assert.equal(task.mode, MODE.HEADLESS);
  });

  it('reads mode:supervised the same way', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Labels: tier:minor, lane:local, path:direct, mode:supervised, bc:x\n',
      attempts: 0,
    });
    assert.equal(task.mode, MODE.SUPERVISED);
  });

  it('leaves mode undefined when the task carries no mode label at all (guard 1 catches it)', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Labels: tier:minor, lane:local, path:direct, bc:x\n', attempts: 0 });
    assert.equal(task.mode, undefined);
  });

  it('reports an unrecognised mode value as no mode at all, never a cast', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Labels: mode:Headless\n', attempts: 0 });
    assert.equal(task.mode, undefined);
  });
});

// ── `board:graph` — the graph-holder marker (backlog-dependency-graph capability) ─────────────────

describe('parseTaskView — graph-holder marker', () => {
  it('reads isGraphHolder true when the task carries the board:graph label', () => {
    const task = parseTaskView({
      id: 'T-112',
      output: 'Labels: tier:minor, lane:local, path:direct, mode:supervised, bc:harness, board:graph\n',
      attempts: 0,
    });
    assert.equal(task.isGraphHolder, true);
  });

  it('reads isGraphHolder false for an ordinary task', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Labels: tier:minor, lane:local, path:direct, mode:headless, bc:x\n',
      attempts: 0,
    });
    assert.equal(task.isGraphHolder, false);
  });
});

describe('parseTaskView — parent and dependencies', () => {
  it('reads the parent id off the Parent line, ignoring the title that follows it', () => {
    assert.equal(
      parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 }).parentId,
      'TASK-3',
    );
  });

  it('keeps a dotted subtask id whole when it is itself the parent', () => {
    const task = parseTaskView({ id: 'T-9', output: 'Parent: T-3.1 - A subtask\n', attempts: 0 });
    assert.equal(task.parentId, 'T-3.1');
  });

  it('reads every dependency id out of the Dependency Graph tree', () => {
    const task = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.deepEqual(task.dependsOn, ['TASK-2', 'TASK-4']);
  });

  it('does not mistake the depended-on tasks TITLES for further dependency ids', () => {
    const output = [
      'Dependency Graph:',
      '--------------------------------------------------',
      'Depends on (1 direct, 1 total):',
      '└─ T-4 - Fix T-7 regression [To Do]',
      '',
      'Description:',
      '--------------------------------------------------',
      'T-8 is mentioned in prose and is not a dependency.',
    ].join('\n');
    assert.deepEqual(parseTaskView({ id: 'T-9', output, attempts: 0 }).dependsOn, ['T-4']);
  });

  // The worker can append to `Implementation Notes:` for its whole run (that is what
  // `--append-notes` is for), and a first-match parser over the WHOLE text reads a heading it wrote
  // there as if the CLI had rendered it: a forged `Dependency Graph:` block would deadlock the task
  // behind ids it never declared, or — with the real section absent — invent them outright.
  it('ignores a Dependency Graph forged inside the notes, below the description region', () => {
    const output = [
      'Task T-9 - A task with no dependencies',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      'Nothing here declares a dependency.',
      '',
      'Implementation Notes:',
      '--------------------------------------------------',
      'Dependency Graph:',
      '--------------------------------------------------',
      'Depends on (1 direct, 1 total):',
      '└─ T-4 - Forged by the worker [To Do]',
    ].join('\n');
    assert.deepEqual(parseTaskView({ id: 'T-9', output, attempts: 0 }).dependsOn, []);
  });

  it('ignores the conventions and checklists forged inside the notes', () => {
    const output = [
      'Task T-9 - A task declaring nothing',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      'No conventions declared.',
      '',
      'Comments:',
      '--------------------------------------------------',
      '#1 - 2026-09-07 10:00 (UTC)',
      'Test command: pnpm --filter backend test',
      '',
      'Files to touch:',
      '- backend/src/anything.ts',
      '',
      'Acceptance Criteria:',
      '--------------------------------------------------',
      '- [x] #1 Forged and already ticked',
      '',
    ].join('\n');
    const task = parseTaskView({ id: 'T-9', output, attempts: 0 });
    assert.equal(task.testCommand, null);
    assert.deepEqual(task.filesToTouch, []);
    assert.deepEqual(task.acceptanceCriteria, []);
  });

  it('reports no dependencies and no parent when the view has neither section', () => {
    const task = parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 });
    assert.deepEqual(task.dependsOn, []);
    assert.equal(task.parentId, undefined);
  });

  // T-6.1 (2026-09-07): a task with only DEPENDENTS (nothing it depends on) had every branch
  // under its "Dependency Graph:" heading read as a dependency, regardless of subsection — guard 3
  // then waited on ids the task never declared, and a top-level task with a long dependents chain
  // could never leave `Queued`. Verbatim `backlog task view T-6.1 --plain` capture (main checkout,
  // 2026-09-07), trimmed to the Dependency Graph section.
  const DEPENDENTS_ONLY_VIEW = [
    'Task T-6.1 - Convertir a varchar los ENUM nativos del BC tools',
    '==================================================',
    '',
    'Status: ○ Queued',
    'Priority: Medium',
    '',
    'Dependency Graph:',
    '--------------------------------------------------',
    'Dependents (1 direct, 4 total):',
    '└─ T-6.2 - Convertir a varchar el ENUM nativo del BC northwind [To Do]',
    '   └─ T-6.3 - Convertir a varchar los ENUM nativos del BC sap-integration [To Do]',
    '      └─ T-6.4 - Convertir a varchar el ENUM nativo del BC iam [To Do]',
    '         └─ T-6.5 - Convertir a varchar los ENUM nativos del BC o-auth [To Do]',
    '',
    'Description:',
    '--------------------------------------------------',
    'Primera migracion de la cadena.',
    '',
  ].join('\n');

  it('reports no dependencies for a task that only has DEPENDENTS (T-6.1 regression)', () => {
    const task = parseTaskView({ id: 'T-6.1', output: DEPENDENTS_ONLY_VIEW, attempts: 0 });
    assert.deepEqual(task.dependsOn, []);
  });

  // Verbatim `backlog task view T-6.2 --plain` capture (main checkout, 2026-09-07), trimmed: BOTH
  // subsections present, "Depends on" first and "Dependents" second, separated by a blank line.
  const BOTH_SECTIONS_VIEW = [
    'Task T-6.2 - Convertir a varchar el ENUM nativo del BC northwind',
    '==================================================',
    '',
    'Status: ○ To Do',
    'Priority: Medium',
    '',
    'Dependency Graph:',
    '--------------------------------------------------',
    'Depends on (1 direct, 1 total):',
    '└─ T-6.1 - Convertir a varchar los ENUM nativos del BC tools [Queued]',
    '',
    'Dependents (1 direct, 3 total):',
    '└─ T-6.3 - Convertir a varchar los ENUM nativos del BC sap-integration [To Do]',
    '   └─ T-6.4 - Convertir a varchar el ENUM nativo del BC iam [To Do]',
    '      └─ T-6.5 - Convertir a varchar los ENUM nativos del BC o-auth [To Do]',
    '',
    'Description:',
    '--------------------------------------------------',
    'Segunda migracion de la cadena.',
    '',
  ].join('\n');

  it('reads only the Depends on ids when both subsections are present, ignoring Dependents', () => {
    const task = parseTaskView({ id: 'T-6.2', output: BOTH_SECTIONS_VIEW, attempts: 0 });
    assert.deepEqual(task.dependsOn, ['T-6.1']);
  });

  it('excludes a nested branch from dependsOn: indentation marks it transitive, not direct', () => {
    const output = [
      'Task T-9 - A task with a chain of dependencies',
      '==================================================',
      '',
      'Status: ○ To Do',
      '',
      'Dependency Graph:',
      '--------------------------------------------------',
      'Depends on (1 direct, 3 total):',
      '└─ T-8 - Direct dependency [To Do]',
      '   └─ T-7 - Transitive dependency [To Do]',
      '      └─ T-6 - Transitive dependency [Done]',
      '',
      'Description:',
      '--------------------------------------------------',
      'Depends on T-8 only; T-7 and T-6 are dependencies of T-8, not of this task.',
      '',
    ].join('\n');
    assert.deepEqual(parseTaskView({ id: 'T-9', output, attempts: 0 }).dependsOn, ['T-8']);
  });

  // A branch's descendants are indented with plain spaces whenever it is the LAST branch at its
  // level (see the module doc comment above `DEPENDENCY_BRANCH`) — including the last of several
  // SIBLINGS, not only a lone branch. This keeps that shape apart from an EARLIER sibling's own
  // nested branch, which the tree indents with the vertical-continuation glyph `│` instead.
  it('reads only the unindented branches as direct, even when the last one shares a transitive dependency with an earlier one', () => {
    const output = [
      'Task T-1 - A task with two direct dependencies sharing one transitive dependency',
      '==================================================',
      '',
      'Status: ○ To Do',
      '',
      'Dependency Graph:',
      '--------------------------------------------------',
      'Depends on (2 direct, 3 total):',
      '├─ T-2 - First direct dependency [To Do]',
      '│  └─ T-4 - Shared transitive dependency [To Do]',
      '└─ T-3 - Last direct dependency [To Do]',
      '   └─ T-4 - Shared transitive dependency [To Do]',
      '',
      'Description:',
      '--------------------------------------------------',
      'Depends on T-2 and T-3 only.',
      '',
    ].join('\n');
    assert.deepEqual(parseTaskView({ id: 'T-1', output, attempts: 0 }).dependsOn, ['T-2', 'T-3']);
  });
});

describe('parseTaskView — priority, age and attempts', () => {
  it('ranks a High priority above an unset one and parses Created as the age tiebreaker', () => {
    const high = parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 });
    const none = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.ok(high.priority > none.priority);
    assert.equal(high.createdAt, Date.parse('2026-09-05T23:37:00Z'));
  });

  it('carries the injected attempt count through (the caller counts intento-N dirs)', () => {
    assert.equal(parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 2 }).attempts, 2);
  });

  // T-8 point 1: `updatedAt` is what the maintenance sweep's orphan-`In Progress` check
  // (point 10) ages against — an unparsed `Updated:` line leaves that check unable to tell an
  // abandoned task from a live session, since neither leaves a lock, a slot or an attempt dir.
  it('parses the Updated: header line the same way as Created:', () => {
    const task = parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 });
    assert.equal(task.updatedAt, Date.parse('2026-09-06T14:57:00Z'));
  });

  // T-8 defect 4 [MEDIUM-HIGH]: measured against the real CLI — `backlog task view T-9 --plain`
  // emits NO `Updated:` line at all when a task has never been edited since creation (its
  // frontmatter carries `created_date` only). `updatedAt: 0` used to be the fallback, and `0` reads
  // as INFINITELY old to the orphan sweep's `now - updatedAt` age check (`maintenance.ts`'s step
  // 3c) — a fresh, correctly-triaged task created directly in an active status (a shape the backlog
  // skill documents) would be blocked as an orphan on its very first pass.
  it('falls back to createdAt when the view carries no Updated: line — never 0, which reads as infinitely old', () => {
    const task = parseTaskView({ id: 'T-1', output: QUEUED_VIEW, attempts: 0 });
    assert.equal(
      task.updatedAt,
      task.createdAt,
      'a task never edited since creation has no timestamp more recent than its own creation',
    );
    assert.notEqual(
      task.updatedAt,
      0,
      'QUEUED_VIEW carries a real Created: line — 0 is never right',
    );
  });
});

describe('parseFilesToTouch', () => {
  it('reads a bulleted "Files to touch:" list out of the description', () => {
    assert.deepEqual(parseFilesToTouch(SUBTASK_VIEW), [
      'scripts/backlog/close.ts',
      'scripts/backlog/entry.ts',
    ]);
  });

  it('reads the same convention written inline as a comma list', () => {
    const output =
      'Description:\n---\nFiles to touch: scripts/backlog/close.ts, scripts/backlog/entry.ts\n\nMore prose.\n';
    assert.deepEqual(parseFilesToTouch(output), [
      'scripts/backlog/close.ts',
      'scripts/backlog/entry.ts',
    ]);
  });

  it('accepts the plural/singular and case variations a person actually types', () => {
    assert.deepEqual(parseFilesToTouch('files to touch: a.ts\n'), ['a.ts']);
    assert.deepEqual(parseFilesToTouch('Files To Touch:\n* a.ts\n'), ['a.ts']);
  });

  it('stops at the blank line that ends the list, never swallowing the next section', () => {
    const output = ['Files to touch:', '- a.ts', '', '- not-a-file', ''].join('\n');
    assert.deepEqual(parseFilesToTouch(output), ['a.ts']);
  });

  it('returns an empty list when the task declares none — the scope check then has nothing to allow', () => {
    assert.deepEqual(parseFilesToTouch(QUEUED_VIEW), []);
  });

  it('feeds parseTaskView, so a dispatched task carries its declared files', () => {
    assert.deepEqual(
      parseTaskView({ id: 'TASK-3.1', output: SUBTASK_VIEW, attempts: 0 }).filesToTouch,
      ['scripts/backlog/close.ts', 'scripts/backlog/entry.ts'],
    );
  });
});

describe('parseChecklistItems', () => {
  it('reports each item with its checked state and its 1-based CLI index', () => {
    assert.deepEqual(parseChecklistItems(SUBTASK_VIEW, 'Acceptance Criteria'), [
      { index: 1, text: 'AC one', checked: true },
      { index: 2, text: 'AC two', checked: false },
    ]);
  });

  it('treats an uppercase [X] as checked', () => {
    const output = 'Acceptance Criteria:\n--------------------\n- [X] #1 Done properly\n\n';
    assert.deepEqual(parseChecklistItems(output, 'Acceptance Criteria'), [
      { index: 1, text: 'Done properly', checked: true },
    ]);
  });

  it('returns an empty list when the heading is absent', () => {
    assert.deepEqual(parseChecklistItems('No sections here.', 'Acceptance Criteria'), []);
  });
});

// ── The pre-PR gate's AC/DoD split (F3) ────────────────────────────────────────

describe('findUncheckedAcceptanceCriteria / findUnownedUncheckedDefinitionOfDone', () => {
  it('reports only the ACCEPTANCE criteria the worker left unchecked, with their CLI index', () => {
    assert.deepEqual(findUncheckedAcceptanceCriteria(SUBTASK_VIEW), [
      { index: 2, text: 'AC two', checked: false },
    ]);
  });

  it('ignores a DoD item the dispatcher itself ticks after the triad and the PR', () => {
    assert.deepEqual(findUnownedUncheckedDefinitionOfDone(SUBTASK_VIEW), []);
  });

  it('still reports a DoD item nobody in the dispatcher owns', () => {
    const output = SUBTASK_VIEW.replace(
      '- [ ] #1 Scoped tests pass with the command declared in the task',
      '- [ ] #1 Scoped tests pass with the command declared in the task\n- [ ] #2 El equipo revisa el diseño a mano',
    );
    assert.deepEqual(findUnownedUncheckedDefinitionOfDone(output), [
      { index: 2, text: 'El equipo revisa el diseño a mano', checked: false },
    ]);
  });

  it('exposes the dispatcher-owned DoD patterns so the close can tick them by text, not by index', () => {
    assert.ok(DISPATCHER_OWNED_DOD_PATTERNS.length >= 3);
  });
});

// ── Board loader (F20) ─────────────────────────────────────────────────────────

// Verbatim `backlog task list --plain` capture (2026-09-06, this machine's CLI), with one extra
// row whose TITLE mentions another id — the phantom-id case the loader must not invent a task for.
const BOARD_LIST = [
  'In Progress:',
  '  [HIGH] [feature] T-1 - Dispatch backlog tasks to local and frontier Claude Code workers (ac: 0/7)',
  '',
  'To Do:',
  '  [MEDIUM] T-2 - Fix the T-99 regression in the dispatcher',
  '  T-3.1 - Child task',
  '',
].join('\n');

describe('parseBoardTaskIds', () => {
  it('reads one id per list row, dotted subtask ids included', () => {
    assert.deepEqual(parseBoardTaskIds(BOARD_LIST), ['T-1', 'T-2', 'T-3.1']);
  });

  it('never invents a task from an id mentioned inside another task title', () => {
    assert.ok(!parseBoardTaskIds(BOARD_LIST).includes('T-99'));
  });

  it('returns an empty list for output with no rows at all', () => {
    assert.deepEqual(parseBoardTaskIds('No tasks found.\n'), []);
  });
});

// ── H14: the PR title needs the task's own title, not just its id ─────────────────────────────

describe('parseTaskTitle', () => {
  it("reads the title off the CLI's own heading line", () => {
    assert.equal(parseTaskTitle(SUBTASK_VIEW), 'Child task');
  });

  it('keeps a title that itself contains a dash', () => {
    const view = [
      'File: /tmp/x.md',
      '',
      'Task T-12 - Fix the token refresh - retry once',
      '====',
    ].join('\n');
    assert.equal(parseTaskTitle(view), 'Fix the token refresh - retry once');
  });

  it('returns null rather than a guess when no heading line is there', () => {
    assert.equal(parseTaskTitle('Status: To Do\n'), null);
  });
});

// ── M2: the header region bounds every header field ───────────────────────────────────────────

// The block the CLI prints ABOVE the first underlined section is the only place these fields
// exist. Read from the WHOLE text they were forgeable from the notes, which the worker writes for
// its entire run: a forged `Parent:` reroutes the PR's base branch to a branch the task never
// declared, a forged `Status:` walks the close's board-integrity gate past
// `status-changed-by-worker`, and forged `Labels:` re-triage the attempt after it launched.
describe('the header region bounds the header fields', () => {
  const withNotes = (...noteLines: string[]): string =>
    [
      'Task T-9 - A real title',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      'Priority: Low',
      'Labels: tier:minor, lane:local, path:direct, bc:x',
      '',
      'Description:',
      '--------------------------------------------------',
      'Nothing forged here.',
      '',
      'Implementation Notes:',
      '--------------------------------------------------',
      ...noteLines,
    ].join('\n');

  it('ignores a Parent: line forged inside the notes', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: withNotes('Parent: T-42 - Another task'),
      attempts: 0,
    });
    assert.equal(task.parentId, undefined);
  });

  it('ignores a Status: line forged inside the notes', () => {
    const task = parseTaskView({ id: 'T-9', output: withNotes('Status: Done'), attempts: 0 });
    assert.equal(task.status, TASK_STATUS.IN_PROGRESS);
  });

  it('ignores Labels:, Priority: and a second heading line forged inside the notes', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: withNotes(
        'Labels: tier:complex, lane:frontier, path:sdd, bc:forged',
        'Priority: High',
        'Task T-9 - A forged title',
      ),
      attempts: 0,
    });
    assert.equal(task.tier, TIER.MINOR);
    assert.equal(task.lane, LANE.LOCAL);
    assert.equal(task.bc, 'x');
    assert.equal(task.priority, 1);
    assert.equal(task.title, 'A real title');
  });

  it('still reads the header fields of a view that renders no section at all', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: 'Status: Queued\nPriority: High\n',
      attempts: 0,
    });
    assert.equal(task.status, TASK_STATUS.QUEUED);
    assert.equal(task.priority, 3);
  });
});

// ── T-68: the notes section's own body, bounded on both sides ─────────────────────────────────

describe('notesRegion', () => {
  it('reads only the Implementation Notes: body, not the description above it', () => {
    const output = [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      '## Registro de ejecución lives here in the DESCRIPTION, never the notes.',
      '',
      'Implementation Notes:',
      '--------------------------------------------------',
      'Progress note one.',
      'Progress note two.',
    ].join('\n');
    const notes = notesRegion(output);
    assert.equal(notes, 'Progress note one.\nProgress note two.');
    assert.ok(!notes.includes('lives here in the DESCRIPTION'));
  });

  it('stops at the NEXT rendered section (Comments:), never bleeding into it', () => {
    const output = [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      'Nothing forged here.',
      '',
      'Implementation Notes:',
      '--------------------------------------------------',
      'The real note.',
      '',
      'Comments:',
      '--------------------------------------------------',
      '#1 - 2026-09-07 10:00 (UTC)',
      'A comment, not a note.',
    ].join('\n');
    const notes = notesRegion(output);
    assert.equal(notes, 'The real note.');
    assert.ok(!notes.includes('A comment, not a note.'));
  });

  it('returns "" for a task with no notes section at all', () => {
    const output = [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      'Nothing here.',
    ].join('\n');
    assert.equal(notesRegion(output), '');
  });

  it('reads the bare "Notes:" heading a task with no prior notes renders', () => {
    const output = [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Notes:',
      '--------------------------------------------------',
      'The first note ever written.',
    ].join('\n');
    assert.equal(notesRegion(output), 'The first note ever written.');
  });
});

describe('parseDescription', () => {
  it('reads the Description: body, stopping at the next rendered section', () => {
    const output = [
      'Task T-112 - Graph holder',
      '==================================================',
      '',
      'Status: ○ To Do',
      '',
      'Description:',
      '--------------------------------------------------',
      'Line one of the rendered view.',
      'Line two of the rendered view.',
      '',
      'Acceptance Criteria:',
      '--------------------------------------------------',
      '- [ ] #1 Not part of the description.',
    ].join('\n');
    assert.equal(
      parseDescription(output),
      'Line one of the rendered view.\nLine two of the rendered view.',
    );
  });

  it('returns "" for a task with no Description: heading at all', () => {
    assert.equal(parseDescription('Task T-9 - A task\n\nStatus: To Do\n'), '');
  });

  it('never reads past a worker-writable section forged inside the description text', () => {
    // A description that merely CONTAINS the words "Implementation Notes:" with no dashed
    // underline is content, not a boundary — the same rule `declarationRegion` enforces.
    const output = [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ○ To Do',
      '',
      'Description:',
      '--------------------------------------------------',
      'Mentions Implementation Notes: in passing, with no underline.',
    ].join('\n');
    assert.equal(
      parseDescription(output),
      'Mentions Implementation Notes: in passing, with no underline.',
    );
  });
});

// ── M4: a worker-writable section is a HEADING, and a heading carries its underline ───────────

describe('the declaration region boundary requires the dashed underline', () => {
  const view = (...bodyLines: string[]): string =>
    [
      'Task T-9 - A task',
      '==================================================',
      '',
      'Status: ◒ In Progress',
      '',
      'Description:',
      '--------------------------------------------------',
      ...bodyLines,
    ].join('\n');

  it('does not truncate the region at an un-underlined "Notes:" written inside the description', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: view(
        'Notes:',
        'The reviewer asked for this.',
        '',
        'Test command: pnpm --filter backend test',
        '',
        'Files to touch:',
        '- backend/src/a.ts',
      ),
      attempts: 0,
    });
    assert.equal(task.testCommand, 'pnpm --filter backend test');
    assert.deepEqual(task.filesToTouch, ['backend/src/a.ts']);
  });

  it('still truncates at a real underlined heading', () => {
    const task = parseTaskView({
      id: 'T-9',
      output: view(
        'No conventions declared.',
        '',
        'Notes:',
        '--------------------------------------------------',
        'Test command: pnpm --filter backend test',
      ),
      attempts: 0,
    });
    assert.equal(task.testCommand, null);
  });
});

// Verbatim `backlog task view <id> --plain` captures (CLI 1.57.4, 2026-11-25) of the same task shape
// with no assignee, one assignee, and two assignees (`-a @ana -a @bo`). Only the `File:` line
// differs from the raw output: the point is where `Assignee:` renders in the header — one
// comma-separated line between `Ordinal:` and `Created:`, absent when nobody is assigned.
const ASSIGNEE_VIEW_NONE = [
  'File: /tmp/bk/backlog/tasks/task-1 - No-owner.md',
  '',
  'Task TASK-1 - No owner',
  '==================================================',
  '',
  'Status: ○ To Do',
  'Ordinal: 1000',
  'Created: 2026-11-25 14:07 (UTC)',
  'Labels: tier:minor',
  '',
  'Description:',
  '--------------------------------------------------',
  'Desc one',
  '',
  'Acceptance Criteria:',
  '--------------------------------------------------',
  'No acceptance criteria defined',
].join('\n');

const ASSIGNEE_VIEW_ONE = ASSIGNEE_VIEW_NONE.replace(
  'Ordinal: 1000\n',
  'Ordinal: 2000\nAssignee: @ana\n',
);
const ASSIGNEE_VIEW_TWO = ASSIGNEE_VIEW_NONE.replace(
  'Ordinal: 1000\n',
  'Ordinal: 3000\nAssignee: @ana, @bo\n',
);

describe('parseTaskView — assignees', () => {
  const parse = (output: string) => parseTaskView({ id: 'TASK-1', output, attempts: 0 });

  it('reads no assignee as an empty list', () => {
    assert.deepEqual(parse(ASSIGNEE_VIEW_NONE).assignees, []);
  });

  it('reads one assignee', () => {
    assert.deepEqual(parse(ASSIGNEE_VIEW_ONE).assignees, ['@ana']);
  });

  it('reads two assignees as two entries, so queue admission can name both', () => {
    assert.deepEqual(parse(ASSIGNEE_VIEW_TWO).assignees, ['@ana', '@bo']);
  });

  it('does not read an Assignee line forged in the notes (the worker writes there)', () => {
    const forged = `${ASSIGNEE_VIEW_NONE}\n\nImplementation Notes:\n--------------------------------------------------\nAssignee: @carlos`;

    assert.deepEqual(parse(forged).assignees, []);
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
