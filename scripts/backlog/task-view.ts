/**
 * task-view.ts — the single reader of the `backlog` CLI's `--json` output.
 *
 * It owns the two shapes the dispatcher reads (`task view <id> --json` and `task list --json`), the
 * `Task` the reconciler decides on (`toTask`), and the two `catalyst-backlog` description
 * conventions (`Files to touch:` and `Test command:` — see that skill's field-mapping Note; neither
 * has a native CLI field).
 *
 * JSON and not `--plain`, because the text is for people and changes with no notice: Backlog.md 2.x
 * laid it out differently and every task read as `Unknown`, with no error. The JSON carries a schema
 * number, so the next incompatible CLI fails the read instead.
 *
 * Pure — text in, values out. `dispatch.ts` shells out for the text and counts the attempt
 * directories.
 */
import {
  BOARD_STATUSES,
  EXECUTION_PATH,
  MODE,
  TASK_STATUS,
  TIER,
  type Task,
  type TaskStatus,
} from './types.js';

// ── The CLI's JSON ─────────────────────────────────────────────────────────────

/** Backlog.md 2.1. A new number means a changed shape: read its release notes, then update this. */
const SCHEMA_VERSION = 3;

export interface ChecklistItem {
  /** The 1-based index `--check-ac`/`--check-dod` take. */
  index: number;
  text: string;
  checked: boolean;
}

/** The fields the dispatcher reads from `backlog task view <id> --json`. The CLI reports more. */
export interface BoardTask {
  id: string;
  title: string;
  status: string;
  priority: string | null;
  assignees: string[];
  labels: string[];
  parentTaskId: string | null;
  /**
   * Every known dependency path, upstream and downstream. Its ids are the ones the CLI resolved; the
   * `dependencies` field keeps the text of the file, where `t-3` is a valid way to write T-3.
   */
  dependencyGraph: {
    /** `completed` is true for a `Done` task, also one already moved to `.backlog/completed/`. */
    nodes: { id: string; completed: boolean }[];
    edges: { from: string; to: string }[];
  };
  /** ISO instants. `updatedAt` is `null` for a task never edited since creation. */
  createdAt: string | null;
  updatedAt: string | null;
  description: string | null;
  implementationNotes: string | null;
  acceptanceCriteria: ChecklistItem[];
  definitionOfDone: ChecklistItem[];
  comments: { index: number; body: string }[];
  questions: { index: number; body: string; answers: { body: string }[] }[];
}

function parseCliJson(json: string, kind: 'task-view' | 'task-list'): unknown {
  const output = JSON.parse(json) as { schemaVersion?: unknown; kind?: unknown };
  if (output.schemaVersion !== SCHEMA_VERSION || output.kind !== kind) {
    throw new Error(
      `backlog: expected "${kind}" with schemaVersion ${SCHEMA_VERSION}, got "${String(output.kind)}" ` +
        `with schemaVersion ${String(output.schemaVersion)}. Check the version of the backlog CLI.`,
    );
  }
  return output;
}

/** A dotted suffix is a subtask (`T-3.1`). */
const TASK_ID = /^[A-Za-z]+-\d+(?:\.\d+)*$/;

/**
 * Reads the stdout of `backlog task view <id> --json`. Throws on any other schema, and on an id that
 * is not a task id: the CLI reports the text of the file, and the dispatcher builds paths, branch
 * names and the worker's permission rule with it.
 */
export function parseBoardTask(json: string): BoardTask {
  const { task } = parseCliJson(json, 'task-view') as { task: BoardTask };
  for (const id of [task.id, task.parentTaskId]) {
    if (id !== null && !TASK_ID.test(id)) {
      throw new Error(`backlog: ${JSON.stringify(id)} is not a task id`);
    }
  }
  return task;
}

/**
 * Every task id in the stdout of `backlog task list --json`, in listing order. Unlike `--plain`,
 * which stops at 50 tasks, the JSON lists the whole board.
 */
export function parseBoardTaskIds(json: string): string[] {
  return (parseCliJson(json, 'task-list') as { tasks: { id: string }[] }).tasks.map(({ id }) => id);
}

// ── Single-field readers ───────────────────────────────────────────────────────

/**
 * The status, validated against the real board columns — never cast blindly: an unreadable status
 * reported as `To Do` is a cancellation trigger, so a failed read (`null`) would kill a healthy
 * worker. Exported because the close's board-integrity gate reads it too.
 */
export function boardStatus(view: BoardTask | null): TaskStatus {
  return BOARD_STATUSES.find((candidate) => candidate === view?.status) ?? TASK_STATUS.UNKNOWN;
}

/** How the comment of the open-questions guard starts (`guards.ts`). */
export const OPEN_QUESTIONS_NOTICE = 'Bloqueado: la tarea tiene preguntas sin responder.';

/**
 * The most recent comment's body — the retry path's source for "the prior `Blocked` comment".
 * `null` when the task has none. The notice of the open-questions guard does not count: no attempt
 * ran, so it says nothing about the failure, and by the retry its questions have their answers.
 */
export function lastComment(view: BoardTask | null): string | null {
  const comment = view?.comments.findLast(({ body }) => !body.startsWith(OPEN_QUESTIONS_NOTICE));
  return comment?.body.trim() || null;
}

/** The questions still waiting for a person. The CLI reports such a task as ready, so ask here. */
export function unansweredQuestions<T extends { answers: readonly unknown[] }>(
  questions: readonly T[],
): T[] {
  return questions.filter(({ answers }) => answers.length === 0);
}

/**
 * The single assignee of a task (`@<id>`), or `null` when it has none or more than one. One task has
 * one developer, so a task with two assignees belongs to nobody until a person fixes it.
 */
export function ownerOf(task: { assignees: readonly string[] }): string | null {
  return task.assignees.length === 1 ? task.assignees[0] : null;
}
// ── The description conventions ────────────────────────────────────────────────

/**
 * A `Label: <value>` line, with the value bounded to its OWN LINE — never `\s*`, which also matches
 * a newline: an EMPTY value let it cross into the following line and capture THAT as the value
 * instead of reading as "no value declared" (T-34). `label` is regex-composable text, not always a
 * literal word.
 */
function conventionLine(label: string): RegExp {
  return new RegExp(String.raw`^${label}:[^\S\n]*(.*)$`, 'im');
}

const FILES_TO_TOUCH_LINE = conventionLine('files to touch');
const LIST_ITEM = /^[^\S\n]*[-*][^\S\n]+(.+?)[^\S\n]*$/;

/**
 * Reads the `catalyst-backlog` skill's "Files to touch:" description convention — the declared
 * files the path guards (1c, 1d, 1e) run against.
 * Tolerant by design, because a person writes it by hand: the ids may follow the colon inline as a
 * comma list, or hang below it as a `-`/`*` bulleted list. A blank line ends the list, so the next
 * description section is never swallowed into the allowlist.
 */
export function parseFilesToTouch(description: string): string[] {
  const match = FILES_TO_TOUCH_LINE.exec(description);
  if (!match) {
    return [];
  }

  const inline = match[1]
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (inline.length > 0) {
    return inline;
  }

  const files: string[] = [];
  for (const line of description
    .slice(match.index + match[0].length)
    .split('\n')
    .slice(1)) {
    const itemMatch = LIST_ITEM.exec(line);
    if (!itemMatch) {
      break;
    }
    files.push(itemMatch[1].trim());
  }
  return files;
}

/** The `Scoped ` prefix is optional. */
const TEST_COMMAND_LINE = conventionLine('(?:Scoped )?test command');

/**
 * Reads the `catalyst-backlog` skill's "Test command: <cmd>" description line — the command the
 * close's mechanical triad runs — or `null` when the description declares none, INCLUDING a line
 * present but left blank: an empty declaration is "no command declared", never a license to read
 * whatever text happens to follow it.
 */
export function parseTestCommand(description: string): string | null {
  return TEST_COMMAND_LINE.exec(description)?.[1].trim() || null;
}

// ── Checklists (Acceptance Criteria / Definition of Done) ─────────────────────

/**
 * The Definition-of-Done items the DISPATCHER proves and ticks itself, matched by text because the
 * `#N` index shifts as soon as a task adds one item of its own. These are `.backlog/config.yml`'s
 * four `definition_of_done` defaults, and each one is exactly what a close step already verified:
 * the mechanical triad proves the first two, the pre-PR gate proves the third (it fails unless every
 * acceptance criterion is checked), and `open-pr` proves the fourth. Asking the worker to tick them
 * too would make a green attempt fail its own gate on bookkeeping.
 */
export const DISPATCHER_OWNED_DOD_PATTERNS: readonly RegExp[] = [
  /scoped tests pass/i,
  /prettier and barrels lint/i,
  /every acceptance criterion is checked/i,
  /pr opened to main/i,
];

function isDispatcherOwnedDodItem(text: string): boolean {
  return DISPATCHER_OWNED_DOD_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * The acceptance criteria the worker left unchecked — the ONLY list the pre-PR gate blocks on.
 * Definition-of-Done items are handled separately (`findUnownedUncheckedDefinitionOfDone`): the
 * dispatcher ticks the ones it proves, so blocking on them here would fail every green attempt.
 */
export function findUncheckedAcceptanceCriteria(view: BoardTask): ChecklistItem[] {
  return view.acceptanceCriteria.filter((item) => !item.checked);
}

/** Unchecked DoD items no close step proves — a human duty the gate must still refuse to skip. */
export function findUnownedUncheckedDefinitionOfDone(view: BoardTask): ChecklistItem[] {
  return view.definitionOfDone.filter(
    (item) => !item.checked && !isDispatcherOwnedDodItem(item.text),
  );
}

/** The dispatcher-owned DoD items still unchecked — what the close ticks once it proved them. */
export function findOwnedDefinitionOfDone(view: BoardTask, pattern: RegExp): ChecklistItem[] {
  return view.definitionOfDone.filter((item) => !item.checked && pattern.test(item.text));
}

// ── toTask ─────────────────────────────────────────────────────────────────────

const PRIORITY_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };

/** Epoch ms, or 0 for a date that is missing or unreadable. */
const epoch = (instant: string | null): number => Date.parse(instant ?? '') || 0;

/** The direct dependencies still to wait for. An id the CLI cannot resolve counts as one. */
function unfinishedDependencies({ id, dependencyGraph }: BoardTask): string[] {
  const finished = new Set(
    dependencyGraph.nodes.filter((node) => node.completed).map((node) => node.id),
  );
  return dependencyGraph.edges
    .filter(({ from, to }) => from === id && !finished.has(to))
    .map(({ to }) => to);
}

export interface ToTaskInput {
  view: BoardTask;
  /** Counted by the caller from `.backlog/.dispatch/<id>/intento-N/` — not present in the view. */
  attempts: number;
}

/** Turns one board task into the `Task` shape the reconciler decides on. */
export function toTask({ view, attempts }: ToTaskInput): Task {
  const { labels } = view;
  const description = view.description ?? '';
  const labelValue = (prefix: string): string | undefined =>
    labels.find((label) => label.startsWith(prefix))?.slice(prefix.length);

  /**
   * Resolves a triage label against its own const map instead of casting it. A cast made
   * `path:Direct` (or any typo) an `ExecutionPath` the type system believed and nothing downstream
   * matched: guard 1 saw a fully triaged task. Reported as `undefined`, it reads as "sin triage" and guard 1 blocks it with a
   * comment naming the label — which is what a person needs to fix the typo.
   */
  const triageValue = <T extends string>(
    prefix: string,
    allowed: Readonly<Record<string, T>>,
  ): T | undefined => {
    const value = labelValue(prefix);
    return Object.values(allowed).find((candidate) => candidate === value);
  };

  const createdAt = epoch(view.createdAt);

  return {
    id: view.id,
    status: boardStatus(view),
    title: view.title,
    tier: triageValue('tier:', TIER),
    path: triageValue('path:', EXECUTION_PATH),
    mode: triageValue('mode:', MODE),
    // `bc:` stays free text on purpose: it names a bounded context, which is an open set.
    bc: labelValue('bc:'),
    // The CLI reports the text of the file, where the `@` is optional.
    assignees: view.assignees.map((id) => (id.startsWith('@') ? id : `@${id}`)),
    filesToTouch: parseFilesToTouch(description),
    testCommand: parseTestCommand(description),
    acceptanceCriteria: view.acceptanceCriteria.map((item) => item.text),
    definitionOfDone: view.definitionOfDone.map((item) => item.text),
    dependsOn: unfinishedDependencies(view),
    questions: view.questions.map(({ index, body, answers }) => ({
      index,
      body,
      answers: answers.map((answer) => answer.body),
    })),
    attempts,
    parentId: view.parentTaskId ?? undefined,
    priority: PRIORITY_RANK[view.priority ?? ''] ?? 0,
    createdAt,
    // T-8 defect 4: `0` would read as INFINITELY old to the maintenance sweep's `now - updatedAt`
    // age check (`maintenance.ts`'s step 3c orphan detection), blocking a fresh, correctly-triaged
    // task on its very first pass.
    updatedAt: view.updatedAt === null ? createdAt : epoch(view.updatedAt),
  };
}
