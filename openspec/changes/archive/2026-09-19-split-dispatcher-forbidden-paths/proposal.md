## Why

The dispatcher owns ONE list of forbidden paths, `FORBIDDEN_PATHS` in `scripts/backlog/close.ts`, and it is
consulted in exactly one place: the close, against the REAL diff, after a worker has already run. Two defects
follow from that, and T-31 measured both.

Citations below name SYMBOLS rather than line numbers, for the reason `design.md`'s Context states: round 2's
line numbers had already rotted by round 3.

**First, the rule is never checked before the worker is spent.** None of the checks `evaluateGuards`
(`scripts/backlog/guards.ts`) chains compares a task's DECLARED files against the list — the whole rule
exists only as prose, in each task's description and in `close.ts`'s own comment. The dispatcher selects on
status alone (`tasks.filter((task) => task.status === TASK_STATUS.QUEUED)`, `entry.ts`). Board measurement,
recounted 2026-09-09 (round 3 — the board has grown since round 1, this change's own follow-up tasks
included): of the 36 tasks on the board, 34 carry a `Files to touch:` line and **19 of those declare at least
one listed path**. Four workers have already been spent on that same cause (T-9, T-15, T-30, and T-25 avoided
by hand).

**Second, part of the list is not true at run time.** The 43 hits concentrate in the two entries this change
softens — `scripts/backlog/` (30) and `packages/cli/` (10). The hard list barely registers: `package.json` 1,
`.backlog/` 1, `CLAUDE.md` 1 (by basename), and the other nine path entries never fired at all. The
justification for `scripts/backlog/` says an attempt that edits it "edits its own examiner". Verified against
the code: the dispatcher runs as `tsx scripts/backlog/dispatch.ts` from the MAIN checkout (the root
`package.json`'s `backlog:dispatch` script) and imports `close.js` from there; `workerEditCommand` resolves the
worker's board wrapper with `path.join(mainCheckoutPath, …)` and the board lives only in the main checkout
(`BOARD_CWD_ENV`, both in `worker-edit.ts`); `prepareSlot` hard-resets, cleans and fetches a slot before every
dispatch (`slots.ts`). **The
dispatcher itself never runs from the slot, and nothing reads `scripts/backlog/` as instructions.** What is
true of that entry is a POLICY — a change to the dispatcher must be read by a person — and that policy already
holds without a hard block, because the close only ever runs `gh pr create` and never merges anything (there is
no `gh pr merge` and no auto-merge anywhere in `close.ts`).

The criterion that separates the two halves is mechanical: **does this file EXECUTE inside the slot during the
attempt or during the close, or get READ there as instructions?**

The first pass of this change stated the soft half more strongly than the code supports — "inert during the
attempt" — and that was measured false in two ways (design.md decision 1, round 2): the triad can run a
soft-list file through the task's own `Test command:` inside the slot, and a failed attempt's tree is pushed to
`task/<id>` and restored by the retry. Neither changes the split; both change what the split may CLAIM, and one
of them moves `CLAUDE.md` back to hard.

## What Changes

- **The single list splits in two, by that criterion.**
  - **Hard** — executes in the slot, or is read there as instructions: `.claude/settings.json`,
    `.claude/settings.local.json`, `.claude/hooks/`, `.claude/scripts/`, `.husky/`, `package.json`,
    `pnpm-lock.yaml`, `node_modules/`, `.backlog/`, `scripts/packager/`, `scripts/harness-rules/`, plus
    `CLAUDE.md` matched by BASENAME. Each hazard is live and stays hard: the project `PostToolUse` hook runs
    `$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts` where `CLAUDE_PROJECT_DIR` **is the slot**, so a
    hook written there runs as the worker on its next edit; `.husky/` runs on the close's own `git commit`; the
    close runs Prettier, the barrels lint and the task's test command with `pnpm` inside the slot, so
    `package.json`, `pnpm-lock.yaml` and `node_modules/` are the environment it executes in; `.backlog/` is the
    criteria the attempt is judged against; and the close SPAWNS the last two from inside the slot —
    `node scripts/packager/publish.mjs` for the mirror regeneration (that script globs and spawns whatever
    `.mjs` files it finds in its own directory) and `tsx scripts/harness-rules/lint-barrels.ts` through
    `pnpm hr:lint-barrels`. `CLAUDE.md` stays hard on BOTH lanes: the local lane's close spawns an AI reviewer
    that reads it from the slot, and on either lane a failed attempt's copy is pushed to `task/<id>` and
    restored by the retry for the next executor to boot on — a path that opens no pull request and therefore
    applies no mark (design.md decisions 1 and 7).
  - **Soft** — nothing reads it as instructions, and it is not on the path the dispatcher runs from:
    `scripts/backlog/` and `packages/cli/`. Admitted, with the pull request marked for a person. Soft does not
    mean inert, and design.md decision 1 records the two measured mechanisms that make it not mean that: the
    triad can run a soft-list file through the task's own `Test command:` inside the slot, and a soft-list edit
    survives a failed attempt through the WIP push.
- **A new pre-dispatch guard blocks in the QUEUE** any task whose declared `Files to touch:` reach the hard
  list, with its own `GUARD_BLOCK_REASON` and a comment naming the offending file. This is the defect the four
  spent workers paid for.
- **Both lists, and the guard, move to `guards.ts`; `close.ts` consumes them.** `close.ts` already imports
  `SECURITY_PATH_PATTERNS`, `resolveTestCommand` and `taskBaseBranch` from `guards.ts`, so a
  guard living in `guards.ts` that needed the lists where they are today would close an import cycle.
  `SECURITY_PATH_PATTERNS` is the established precedent: the criteria live in `guards.ts` and the close reads
  them.
- **The close's scope check stops failing a diff that only reaches the soft list.** Instead the pull request is
  marked for human review, in FOUR halves of which exactly one cannot fail: the section naming the soft-list
  files in the body a NEW pull request is CREATED with (unfailable — it is one argv with the creation call);
  the same section applied with `gh pr edit --body` on a REUSED pull request, where there is no creation call
  to carry it; the label `harness-review`; and, when `lanes.json` names one, a reviewer assignment. The last
  three are applied after the PR exists and are RECORDED when they fail, never fatal to the close.
  A FAILED close opens no pull request at all, so that path names the leftover files in the `Blocked`
  comment instead — on EVERY failure shape, including the session-level ones (`needs-guidance`, a timeout, an
  exhausted budget, a crash) and a `board-check` failure, none of which reach the scope check and which
  therefore ask the slot for those files directly. That record CLASSIFIES the leftover tree the same way the
  scope check would, and names the two kinds on separate lines: the soft-list paths to READ, and any hard-list
  or mirror-output path to REMOVE before the retry restores the tree into the slot.
- **What does not move.** The mirror output `packages/cli/src/templates/` stays refused on both lanes — it is
  dispatcher-owned output written by the close's own `runMirrorRegen`, not a worker's writing surface, and the
  existing spec scenario "A hand-written mirror edit is still a scope violation" keeps holding. The local lane
  keeps its extra `LOCAL_FORBIDDEN_PATHS` entries (`.claude/`, `scripts/`, `.git/`) and its undeclared-file
  check exactly as they are; a soft path there still has to be DECLARED to pass, and `scripts/backlog/` stays
  refused on local because the wider `scripts/` entry still catches it.
- **What this change deliberately does NOT fix**, stated so it is not mistaken for closed: a task's
  `Test command:` line is arbitrary code that the close runs inside the slot. The allowlist in
  `resolveTestCommand` bounds its SHAPE (`pnpm` plus an allowlisted script), not what the script does. That hole
  is open today for every task and is exactly as open after this change.

## Capabilities

### New Capabilities

None. The change alters an existing capability's guard set and close behaviour; it introduces no new one.

### Modified Capabilities

- `backlog-task-dispatcher`: the pre-dispatch guard set gains a declared-path guard over the hard list; the
  close's mechanical scope verification splits its single forbidden list into a hard list (refused) and a soft
  list (allowed, marked); the close's PR step gains a best-effort human-review marking whose failure is
  recorded rather than fatal.

## Business rules affected

None.

Verified rather than assumed. `blueprint/business-rules-index.json` holds 110 rules across twelve bounded
contexts (`biller`, `business-partner-portal`, `common`, `dashboard`, `hub`, `iam`, `northwind`, `o-auth`,
`production-planning`, `reporting`, `sap-integration`, `tools`). This change touches `scripts/backlog/`,
`scripts/backlog/README.md`, `.claude/skills/catalyst-backlog/SKILL.md` and the packager mirror under
`packages/cli/src/templates/monorepo/` — no file under `backend/src/`, `frontend/src/` or `blueprint/<bc>/`, no
aggregate, no handler, no read or write path. Pass of grace: the dispatcher runs Prettier, a lint and a test
command over a repository that CONTAINS those bounded contexts, but it never encodes a domain invariant of any
of them, so no rule is contradicted, extended or derogated.

### Nuevas

None. This change has no domain invariant to crystallize.

## Harness rules applicable

None.

Verified against `blueprint/harness-rules-index.json`: every `byPath` pattern in the catalog is rooted at
`backend/src/@api/**`, `backend/src/@app/**`, `backend/src/@bridges/**`, `backend/src/@aurora/**`,
`frontend/src/@aurora/**` or `frontend/src/app/**`. **No active rule's path glob reaches `scripts/**`,
`.claude/**` or `packages/cli/**`**, and no `byKeyword` entry covers the dispatcher, the packager or the
harness's own machinery. HR-CODEGEN-001 was checked by hand for the mirror work and does not govern it: its
paths are the three application roots above, and the mirror is packager output, not `catalyst generate` output
under a `.origin` reconciliation.

**Coverage gap, recorded not fixed**: the whole harness — `scripts/backlog/`, `scripts/packager/`, `.claude/`
— is ungoverned by the harness-rules catalog by accident rather than by a declared exemption. Extending
coverage cannot happen inside this change: a Harness Rule is created or changed only through its own
deliberate architectural decision, never as a side effect of an ordinary proposal.

## Impact

**Dispatcher (`scripts/backlog/`, interactive session only)**

- `guards.ts` — receives the two path lists, the basename list, the local-lane list and the shared matcher, plus
  the new pre-dispatch guard, its `GUARD_BLOCK_REASON` entry and its Spanish block comment. Its header comment
  (which still says "eight dispatch guards") is corrected in the same pass.
- `close.ts` — stops OWNING the lists and imports them; `checkScope` returns the soft-list hits alongside its
  verdict; `buildPrCreateArgs`/`composePrBody` gain the human-review section; two new pure argv builders for the
  label and the reviewer.
- `dispatch.ts` — the `scopeCheck` runner carries the soft-list verdict to the `openPr` runner, which applies
  the two best-effort `gh` calls on both of its branches (a new PR and a reused one) and logs a failure.
- `launch.ts` — `loadLaneConfig` gains the optional `harnessReviewer` handle, validated for its SHAPE by
  `asOptionalGitHubHandle` (a GitHub login or an `org/team-slug`, since it becomes an argv token and `gh` reads
  a leading `-` as a flag). `lanes.json` is deliberately NOT touched: it is JSON, so it carries no comment, and
  the field ships ABSENT, so there is no key to document either — the documentation lives in
  `scripts/backlog/README.md`'s lane-config section and in the JSDoc on `LanesConfig.harnessReviewer`.
- Every test file that pins the current behaviour: `guards.test.ts`, `close.test.ts`, `dispatch.test.ts`.

**One-time repository setup**

- The GitHub label `harness-review` does not exist: the repo carries only the nine default labels. It is
  created once with `gh label create`. Until it exists the label call fails and is recorded — the PR body
  section still marks the PR.

**Documentation**

- `scripts/backlog/README.md` — eleven passages describe a single list; they describe two after this change.
- `.claude/skills/catalyst-backlog/SKILL.md` §1 — the "not dispatchable" paragraph currently tells a task
  author that `packages/cli/` and `scripts/backlog/` cannot be dispatched. That becomes the hard list plus the
  human-review marking.

**Mirror**

- `scripts/backlog/**` and `.claude/**` are both mirrored into `packages/cli/src/templates/monorepo/`. The
  mirror is regenerated with `node scripts/packager/monorepo.mjs` and NEVER by hand, or CI's
  `cli-template-drift-check` fails the PR.

**Out of scope**

- The local lane's pre-dispatch coverage: the new guard checks the hard list on both lanes, so a `lane:local`
  task declaring a file that only `LOCAL_FORBIDDEN_PATHS` refuses (`scripts/`, `.claude/`, `.git/`) is still
  discovered at close. Recorded in `design.md`, not fixed here.
- The arbitrary `Test command:` hole described above.
- Any change to what `gh` does after the PR is open: the close still never merges.
