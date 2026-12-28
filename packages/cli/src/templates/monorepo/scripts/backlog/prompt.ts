/**
 * prompt.ts — the worker's user prompt and system-prompt addendum: the `trabajemos <id>` entry, the
 * retry block, the parent's close brief and the rendering of the addendum template.
 *
 * Implements `specs/headless-harness-execution/spec.md` — "Headless worker entry". Every function
 * here is pure: `dispatch.ts` calls them from its `buildPrompt` and `writeWorkerAddendum` callbacks.
 */
import { TASK_STATUS, TIER, type Board, type Task, type TaskQuestion } from './types.js';
import { workerEditCommand } from './worker-edit.js';

// ── Retry ──────────────────────────────────────────────────────────────────────

/** Present only on a retry: the prior `Blocked` comment, so the worker does not repeat the same
 * mistake in fresh context (design.md decision (k)). */
export interface RetryContext {
  blockedComment: string;
}

/**
 * The prior attempt's `Blocked` comment, as a prompt block. The prompt is just `trabajemos <id>`:
 * without this a retry started in fresh context with no idea why the previous attempt was blocked,
 * and reliably repeated it.
 */
export function renderRetryBlock(retry: RetryContext): string {
  return [
    '## Retry — this attempt continues a prior failed one',
    '',
    '### Prior Blocked comment',
    retry.blockedComment,
  ].join('\n');
}

/**
 * The questions of the task that a person already answered, whole. On every attempt and not only on a
 * retry: a question can be answered before the first launch.
 */
function renderAnswersBlock(questions: readonly TaskQuestion[]): string | null {
  const answered = questions.filter(({ answers }) => answers.length > 0);
  if (answered.length === 0) {
    return null;
  }
  return [
    '## Answered questions — a person decided these; follow them and do not ask them again',
    ...answered.flatMap(({ index, body, answers }) => [
      '',
      `### Q${index}`,
      body,
      ...answers.flatMap((answer) => ['', '**Answer:**', answer]),
    ]),
  ].join('\n');
}

/** What a prompt takes from the task: its id and the questions that a person may have answered. */
type PromptTask = Pick<Task, 'id' | 'questions'>;

/** The entry, then each block that applies to this attempt, separated by a rule. */
function composePrompt(
  entry: string,
  questions: readonly TaskQuestion[],
  retry: RetryContext | undefined,
): string {
  const blocks = [entry, renderAnswersBlock(questions), retry ? renderRetryBlock(retry) : null];
  return blocks.filter((text) => text !== null).join('\n\n---\n\n');
}

/**
 * The worker's whole user prompt: the same deterministic `trabajemos <id>` entry an interactive
 * session uses (spec: "Headless worker entry"), plus the answered questions, and the retry block when
 * this is not the first attempt. The orchestrator reads the task itself through the harness, but
 * nothing in the board tells it that a PREVIOUS attempt failed or why, and a retry that starts in
 * fresh context without that reliably reproduces the failure it is retrying.
 */
export function buildWorkerPrompt(task: PromptTask, retry?: RetryContext): string {
  return composePrompt(`trabajemos ${task.id}`, task.questions, retry);
}

// ── T-8, last point: the parent's one automated close attempt ─────────────────
//
// `parent.ts`'s `deriveParentStatus` (rules 4/5) enqueues a Complex parent for exactly ONE close
// attempt once every child reads `Done` — see that module's doc comment for the "exactly once"
// mechanism. What runs once it is dispatched still needs deciding: the parent's own DESCRIPTION is
// whatever brief it was created with (the decomposition — "split this into subtasks"), not a close
// brief, and an orchestrator that read `trabajemos <id>` the normal way would try to
// re-plan or re-implement work its subtasks already finished. So this dispatch gets a DIFFERENT,
// FIXED prompt instead of the task-derived `buildWorkerPrompt` above — the human decision this
// implements (2026-09-08, "Option B") names it explicitly: "un brief fijo: ejecutar las puertas
// 8.x del change sobre el diff acumulado de la rama del padre, marcar tasks.md con evidencia, sin
// implementación nueva".

/**
 * Whether dispatching `task` right now IS a Complex parent's automated close attempt: it has at
 * least one child on the board, its own tier is `complex`, and every child is EFFECTIVELY `Done`.
 *
 * Recomputed at LAUNCH time from the board rather than carried as a flag from the maintenance pass
 * that enqueued it (`parent.ts`'s rule 4): the condition is pure, cheap, and — critically —
 * idempotent to ask again. A RETRY of a close attempt that failed a gate (the `Blocked` release
 * flow, `catalyst-backlog/SKILL.md` section 10, re-queues the SAME task) reaches this exact same
 * `true`, with no separate "why was this dispatched" marker to keep in sync with the board.
 *
 * `isChildDone` decides "effectively" (defect 11, 2026-09-08): a child that is ITSELF a parent has
 * its own literal board `.status` kept correct by `maintenance.ts`'s `recomputeParent` — but for a
 * three-level tree, a single maintenance pass can enqueue a great-parent (via `parent.ts`'s
 * `effectiveStatus`, which recomputes a parent-shaped child's status FRESH rather than trusting its
 * literal field) in the SAME pass a middle parent's own `Done` write has not landed yet
 * (`parentIds` sorts lexicographically, so `'T-10'` is recomputed before `'T-10.1'`). Reading the
 * literal status alone — this function's ORIGINAL behavior — answered `false` in that window, and a
 * dispatch that should have received the close-attempt brief got the ordinary decomposition one
 * instead. The default below preserves that literal check for a caller with nothing better (every
 * existing test, and every LEAF child, where literal and effective always agree); a caller that CAN
 * answer "effectively done" — `dispatch.ts` wires `parent.ts`'s `effectiveStatus` over
 * `maintenance.ts`'s `toDerivationNode`, the SAME derivation `recomputeParent` itself uses — must
 * pass it explicitly. This is the "two answers to one question" shape T-4.1 measured for a task's
 * base branch (`guards.ts`'s `resolveTaskBase`, now the ONE place that question is answered):
 * collapsed here the same way, by making the caller with the fuller answer supply it instead of a
 * second, independent computation drifting out of sync with the first.
 */
export function isParentCloseAttempt(
  task: Task,
  board: Board,
  isChildDone: (child: Task) => boolean = (child) => child.status === TASK_STATUS.DONE,
): boolean {
  if (task.tier !== TIER.COMPLEX) {
    return false;
  }
  const children = Object.values(board.tasksById).filter(
    (candidate) => candidate.parentId === task.id,
  );
  if (children.length === 0) {
    return false;
  }
  return children.every(isChildDone);
}

/**
 * The parent close attempt's FIXED brief — deliberately NOT derived from `taskId`'s own
 * description (contrast `buildWorkerPrompt`, which hands the orchestrator the task verbatim).
 * Opens with the same `trabajemos <id>` entry the harness's Task Gate recognises (root `CLAUDE.md`'s
 * zeroth gate: "the prompt matches the backlog prefix and the task exists"), then immediately
 * overrides what that would normally mean, because the task's own description is the ORIGINAL
 * decomposition brief and reading it as "what to build" here would re-open work its subtasks
 * already closed.
 *
 * The brief instructs, in order: locate the OpenSpec change this task's `References:`/description
 * names; run that change's verification-gate tasks (SPEC CONFORMITY, `/security-review` if the
 * surface applies, and the FINAL verification — `judgment-day` for a Complex change) over the
 * diff `task/<taskId>` now holds (every subtask merged into it, so it is the WHOLE accumulated
 * change) using the worker's own read-only `git diff`/`git log` grants — never `git push`,
 * `git commit`, or an Edit outside `openspec/changes/<name>/tasks.md` and the board; tick that
 * `tasks.md` with the evidence the gate produced; and write NO new implementation, ever — a
 * confirmed finding is reported via `status: needs-guidance`, never fixed here, because a "quick
 * fix" IS new implementation and this brief forbids it outright. `needs-guidance` is what turns a
 * finding into a `Blocked` a person can act on, and the verdict goes in a question of the task, which
 * the board stores whole and the next attempt receives with its answer.
 *
 * On a clean run the close-attempt's own acceptance criteria get ticked and the attempt finishes
 * normally, which the ALREADY-WIRED close then reads as success: `close.ts`'s `resolveBaseBranch`
 * delegates to `guards.ts`'s `taskBaseBranch`, which answers `main` for any task with no
 * `parentId` — the top-level parent itself — so the PR this close opens is `task/<taskId>` ->
 * `main` with no special-casing needed here (T-8 point 5).
 */
export function buildParentCloseAttemptPrompt(
  { id: taskId, questions }: PromptTask,
  retry?: RetryContext,
): string {
  const branch = `task/${taskId}`;
  const brief = [
    `trabajemos ${taskId}`,
    '',
    '---',
    '',
    '## Intento de cierre del padre — brief fijo (no derivado de la descripción de la tarea)',
    '',
    `Todos los hijos de ${taskId} están \`Done\`. Su rama \`${branch}\` acumula ahora el diff`,
    'completo del change: cada subtarea ha fusionado su propio PR contra ella. La descripción de',
    `${taskId} que verás más abajo es el brief ORIGINAL de descomposición — no es tu trabajo de`,
    'hoy. Tu única tarea es CERRAR el padre. No planifiques, no repartas trabajo nuevo, no',
    'implementes nada: solo verificación y evidencia.',
    '',
    '1. Localiza el change de OpenSpec de esta tarea (`References:` o la descripción nombran',
    '   `openspec/changes/<name>` — comprueba también `openspec/changes/archive/` si ya se',
    '   archivó parcialmente).',
    '2. Con los comandos `git` de solo lectura que tienes concedidos (`git diff`, `git log`,',
    `   \`git show\`), inspecciona el diff ACUMULADO de \`${branch}\` frente a \`origin/main\`.`,
    '3. Ejecuta las puertas de verificación de `tasks.md` — SPEC CONFORMITY, `/security-review`',
    '   si el diff toca la superficie de seguridad, y la verificación FINAL (`judgment-day` para',
    '   un change Complex) — sobre ese diff acumulado, no sobre un archivo aislado.',
    '4. Marca en `tasks.md` cada puerta con su evidencia (fichero:línea, el test que la cubre).',
    '   Checked boxes sin evidencia no cuentan — igual que en `/openspec-apply-change`.',
    '',
    '**No hay implementación nueva, bajo ninguna circunstancia.** Si `judgment-day` o cualquier',
    'otra puerta encuentra un hallazgo confirmado, no lo arregles — arreglarlo ES implementación',
    'nueva, y este brief la prohíbe. Registra el veredicto completo como pregunta de la tarea',
    '(`--ask-file`, el wrapper de `worker-edit.ts`) y termina el informe con `status: needs-guidance`.',
    'La pregunta debe bastarle a una persona para actuar sin tener que investigar por su cuenta.',
    '',
    'Si todas las puertas pasan limpias: marca las acceptance criteria propias de esta tarea con',
    'su evidencia (el wrapper de `worker-edit.ts` de siempre) y termina normalmente. El cierre',
    `abre entonces el PR \`${branch}\` -> \`main\` — no lo abras tú, ni hagas \`git push\`.`,
  ].join('\n');
  return composePrompt(brief, questions, retry);
}

// ── The worker's system-prompt addendum ────────────────────────────────────────

export interface BuildWorkerAddendumInput {
  /** `.claude/skills/catalyst-backlog/worker-addendum.md`, verbatim. */
  template: string;
  taskId: string;
  /** Where the granted wrapper lives — the MAIN checkout's copy, never the slot's. */
  mainCheckoutPath: string;
  /** The worktree slot this attempt runs in: the worker's cwd, and the only tree it may change. */
  slotPath: string;
}

/** The only placeholders the template may use; anything else is a typo the worker would read raw. */
const ADDENDUM_PLACEHOLDER = /\{\{([A-Z_]+)\}\}/g;

/**
 * Renders the worker's system-prompt addendum: the short list of facts a DISPATCHED run adds to
 * what `CLAUDE.md` already says, with the per-launch parts (the task id and the wrapper command
 * bound to it) filled in.
 *
 * `CLAUDE.md` describes an interactive session — it knows nothing about `worker-edit.ts` — so a
 * worker without this reached for `backlog task edit`, was denied, and finished with every
 * acceptance criterion unticked; the close's AC gate then failed the attempt for a command nobody
 * had told it about.
 *
 * The static file is the TEMPLATE (a skill file people can read and edit); the dynamic halves are
 * rendered here, per attempt, and written into the attempt directory. Pure — the caller reads the
 * template and writes the result.
 */
export function buildWorkerAddendum(input: BuildWorkerAddendumInput): string {
  const values: Record<string, string> = {
    TASK_ID: input.taskId,
    WORKER_EDIT_COMMAND: workerEditCommand(input.mainCheckoutPath, input.taskId),
    SLOT_PATH: input.slotPath,
    MAIN_CHECKOUT_PATH: input.mainCheckoutPath,
  };
  return input.template.replace(ADDENDUM_PLACEHOLDER, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) {
      // Left in place it would reach the worker as literal `{{...}}` text — a system prompt that
      // reads as a broken template is a system prompt nobody follows.
      throw new Error(
        `buildWorkerAddendum: unknown placeholder {{${name}}} in the addendum template`,
      );
    }
    return value;
  });
}
