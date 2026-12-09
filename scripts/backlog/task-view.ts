/**
 * task-view.ts — the single parser for `backlog task view <id> --plain` output.
 *
 * The `backlog` CLI exposes no structured read of the fields the dispatcher needs, so this module
 * owns the whole `--plain` text format in one place: the `Task` shape (`parseTaskView`), the two
 * `catalyst-backlog` description conventions (`Files to touch:` and `Test command:` — see that
 * skill's field-mapping Note; neither has a native CLI field), and the AC/DoD checklists with their
 * checked state. `prompt.ts` reuses the checklist reader rather than owning a second copy.
 *
 * Pure — text in, values out. `dispatch.ts` shells out for the text and counts the attempt
 * directories; everything the reconciler then decides is derived here, so the format is verified
 * against verbatim captures in `task-view.test.ts` instead of at dispatch time.
 */
import {
  BOARD_STATUSES,
  EXECUTION_PATH,
  GRAPH_HOLDER_LABEL,
  LANE,
  MODE,
  TASK_STATUS,
  TIER,
  type Task,
  type TaskStatus,
} from './types.js';

// ── Regions: the two halves of the view a parser is allowed to read ───────────

/**
 * A `--plain` SECTION heading: a label line closed by a dashed underline. The CLI underlines every
 * section it renders (`Description:`, `Dependency Graph:`, `Acceptance Criteria:`,
 * `Implementation Notes:`), and nothing in the header block above the first one is underlined.
 */
const SECTION_HEADING = /^[^\S\n]*\S[^\n]*:[^\S\n]*\n-+[^\S\n]*$/m;

/**
 * The header block: everything above the FIRST rendered section. `Status:`, `Priority:`,
 * `Created:`, `Labels:`, `Parent:` and the title heading exist only there, so that is the only
 * text allowed to answer for them.
 *
 * Reading them from the whole view made every one of them forgeable from the notes, which the
 * worker appends to for its entire run. `Parent:` is the live case — the header of a top-level task
 * has no such line, so a `Parent: T-42` written into the notes was the FIRST match and became the
 * task's parent, rerouting the PR's base branch to a branch the task never declared.
 */
function headerRegion(taskText: string): string {
  const boundary = SECTION_HEADING.exec(taskText);
  return boundary ? taskText.slice(0, boundary.index) : taskText;
}

/**
 * The part of the view that DECLARES the attempt's contract, with everything the worker can write
 * cut off the end: `--plan` renders `Implementation Plan:`, `--notes`/`--append-notes` render
 * `Implementation Notes:`, and a comment renders `Comments:` — always after the description, the
 * checklists and the dependency tree.
 *
 * Every section parser below finds its section by first match over the text it is given, and free
 * text the worker authored is text that can render the same heading: a `Dependency Graph:` block
 * appended to the notes deadlocks the task behind ids it never declared, and a forged
 * `Acceptance Criteria:` block — with every box already ticked — is read as the contract when the
 * task declares none. Bounding the region is what makes "first match" mean "the one the CLI
 * rendered".
 *
 * The boundary requires the heading's dashed UNDERLINE: without it, a description that merely
 * contains a `Notes:` line of its own truncated the region there, so the conventions and
 * checklists written below it stopped existing — an empty allowlist, and a task that fails guard 1
 * for declaring nothing it plainly declares.
 */
const WORKER_WRITABLE_SECTION =
  /^(?:Implementation Plan|Implementation Notes|Notes|Comments):[^\S\n]*\n-+[^\S\n]*$/m;

function declarationRegion(taskText: string): string {
  const boundary = WORKER_WRITABLE_SECTION.exec(taskText);
  return boundary ? taskText.slice(0, boundary.index) : taskText;
}

/**
 * The `Implementation Notes:`/`Notes:` heading specifically — `WORKER_WRITABLE_SECTION` above also
 * matches `Implementation Plan:` and `Comments:`, which are NOT the notes body and must never be
 * read as one.
 */
const NOTES_HEADING = /^(?:Implementation Notes|Notes):[^\S\n]*\n-+[^\S\n]*$/m;

/**
 * The notes section's OWN body — T-68's reader, for a caller that must tell "the heading is in the
 * notes" apart from "the heading is in the description, the AC, or a comment". Bounded by the NEXT
 * rendered section heading (`SECTION_HEADING`, typically `Comments:`), so a heading-shaped line
 * INSIDE the notes' own text (a worker's report can legitimately contain almost anything) is read as
 * CONTENT, never as the boundary — the same principle `declarationRegion`'s own JSDoc explains for
 * why a boundary needs the dashed underline, not just the label.
 *
 * `''` when the task carries no notes section at all — a task that has never received `--notes`/
 * `--append-notes` renders neither heading.
 */
export function notesRegion(taskText: string): string {
  const heading = NOTES_HEADING.exec(taskText);
  if (!heading) {
    return '';
  }
  const afterHeading = taskText.slice(heading.index + heading[0].length);
  const nextSection = SECTION_HEADING.exec(afterHeading);
  const body = nextSection ? afterHeading.slice(0, nextSection.index) : afterHeading;
  return body.trim();
}

const DESCRIPTION_HEADING = /^Description:[^\S\n]*\n-+[^\S\n]*$/m;

/**
 * The `Description:` section's own body — `graph.ts`'s `--write` uses this to compare the
 * graph-holder task's CURRENT description against the freshly rendered one, so it writes only on a
 * difference. Bounded by the next rendered section, exactly like `notesRegion` above, for the same
 * reason: a heading-shaped line inside the description's own prose (a task can legitimately discuss
 * anything) is content, never a boundary, unless it carries the dashed underline.
 *
 * `''` when the task carries no `Description:` heading at all — the empty-description case.
 */
export function parseDescription(fullText: string): string {
  const taskText = declarationRegion(fullText);
  const heading = DESCRIPTION_HEADING.exec(taskText);
  if (!heading) {
    return '';
  }
  const afterHeading = taskText.slice(heading.index + heading[0].length);
  const nextSection = SECTION_HEADING.exec(afterHeading);
  const body = nextSection ? afterHeading.slice(0, nextSection.index) : afterHeading;
  return body.trim();
}

// ── Header value lines ──────────────────────────────────────────────────────────

/**
 * A `Label: <value>` line, with the value bounded to its OWN LINE — never `\s*`, which also
 * matches a newline: an EMPTY value (`Label:` with nothing after it) let `\s*` cross into the
 * following header line and capture THAT as the value instead of reading as "no value declared"
 * (T-34, first found on `Test command:`, then measured to hit every sibling below the same way —
 * an empty `Labels:` swallowing the next header line is a real untriaged-subtask shape, since
 * Backlog.md renders `Labels:` directly above `Parent:` with no blank line between them).
 *
 * `label` is itself regex-composable text, not always a literal word — `TEST_COMMAND_LINE` passes
 * an alternation (`(?:Scoped )?test command`) the same way `PARENT_LINE` passes `TASK_ID.source`
 * elsewhere in this file. Extra `flags` past the default `'m'` are for case-insensitive labels
 * inside the description body (`FILES_TO_TOUCH_LINE`, `TEST_COMMAND_LINE`), never for the header
 * fields, which the CLI always renders with a fixed case.
 */
function headerValueLine(label: string, flags = 'm'): RegExp {
  return new RegExp(String.raw`^${label}:[^\S\n]*(.*)$`, flags);
}

// ── Line-level readers (header region) ────────────────────────────────────────

const STATUS_LINE = headerValueLine('Status');

/**
 * Backlog.md renders the status with a leading state glyph (`○ To Do`, `◒ In Progress`,
 * `● Blocked`) that is absent in some builds and configs. Stripped from the CAPTURED value
 * (rather than folded into `STATUS_LINE` itself) so the line-isolation shape stays identical
 * across every header reader — a glyph can never be confused with the first word of the status
 * itself, since the strip requires at least one NON-letter, non-space character before it.
 */
const STATUS_GLYPH_PREFIX = /^[^\sA-Za-z]+\s+/;

/**
 * The status line, validated against the real board columns — never cast blindly: an unreadable
 * status reported as `To Do` is a cancellation trigger, so a parse failure would kill a healthy
 * worker. Exported because the close's board-integrity gate reads it too, from the same text.
 */
export function parseTaskStatus(taskText: string): TaskStatus {
  const raw = STATUS_LINE.exec(headerRegion(taskText))?.[1];
  const status = raw?.trim().replace(STATUS_GLYPH_PREFIX, '');
  return BOARD_STATUSES.find((candidate) => candidate === status) ?? TASK_STATUS.UNKNOWN;
}

const PRIORITY_LINE = headerValueLine('Priority');
const LABELS_LINE = headerValueLine('Labels');
const ASSIGNEE_LINE = headerValueLine('Assignee');

/**
 * The single assignee of a task (`@<id>`), or `null` when it has none or more than one. One task has
 * one developer, so a task with two assignees belongs to nobody until a person fixes it.
 */
export function ownerOf(task: { assignees: readonly string[] }): string | null {
  return task.assignees.length === 1 ? task.assignees[0] : null;
}
const CREATED_LINE = headerValueLine('Created');
/**
 * `Updated:` mirrors `Created:` exactly — same rendering, same shape — because it is the SAME
 * timestamp mechanism the CLI already renders for creation, just re-stamped on every edit. Kept as
 * its own regex (rather than reusing `CREATED_LINE` with a different label) so a future change to
 * one heading's rendering does not silently reach the other.
 */
const UPDATED_LINE = headerValueLine('Updated');

/** The `(UTC)` marker `Created:`/`Updated:` append, on the SAME line as the timestamp. */
const UTC_MARKER = /\s*\(UTC\)$/;

/**
 * `Created: 2026-09-06 15:40 (UTC)` is UTC, but `Date.parse` reads the space-separated form as
 * LOCAL time — a silent hours-wide skew in the age tiebreaker. Rewritten to an ISO instant so the
 * `(UTC)` marker the CLI prints is actually honored. Shared by `Created:` and `Updated:` — both
 * render the same way, so both parse the same way. Takes the WHOLE captured line value and strips
 * the marker itself (rather than a second capture group in the line regex, the pre-T-34 shape) so
 * `headerValueLine` stays one single-purpose builder for every header reader.
 */
function parseCreatedAt(rawValue: string): number {
  const hadUtcMarker = UTC_MARKER.test(rawValue);
  const isoish = rawValue.replace(UTC_MARKER, '').trim().replace(' ', 'T');
  const withSeconds = /T\d{2}:\d{2}$/.test(isoish) ? `${isoish}:00` : isoish;
  return Date.parse(hadUtcMarker ? `${withSeconds}Z` : withSeconds) || 0;
}

/** Task ids can carry a dotted subtask suffix (`T-3.1`), which must survive the match whole. */
const TASK_ID = /[A-Za-z]+-\d+(?:\.\d+)*/;
const PARENT_LINE = new RegExp(String.raw`^Parent:\s*(${TASK_ID.source})`, 'm');

/**
 * The subtask's parent id, or `null` for a top-level task. Exported because the close's
 * board-integrity gate compares it against the launch snapshot: the parent decides the PR's base
 * branch (`resolveBaseBranch`) and the ref the diff is measured against, so a parent that moved
 * after launch would open the PR against a branch nobody planned.
 */
export function parseParentId(taskText: string): string | null {
  return PARENT_LINE.exec(headerRegion(taskText))?.[1] ?? null;
}

const PRIORITY_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };

/**
 * The CLI's heading line — `Task T-12 - Refresh an expired session token`. Greedy after the first
 * ` - ` so a title containing its own dash survives whole; `null` when the heading is absent, which
 * the caller turns into a bare-id PR title rather than into a guess.
 */
const TITLE_LINE = new RegExp(String.raw`^Task ${TASK_ID.source} - (.+?)\s*$`, 'm');

export function parseTaskTitle(taskText: string): string | null {
  return TITLE_LINE.exec(headerRegion(taskText))?.[1] ?? null;
}

// ── Dependencies ───────────────────────────────────────────────────────────────

/**
 * Dependencies are NOT a `Dependencies: <ids>` line — `--plain` renders them as a tree under a
 * "Dependency Graph:" heading, one `├─`/`└─ <id> - <title> [<status>]` branch per dependency.
 * Only the id at the head of a branch counts: a depended-on task's TITLE routinely mentions other
 * task ids ("Fix T-7 regression"), and treating those as dependencies would deadlock the task
 * behind an id it never declared.
 *
 * A direct dependency is an UNINDENTED branch, flush with the left margin under the "Depends on
 * (N direct, M total):" heading. Anything indented under it is TRANSITIVE — a dependency of that
 * dependency, rendered for context, never a dependency of this task. The CLI marks whether a
 * sibling follows at a level by how it indents that branch's OWN descendants, not by the branch's
 * prefix: a branch with a sibling still below keeps a vertical line open for it (`│  └─ …`), while
 * the LAST branch at a level has no sibling to keep it open for, so its descendants are indented
 * with plain spaces (`   └─ …`) — indistinguishable, without counting columns, from a fresh
 * top-level branch. Indentation is therefore the only reliable signal: zero means direct, any
 * amount means transitive.
 *
 * The graph carries up to TWO subsections — "Depends on (…):" (what this task waits on) and
 * "Dependents (…):" (what waits on THIS task) — in that order, separated by a blank line, either
 * one optional on its own. Only the first one counts as a dependency: a task with no "Depends on"
 * heading depends on nothing, however long its "Dependents" chain is. Reading every branch under
 * the whole "Dependency Graph:" heading regardless of subsection (T-6.1, 2026-09-07) made a
 * dependents-only task wait forever on ids it never declared — the tree it renders is who is
 * blocked ON it, not what blocks it.
 */
const DEPENDENCY_SECTION = /^Dependency Graph:\s*\n-+\s*\n/m;
const DEPENDS_ON_HEADING = /^Depends on \(\d+ direct, \d+ total\):/;
/** Anchored at column 0 on purpose: an indented `├─`/`└─` is a transitive branch, never a direct one. */
const DEPENDENCY_BRANCH = new RegExp(String.raw`^[├└][^\S\n]*─[^\S\n]*(${TASK_ID.source})\b`, 'gm');

function parseDependencies(fullText: string): string[] {
  const taskText = declarationRegion(fullText);
  const sectionMatch = DEPENDENCY_SECTION.exec(taskText);
  if (!sectionMatch) {
    return [];
  }
  // The first blank-line-delimited block after the heading is EITHER "Depends on" or "Dependents"
  // — whichever the CLI rendered first. Nested (transitive) branches inside that same subsection
  // carry no blank line between them, so they stay in this one block; a second subsection always
  // starts its own block, past the blank line.
  const block =
    taskText.slice(sectionMatch.index + sectionMatch[0].length).split(/\n\s*\n/)[0] ?? '';
  if (!DEPENDS_ON_HEADING.test(block)) {
    return [];
  }
  return [...block.matchAll(DEPENDENCY_BRANCH)].map((match) => match[1]);
}

// ── "Files to touch" convention ────────────────────────────────────────────────

const FILES_TO_TOUCH_LINE = headerValueLine('files to touch', 'im');
const LIST_ITEM = /^[^\S\n]*[-*][^\S\n]+(.+?)[^\S\n]*$/;

/**
 * Reads the `catalyst-backlog` skill's "Files to touch:" description convention — the declared
 * allowlist guard 4 (security paths) and the close's local-lane scope check both run against.
 * Tolerant by design, because a person writes it by hand: the ids may follow the colon inline as a
 * comma list, or hang below it as a `-`/`*` bulleted list. A blank line ends the list, so the next
 * description section is never swallowed into the allowlist.
 */
export function parseFilesToTouch(fullText: string): string[] {
  const taskText = declarationRegion(fullText);
  const match = FILES_TO_TOUCH_LINE.exec(taskText);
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
  for (const line of taskText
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

// ── "Test command" convention ─────────────────────────────────────────────────

/**
 * Reuses `headerValueLine` (this is the shape T-34 first fixed it for — see that builder's own
 * JSDoc). The label itself is an alternation, not a literal word: a `Scoped ` prefix is optional.
 */
const TEST_COMMAND_LINE = headerValueLine('(?:Scoped )?test command', 'im');

/**
 * Reads the `catalyst-backlog` skill's "Test command: <cmd>" description line — the command the
 * close's mechanical triad runs — or `null` when the description declares none, INCLUDING a line
 * present but left blank: an empty declaration is "no command declared", never a license to read
 * whatever text happens to follow it.
 */
export function parseTestCommand(fullText: string): string | null {
  const value = TEST_COMMAND_LINE.exec(declarationRegion(fullText))?.[1].trim();
  return value ? value : null;
}

// ── Checklists (Acceptance Criteria / Definition of Done) ─────────────────────

export interface ChecklistItem {
  /** The `#N` the CLI prints — the same 1-based index `--check-ac`/`--check-dod` take. */
  index: number;
  text: string;
  checked: boolean;
}

const CHECKLIST_ITEM = /^- \[([ xX])\] #(\d+) (.+)$/;

/**
 * Reads one `--ac`/`--dod` checklist: a heading, a dashed underline, then `- [ ] #N <text>` lines,
 * ended by a blank line. The checked state is what the close's AC/DoD gate reads — the worker ticks
 * each item with `backlog task edit --check-ac` as it produces evidence.
 */
export function parseChecklistItems(fullText: string, heading: string): ChecklistItem[] {
  const taskText = declarationRegion(fullText);
  const headingPattern = new RegExp(`^${heading}:\\s*\\n-+\\s*\\n`, 'm');
  const match = headingPattern.exec(taskText);
  if (!match) {
    return [];
  }

  const items: ChecklistItem[] = [];
  for (const line of taskText.slice(match.index + match[0].length).split('\n')) {
    const itemMatch = CHECKLIST_ITEM.exec(line);
    if (!itemMatch) {
      break; // a blank line or any other content ends the section.
    }
    items.push({ index: Number(itemMatch[2]), text: itemMatch[3], checked: itemMatch[1] !== ' ' });
  }
  return items;
}

export const ACCEPTANCE_CRITERIA_HEADING = 'Acceptance Criteria';
export const DEFINITION_OF_DONE_HEADING = 'Definition of Done';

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
export function findUncheckedAcceptanceCriteria(taskText: string): ChecklistItem[] {
  return parseChecklistItems(taskText, ACCEPTANCE_CRITERIA_HEADING).filter((item) => !item.checked);
}

/** Unchecked DoD items no close step proves — a human duty the gate must still refuse to skip. */
export function findUnownedUncheckedDefinitionOfDone(taskText: string): ChecklistItem[] {
  return parseChecklistItems(taskText, DEFINITION_OF_DONE_HEADING).filter(
    (item) => !item.checked && !isDispatcherOwnedDodItem(item.text),
  );
}

/** The dispatcher-owned DoD items still unchecked — what the close ticks once it proved them. */
export function findOwnedDefinitionOfDone(taskText: string, pattern: RegExp): ChecklistItem[] {
  return parseChecklistItems(taskText, DEFINITION_OF_DONE_HEADING).filter(
    (item) => !item.checked && pattern.test(item.text),
  );
}

// ── Board loader (`backlog task list --plain`) ────────────────────────────────

/**
 * One row of `backlog task list --plain`: optional indent, any number of bracketed tags
 * (`[HIGH] [feature] `), then the id, then ` - <title>`. Anchored to the row start on purpose — a
 * task TITLE routinely names another id ("Fix the T-99 regression"), and a free `\bT-\d+\b`
 * sweep over the whole listing turns every such mention into a phantom board entry.
 */
const BOARD_ROW = new RegExp(
  String.raw`^[^\S\n]*(?:\[[^\]]*\][^\S\n]*)*(${TASK_ID.source})[^\S\n]+-[^\S\n]`,
  'gm',
);

/** Every task id the board actually lists, in listing order, without duplicates. */
export function parseBoardTaskIds(listOutput: string): string[] {
  return Array.from(
    new Set([...listOutput.matchAll(BOARD_ROW)].map((match) => match[1].toUpperCase())),
  );
}

// ── parseTaskView ──────────────────────────────────────────────────────────────

export interface ParseTaskViewInput {
  id: string;
  /** Verbatim `backlog task view <id> --plain` stdout. */
  output: string;
  /** Counted by the caller from `.backlog/.dispatch/<id>/intento-N/` — not present in the view. */
  attempts: number;
}

/** Parses one `backlog task view --plain` capture into the `Task` shape the reconciler decides on. */
export function parseTaskView(input: ParseTaskViewInput): Task {
  const { output } = input;
  const header = headerRegion(output);
  const labels = (LABELS_LINE.exec(header)?.[1] ?? '')
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean);
  const labelValue = (prefix: string): string | undefined =>
    labels.find((label) => label.startsWith(prefix))?.slice(prefix.length);

  /**
   * Resolves a triage label against its own const map instead of casting it. A cast made
   * `lane:Frontier` (or any typo) a `Lane` the type system believed and nothing downstream matched:
   * guard 1 saw a fully triaged task, and `resolveLane` then hit the branch entry.ts documents as
   * unreachable. Reported as `undefined`, it reads as "sin triage" and guard 1 blocks it with a
   * comment naming the label — which is what a person needs to fix the typo.
   */
  const triageValue = <T extends string>(
    prefix: string,
    allowed: Readonly<Record<string, T>>,
  ): T | undefined => {
    const value = labelValue(prefix);
    return Object.values(allowed).find((candidate) => candidate === value);
  };

  const createdMatch = CREATED_LINE.exec(header);
  const updatedMatch = UPDATED_LINE.exec(header);
  const createdAt = createdMatch ? parseCreatedAt(createdMatch[1]) : 0;

  return {
    id: input.id,
    status: parseTaskStatus(output),
    title: parseTaskTitle(output) ?? undefined,
    tier: triageValue('tier:', TIER),
    lane: triageValue('lane:', LANE),
    path: triageValue('path:', EXECUTION_PATH),
    mode: triageValue('mode:', MODE),
    // `bc:` stays free text on purpose: it names a bounded context, which is an open set.
    bc: labelValue('bc:'),
    assignees: (ASSIGNEE_LINE.exec(header)?.[1] ?? '')
      .split(',')
      .map((assignee) => assignee.trim())
      .filter(Boolean),
    // The graph-holder marker (`backlog-dependency-graph` capability) is a bare label, not a
    // `prefix:value` pair — presence on the Labels line is the whole signal.
    isGraphHolder: labels.includes(GRAPH_HOLDER_LABEL),
    filesToTouch: parseFilesToTouch(output),
    testCommand: parseTestCommand(output),
    acceptanceCriteria: parseChecklistItems(output, ACCEPTANCE_CRITERIA_HEADING).map(
      (item) => item.text,
    ),
    definitionOfDone: parseChecklistItems(output, DEFINITION_OF_DONE_HEADING).map(
      (item) => item.text,
    ),
    dependsOn: parseDependencies(output),
    attempts: input.attempts,
    parentId: parseParentId(output) ?? undefined,
    priority: PRIORITY_RANK[PRIORITY_LINE.exec(header)?.[1].toLowerCase() ?? ''] ?? 0,
    createdAt,
    // T-8 defect 4: a task never edited since creation carries NO `Updated:` line at all —
    // measured against the real CLI, `backlog task view T-9 --plain` renders none when only
    // `created_date` is set. Falling back to `0` there reads as INFINITELY old to the maintenance
    // sweep's `now - updatedAt` age check (`maintenance.ts`'s step 3c orphan detection), blocking a
    // fresh, correctly-triaged task on its very first pass. `createdAt` is the honest fallback: a
    // task with no more recent edit has no timestamp more recent than its own creation to report —
    // never a timestamp older than time itself.
    updatedAt: updatedMatch ? parseCreatedAt(updatedMatch[1]) : createdAt,
  };
}
