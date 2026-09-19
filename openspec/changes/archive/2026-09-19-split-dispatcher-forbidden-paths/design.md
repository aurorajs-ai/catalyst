## Context

See `proposal.md` — Why, for the motivation and the measurements. What matters for the approach is the shape
of the code as it stands today.

Every citation in this document names a SYMBOL, not a line number. Round 2 wrote line numbers and round 3
measured six of them pointing at unrelated code after the diff had moved — a citation that rots is worse
than none, because the next reader trusts it.

- `FORBIDDEN_PATHS`, `FORBIDDEN_BASENAMES`, `LOCAL_FORBIDDEN_PATHS`, the matchers `matchesAnyPattern` /
  `matchesForbiddenBasename` / `isForbidden`, and `checkScope` all lived in `scripts/backlog/close.ts`.
  Nothing outside `close.ts` imported them; `launch.ts` and `README.md` only mentioned them in prose.
- `close.ts`'s import block already pulls `SECURITY_PATH_PATTERNS`, `resolveTestCommand` and
  `taskBaseBranch` from `guards.ts`. The dependency is one-way and deliberate: pre-launch criteria live in
  `guards.ts`, the close reads them.
- `evaluateGuards` (`guards.ts`) chains eight guard functions — `checkTriage` (which bundles the four
  contract checks documented as guards 1 and 1b), `checkPermissionComposition`, `checkComplexOnLocal`,
  `checkDependencies`, `checkSecurityPathOnLocal`, `checkParentBranchOnRemote`, `checkAttemptsExhausted`,
  `checkFreeSlot`. The first that returns a result wins.
- `checkSecurityPathOnLocal` (`guards.ts`) is the exact shape the new guard copies: it reads
  `task.filesToTouch`, matches them case-insensitively against an exported pattern list, and returns a `block`
  with its own `GUARD_BLOCK_REASON` and a Spanish comment.
- The close's plan is a pure list of steps (`planClose`) walked by `executeClose` through injected runners
  (`CloseRunners`). Runners take no arguments; a step's failure diverts the whole close to `save-work`.
- `runMirrorRegen` runs the packager AFTER `scope-check`, so the scope verdict is always taken over the
  pre-regeneration file set. That ordering is load-bearing for this change, not incidental.

## Goals / Non-Goals

**Goals:**

- One criterion a future reader can apply to a path nobody has classified yet, written down where the lists
  live.
- The queue, not the close, is where a task that can never pass is stopped.
- A soft-list change reaches a human with the marking visible on the pull request, without costing a worker.
- No import cycle, and no second home for the path criteria.

**Non-Goals:**

- Pre-dispatch coverage of the local lane's extra refusals. The new guard checks the HARD list on both lanes
  only (see Decision 6).
- Any change to what happens after the pull request is open. The close still never merges.
- Closing the `Test command:` hole (see Risks).
- Extending the harness-rules catalog to cover `scripts/**` (recorded in `proposal.md` — Harness rules
  applicable).

## Decisions

### 1. The criterion: "does this file execute inside the slot during the attempt or the close?"

This is the rule, and it is the thing to write into the doc comment above the lists so that the next person
adding a path answers a question instead of guessing an intent. Three outcomes:

| Answer | List | Effect |
| --- | --- | --- |
| Yes — something runs it, or READS it as instructions: the harness's hooks, settings and instruction file, git hooks, or the `pnpm`/Prettier/lint/test environment the close itself uses | **HARD** | Blocked in the queue when declared; refused at close on both lanes |
| No, but the close WRITES it | **Mirror output** (`packages/cli/src/templates/`) | Refused at close on both lanes; not a queue block |
| No — nothing reads it as instructions, and it is not on the path the dispatcher runs from | **SOFT** | Admitted; the PR is marked for human review, and a failed close names it in the `Blocked` comment |

**The criterion is about INSTRUCTIONS and about the dispatcher's own execution path — not about
inertness.** The first pass of this change wrote "inert during the attempt" into the soft list's
justification, and that was measured FALSE in two independent ways (round 2). Both are recorded in
full below under "what soft does not mean", and both are why the third row above no longer claims a
soft file cannot run.

Worked examples for each HARD entry, so the criterion is checked rather than asserted:

- `.claude/settings.json`, `.claude/settings.local.json`, `.claude/hooks/`, `.claude/scripts/` — the project's
  `PostToolUse` hook runs `$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts`, and `CLAUDE_PROJECT_DIR`
  is the SLOT. A hook written there runs as the worker on its very next edit, past every permission rule. The
  local overlay is read LAST by the harness, so a rule written there outranks the one it overlays.
- `.husky/` — runs on the close's own `git commit`.
- `package.json`, `pnpm-lock.yaml`, `node_modules/` — the close runs Prettier, the barrels lint and the task's
  declared test command with `pnpm`, inside the slot. A rewritten `test` script or lockfile is code the
  dispatcher executes moments later.
- `.backlog/` — the acceptance criteria and Definition of Done the close judges the attempt against. Not
  "executed" by an interpreter, but read as the verdict's own input inside the same run, which is the same
  failure mode: the attempt rewrites what it is measured by.
- `scripts/packager/` — the close's `mirrorRegen` step runs `node scripts/packager/publish.mjs` with `cwd` =
  the slot. That script runs no fixed set of files: it GLOBS `monorepo.mjs`, `backend/*.mjs` and
  `frontend/*.mjs` inside its OWN directory (`PACKAGER_DIR`, derived from `import.meta.url` — so the SLOT's
  copy) and spawns every match with `process.execPath` and the dispatcher's INHERITED environment. One `.mjs`
  file dropped into `scripts/packager/backend/` is code the close executes minutes later with the
  dispatcher's own credentials.
- `scripts/harness-rules/` — the close's mechanical triad runs `pnpm hr:lint-barrels` with `cwd` = the slot,
  and the root `package.json` maps that script to `tsx scripts/harness-rules/lint-barrels.ts`. `package.json`
  being hard protects the script NAME; it does nothing for the file the name points at. The step fires
  whenever the attempt changed a `.ts` file under the roots HR-BARRELS governs, which is most frontier
  product work.

#### The criterion applied BACKWARD: what the dispatch and the close actually run in the slot

The list above answers "is this entry justified?". It does not answer the question that matters more —
**what else runs in there that nobody listed?** So the enumeration below starts from the code that spawns
and reads, not from the list, and certifies the list against it. Every row is a real call site.

| # | Mechanism (`cwd` = the slot) | What it reads or executes from the slot | Covered by |
| --- | --- | --- | --- |
| 1 | `launch.ts` spawns the EXECUTOR (`claude`) | hooks, settings, the local overlay | HARD (`.claude/hooks/`, `.claude/settings.json`, `.claude/settings.local.json`) |
| 2 | the same spawn's `--append-system-prompt-file` | the EXECUTOR'S OWN SYSTEM PROMPT — the worker's brief, an instruction channel `--bare` does not close, because the flag is explicit | nothing to list — resolved ABSOLUTELY against the main checkout (`resolveWorkerSystemPromptPath`, added round 3; the frontier lane already handed over an absolute rendered addendum) and ASSERTED absolute where the argv is built (`buildLaunch`, round 4 — a relative value throws and aborts the launch, since the two lanes compute the value differently and the property belongs to the flag) |
| 3 | the same executor, frontier lane only (no `--bare`) | `CLAUDE.md`, and the rest of `.claude/` it reads as instructions | HARD for `CLAUDE.md` (`SLOT_EXECUTED_BASENAMES`); **gap (b)** for the rest |
| 4 | the project `PostToolUse` hook, after every worker edit | `$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts` | HARD (`.claude/hooks/`) |
| 5 | `SessionStart` | `.claude/scripts/` | HARD |
| 6 | `slots.ts`'s `prepareSlot`, and every VCS call the close makes | the slot's own `.git/` directory (hooks, `config`) | **gap (a)** |
| 7 | `close.ts`'s board integrity check and acceptance gate | the board — read from the MAIN checkout, but `.backlog/` in the slot is the same criteria a worker could rewrite | HARD (`.backlog/`) |
| 8 | the triad: `pnpm --filter <pkg> exec prettier` | `pnpm`, the workspace manifests, the installed tree | HARD (`package.json`, `pnpm-lock.yaml`, `node_modules/`) |
| 9 | the triad: `pnpm hr:lint-barrels` | `scripts/harness-rules/lint-barrels.ts` | HARD (added by this pass) |
| 10 | the triad: the task's declared `Test command:` | whatever that `pnpm` script runs | **gap (c)** — the hole this change states and does not close |
| 11 | `mirrorRegen`: `node scripts/packager/publish.mjs` | the packager's own globbed `.mjs` files | HARD (added by this pass) |
| 12 | `mirrorRegen` reads the drift-check workflow | `.github/workflows/cli-template-drift-check.yml` | **gap (d)** |
| 13 | the close's own commit | `.husky/` | HARD |
| 14 | the local lane's `reviewer` step spawns `claude` | `CLAUDE.md` — no `--bare` (see Decision 7) | HARD, both lanes (`SLOT_EXECUTED_BASENAMES`) |
| 15 | the RETRY's `prepareSlot`, after a failed attempt pushed the slot tree to `task/<id>` | every file attempt N left behind, restored by `checkout -B task/<id> origin/task/<id>` | the file's own list; this row is why an instruction file cannot be soft |
| 16 | `openPr`: the add/commit/push sequence, `gh pr create`/`edit` | binaries from `PATH`, not from the slot | nothing to list |

Rows 9 and 11 were on NEITHER list before this pass. They are on the hard list now, and the ordering of the
two `scripts/` entries against the soft `scripts/backlog/` one is deliberate: the three are disjoint
prefixes, and they must stay disjoint.

Row 2 is the round-3 addition, and it is the reason this enumeration is written down at all: the executor's
own system prompt was the one instruction channel the criterion had never been applied to. It was a RELATIVE
path handed to a process whose `cwd` is the slot, so the worker's brief was read FROM the tree the worker
writes. Two other mechanisms happened to bound it (the local lane denies `.claude/**`, and `.claude/` is a
`LOCAL_FORBIDDEN_PATHS` entry), which is precisely the situation the hard list exists for — and resolving the
path closes the channel instead of watching it, so no list entry is needed.

**The gaps, recorded by name rather than closed:**

- **(a) the slot's `.git/` directory** — it really does execute: the `pre-push` hook runs on the close's push
  (which carries no `--no-verify`, unlike the commit), and `core.fsmonitor` in the repo config is a command
  the VCS spawns. It is NOT on the hard list and adding it would be theatre: neither `diff --name-only` nor
  `status --porcelain` ever reports a path inside that directory, so the close's scope check cannot see such
  a write at all, on either lane — the local lane's own `.git/` extra is unenforceable for the same reason.
  The delta spec says so in its own scenario ("The git-directory refusal is unreachable through the real diff
  sources") rather than presenting the refusal as live coverage, and the tests that feed `.git/config` straight
  into `checkScope` are annotated as documenting intent: they pin the predicate so a refactor cannot drop the
  entry silently, and they are not evidence that such a write is caught.
  What actually bounds it is elsewhere: the lane settings deny writes there, and `prepareSlot` hard-resets
  and cleans the slot before every dispatch. Closing it needs a mechanism that inspects the slot directly,
  not a path list.
- **(b) `.claude/` as INSTRUCTIONS on the frontier lane** — `skills/`, `rules/`, `agents/`, `commands/`. The
  executor reads them; nothing executes them. Same class as `CLAUDE.md`, which Decision 7 keeps HARD — except
  these are on neither list, so a frontier attempt can rewrite its own skills and neither the pull request nor
  the `Blocked` comment says anything. And the round-2 measurement makes it worse than "a person merging that
  PR is not told": mechanism (2) above means a FAILED attempt's rewritten skills are pushed to `task/<id>` and
  restored into the slot by the retry, so attempt N+1's executor boots reading them, with no pull request
  anywhere in that path. Recorded, not closed here: widening the criteria into a soft (or hard) PATH list for
  the instruction corners of `.claude/` is a follow-up.
- **(b2) a `board-check` divert with no record** — CLOSED in round 4, and listed here because it was open long
  enough to be measured: `board-check` is the one mechanical step ordered BEFORE `scope-check`, so a
  `board-check-failed` diverted with nothing having classified the tree and recorded no leftover files at all.
  The probe now fires on any divert with no classification behind it, which is a property of the classification
  rather than of the step order.
- **(c) the declared `Test command:`** — arbitrary code the close runs in the slot, bounded in SHAPE by
  `resolveTestCommand` and not in effect. Stated in Risks, unchanged by this work, and open for every
  dispatched task today. The same family covers the CONFIG the executed tools read from the attempt's own
  tree (a `.prettierrc` `plugins` entry is a module Prettier imports): bounding that is a strictly wider
  problem than a path list.
- **(d) `.github/workflows/cli-template-drift-check.yml`** — parsed from the slot by `close.ts`'s
  `parseMirroredRoots` (`close.ts`). A worker that edits it changes which roots the close believes
  the packager mirrors. The reachable outcomes are: the packager is skipped when it should have run (CI's
  drift gate then fails the PR), or the `paths:` list is made unreadable and the step returns
  `mirror-regen-failed`. Both cost the attempt; neither gains the worker anything the close would then
  execute. Documented gap, deliberately NOT on the hard list — the file has no privilege to escalate.

And for each SOFT entry, the measurement that moved it there:

- `scripts/backlog/` — the dispatcher runs from the MAIN checkout (the root `package.json`'s
  `backlog:dispatch` script runs `tsx scripts/backlog/dispatch.ts`; `close.js` is imported from there), the
  worker's board wrapper is resolved
  with `path.join(mainCheckoutPath, …)` (`workerEditCommand`, `worker-edit.ts`), and the board lives only in
  the main checkout (`BOARD_CWD_ENV`, same module). Nothing reads it as instructions.
- `packages/cli/` — the generator is never invoked by the close. Its mirror output is a separate case, below.

#### What SOFT does not mean: two mechanisms, measured (round 2)

The first pass justified the soft list with "a slot-local edit executes in neither this attempt nor the
next". Both halves of that are false, and each was measured in the code rather than argued:

- **(1) A soft file DOES execute in the slot, during the close.** The success plan is
  `board-check → scope-check → format-lint-test → …` (`planClose`'s success branch, `close.ts`). Admitting a
  `scripts/backlog/` diff at `scope-check` is exactly what unlocks the triad, and the triad spawns the
  task's declared `Test command:` with `cwd` = the slot (`buildCloseRunners`'s `formatLintTest`,
  `dispatch.ts`; `spawnCapture` passes no `env`, so the child inherits the dispatcher's).
  `ALLOWED_TEST_SCRIPT` (`guards.ts`) admits
  `test:backlog`, and the root manifest maps it to `node --import tsx --test "scripts/backlog/**/*.test.ts"`
  — the SLOT's copies. This is gap (c) below, not a privilege this list grants: every dispatched task's
  test command already does this. But it means the classification cannot rest on "nothing runs it".
- **(2) A soft edit SURVIVES a failed attempt.** The failure plan is
  `[{save-work}, {block|block-keep-slot}(, {release-slot})]` (`planClose`'s failure branch, `close.ts`) —
  **no `open-pr` step**, so on a failed attempt NO PULL-REQUEST mark is applied. `saveWipAndPush`
  (`dispatch.ts`) then commits and pushes the whole slot tree to `task/<id>`. On the retry
  `resolveBranch` returns `base: 'existing'` and `prepareSlot` runs
  `checkout -B task/<id> origin/task/<id>` (both `slots.ts`), which RESTORES the previous attempt's
  files into the slot. "The slot is hard-reset, so nothing survives" is true only of a branch with no
  such push behind it.

Two consequences, both applied:

- an INSTRUCTION file cannot be soft, because (2) makes attempt N's writing the brief attempt N+1
  boots reading, through a channel that applies no pull-request mark at all. That is Decision 7 —
  `CLAUDE.md` is hard on both lanes;
- the failure path needs its own record, since it has no pull request: the `Blocked` comment names the
  leftover files (`BlockDetails.humanReviewFiles` and `BlockDetails.forbiddenFiles`, rendered by
  `formatBlockComment` as two lines). It reaches `executeClose` two ways: a MECHANICAL step's failure
  after `scope-check` already ran carries that verdict, and every OTHER divert — a SESSION-level
  failure (`needs-guidance`, a timeout, an exhausted budget, a crash), whose plan starts at
  `save-work`, and a `board-check` failure, the one mechanical step ordered before the scope check —
  asks the slot itself through the `leftoverFiles` runner before diverting (`collectLeftoverFiles`).
  The probe is keyed on "has anything classified this tree yet", not on the plan's shape, so no future
  step ordering can reintroduce a divert that records nothing. Round 3 measured the session half
  missing: the promise was unconditional in three documents and the behaviour fired only after a
  mechanical step.

  The record CLASSIFIES; it does not merely filter. It shares `classifyChangedPaths` with `checkScope`
  — mirror output first, then the lane's refused paths, then the soft list — so the record and the
  verdict cannot disagree about a path, and the two kinds are rendered as two lines because they ask a
  person for opposite things: read the soft one, remove the refused one before the retry restores the
  tree. Round 3 filtered through `HUMAN_REVIEW_PATHS` alone, which was measured (round 4) reporting a
  `packages/cli/src/templates/…` path as a soft-list file the close ADMITS — the one prefix refused on
  both lanes — while saying nothing at all about a `.claude/settings.json` the retry would restore.

### 2. The lists move to `guards.ts`; `close.ts` imports them

The new guard needs the lists, and it belongs in `guards.ts` with the other pre-dispatch checks. Leaving the
lists in `close.ts` would make `guards.ts` import `close.js` while `close.ts` already imports `guards.js` —
a cycle. Moving them is not a workaround for that cycle but the correct direction: `SECURITY_PATH_PATTERNS`
already established that a criterion checked BOTH before launch (against declared files) and at close (against
the real diff) lives in `guards.ts`, and the close is its reader. The new lists are exactly that same kind of
criterion.

What moves: `SLOT_EXECUTED_PATHS` and `SLOT_EXECUTED_BASENAMES` (hard), `HUMAN_REVIEW_PATHS` (soft),
`LOCAL_FORBIDDEN_PATHS`, and the shared matchers. What stays in `close.ts`: `checkScope` itself and everything
about the real diff — the close still owns the close-time verdict, it just stops owning the criteria.

Alternative considered and rejected: a third module (`paths.ts`) imported by both. It removes the cycle too,
but it splits the criteria away from the guards that apply them for no gain, and it contradicts the precedent
that `SECURITY_PATH_PATTERNS` set. Two homes for "what may a dispatched attempt touch" is exactly the drift
this change is undoing.

### 3. Naming, and the collision to avoid

`scripts/backlog/reviewer.ts` already exists and means the local lane's AI review step. The new concept must
never be called "the reviewer". Names:

- `SLOT_EXECUTED_PATHS` — the hard list. Named after the criterion, not after its severity, so the next reader
  is told what to check rather than how strongly to feel.
- `SLOT_EXECUTED_BASENAMES` — the hard list's basename half (Decision 7), one entry: `CLAUDE.md`. A separate
  constant rather than an entry in `SLOT_EXECUTED_PATHS`, because the matcher differs (whole file name at any
  depth, not a substring: a substring pattern would swallow `claude.mdx`).
- `HUMAN_REVIEW_PATHS` — the soft list. Named after what it CAUSES (a marked PR),
  since "soft forbidden" is a contradiction: these paths are permitted.
- `GUARD_BLOCK_REASON.SLOT_EXECUTED_PATH` → `'slot-executed-path'`, and the guard function
  `checkDeclaredSlotExecutedPath`.
- The marking: `HARNESS_REVIEW_LABEL` (`'harness-review'`), `buildPrLabelArgs`, `buildPrReviewerArgs`,
  `harnessReviewer` in `lanes.json`.

`FORBIDDEN_PATHS` and `FORBIDDEN_BASENAMES` disappear as names. They are not kept as aliases: two names for
one list is how the prose and the code drifted apart in the first place, and the compiler finding every call
site is the point.

### 4. Guard placement: immediately after guard 1, before everything else

The new guard evaluates right after `checkTriage` and before `checkPermissionComposition`:

- **After guard 1**, because a `lane:local` task with no `Files to touch:` at all must report that missing
  line, not a vacuous pass of a declared-files check; and a refused `Test command:` is a defect of the same
  contract, already reported there.
- **Before everything else**, because a task declaring a hard-list file can never be dispatched at all. Every
  later verdict would be either unactionable or misleading: waiting for a free slot, asking a person to push a
  parent branch, or counting attempts against a task that will never run.

It is documented as guard 1c and it is its own function rather than another branch inside `checkTriage`: it
carries its own `GUARD_BLOCK_REASON` and its own message naming the offending file, which is precisely the
shape `checkSecurityPathOnLocal` has.

The guard applies on BOTH lanes. The hard list is refused on both lanes at close, so there is no lane on which
declaring one of those files is admissible.

### 5. The close: three outcomes from one pass over the changed files

`checkScope` keeps its signature and gains one field in its result:

```
{ ok: boolean; violatingFiles: string[]; humanReviewFiles: string[] }
```

Order of evaluation matters and is asserted by tests, because the patterns overlap as substrings:

1. the mirror output prefix (`packages/cli/src/templates/`) → violation, both lanes;
2. the HARD list, paths and the basename (plus, on the local lane, its extra entries and the security
   patterns) → violation;
3. the SOFT list → `humanReviewFiles` on the frontier lane; on the local lane, subject to
   the declared-files allowlist (Decision 6).

`packages/cli/src/templates/monorepo/scripts/backlog/close.ts` matches BOTH `packages/cli/` (soft) and the
mirror prefix. The mirror prefix must therefore be tested first, or a hand-written mirror edit would silently
become a marked PR instead of a violation — and the existing spec scenario "A hand-written mirror edit is still
a scope violation" would break. This is not a new list in spirit: `MIRROR_OUTPUT_PREFIX` already exists in
`close.ts` for `runMirrorRegen`, and the scope check starts reading the same constant.

### 6. The local lane: extras unchanged, and a soft path there must still be DECLARED

Written down explicitly, because this is the interaction most likely to be misread later.

`LOCAL_FORBIDDEN_PATHS` becomes `[...SLOT_EXECUTED_PATHS, '.claude/', 'scripts/', '.git/']` — the extras are
byte-for-byte the ones it has today, and the local lane's undeclared-file check is untouched. The consequences,
each of them deliberate:

- **A soft path is NOT automatically admissible on the local lane.** The undeclared-file rule applies first: a
  local attempt that touches a soft-list file the task never declared fails as undeclared, exactly as it would
  for any other file. Declaration is necessary; it was never sufficient, and it still is not for the hard list.
- `scripts/backlog/` stays refused on the local lane even when declared, because the wider `scripts/` extra
  still catches it. Nothing about that entry changes.
- `packages/cli/` becomes admissible on the local lane WHEN DECLARED (no extra covers it), and such an
  attempt marks its pull request exactly like a frontier one. This is a real behavioural change on the local
  lane, stated here rather than discovered later. It is consistent with the criterion — the generator is
  never invoked by the close — and a `tier:minor` executor still has to have declared it, and a person still
  reads the PR.
- The `CLAUDE.md` basename does NOT become admissible here, and it does not become admissible on the frontier
  lane either: it is on the HARD list as `SLOT_EXECUTED_BASENAMES` (Decision 7), refused on both lanes and
  blocked in the queue by guard 1c. The local lane therefore needs no basename extra of its own — the
  round-2 shape has ONE basename list, and no list derived from another.

The pre-dispatch guard does NOT extend to the local extras (see Non-Goals): a `lane:local` task declaring
`scripts/foo.ts` is still discovered at close. Fixing that is a strictly wider guard than the one T-31 settled
on, and the pairing makes it rare — the local lane takes `tier:minor` product fixes only. Recorded as a
follow-up, not built here.

### 7. `CLAUDE.md` is HARD on both lanes

`CLAUDE.md` is read inside the slot on BOTH lanes — the harness reads the instruction file of the project
directory it runs in. WHO reads it differs by lane, and the first pass of this change made the classification
turn on that difference: soft on the frontier lane (marked), refused on the local one. Round 2 replaced that
with one rule on both lanes, because the premise the frontier half rested on ("the attempt is over, and the
slot is hard-reset") was measured false. Both processes below still read it; what changed is that there is now
a THIRD reader nobody had listed — the next attempt's executor.

**Measured, not assumed:**

| Process | Lane | `cwd` | Reads `CLAUDE.md`? | Why |
| --- | --- | --- | --- | --- |
| the EXECUTOR | local | the slot | **No** | launched with `--bare` (`buildLaunch`'s local branch, `launch.ts`), and `claude --help` lists `CLAUDE.md` auto-discovery among exactly what `--bare` skips |
| the EXECUTOR | frontier | the slot | Yes | full harness, no `--bare` |
| the close's AI REVIEWER | local only | the slot | **Yes** | `buildReviewerCommand` (`reviewer.ts`) emits `-p`, `--setting-sources user`, `--strict-mcp-config`, `--disable-slash-commands`, `--permission-mode`, `--max-turns`, `--allowedTools`, `--disallowedTools`, `--model` — and no `--bare`. It cannot take one: under `--bare` "Anthropic auth is strictly `ANTHROPIC_API_KEY` or `apiKeyHelper` via `--settings`", and `reviewerEnv()` strips every `ANTHROPIC_*` key, so a `--bare` reviewer has no credential and fails closed. `--setting-sources user` keeps the project SETTINGS out; it says nothing about instruction-file discovery. |

| the NEXT attempt's EXECUTOR | either | the slot | **Yes** | after a failed close, `saveWipAndPush` (`dispatch.ts`) commits and pushes the whole slot tree to `task/<id>`; the retry's `resolveBranch` returns `base: 'existing'` and `prepareSlot` runs `checkout -B task/<id> origin/task/<id>` (both `slots.ts`), restoring it. And the failure plan has no `open-pr` step (`planClose`, `close.ts`), so no pull request was marked. |

So the two reasons to refuse it, either of which is sufficient:

- **The local lane's own judge reads it.** The executor would be authoring the instructions of the judge that
  reviews it, inside the same attempt: `dispatch.ts`'s `reviewer` runner spawns `claude` with
  `cwd = slotPath(task.id)`, in the slot the executor has just been writing to. Not self-instruction a person
  later reads; an unattended, weak-model executor writing its own examiner's brief.
- **On EITHER lane, the next attempt reads it.** The third row above is the channel. It exists only on the
  FAILURE path, which is precisely the path with no pull request and therefore no mark — so marking this file
  would have been a control that fires exactly when it is not needed and is absent exactly when it is.

The frontier half of the old asymmetry ("the executor reads it and then the attempt is over") was the only
argument for softening it, and the third row is its refutation. Keeping it hard costs almost nothing measured:
it was ONE of the 43 board hits (recounted 2026-09-09, round 3), against 30 for `scripts/backlog/` and 10
for `packages/cli/`.

Mechanically it is `SLOT_EXECUTED_BASENAMES` in `guards.ts`, applied by BOTH branches of `checkScope` (as the
pre-split `FORBIDDEN_BASENAMES` was) and by guard 1c, which blocks a task that DECLARES it before a slot is
spent. Nothing else stops it: the lane settings allow `Write(./**)` with no `CLAUDE.md` deny, and no path
pattern reaches it (`.claude/` is not a substring of `claude.md`).

Guard 1c's basename half has no directory-containment direction — `- frontend/` cannot be resolved to
`frontend/CLAUDE.md` without reading the filesystem, and `guards.ts` is pure. Such a declaration is still
refused at close, where the real diff names the file.

### 8. The PR mark: one unfailable half, two best-effort halves

The verdict comes from `checkScope` (step `scope-check`) and is carried to the `openPr` runner. It is NOT
recomputed at PR time: by then `runMirrorRegen` has written files under `packages/cli/src/templates/`, so a
recomputation would match `packages/cli/` and mark EVERY attempt that touched any mirrored root — a mark that
fires always says nothing. Mechanically: the `scopeCheck` runner in `dispatch.ts` returns the richer result
(the precedent is `mirrorRegen`, whose runner already returns a `MirrorRegenResult`) and stores the files in a
variable the `openPr` closure reads. No new plan step and no change to `planClose`'s ordering.

FOUR halves, deliberately unequal — and exactly ONE of them cannot fail. Round 2 added the reuse-branch
body and left the heading saying "three", which is the count `proposal.md` and `README.md` inherited:

| Mark | When | Can it fail? |
| --- | --- | --- |
| A section in the PR body naming the soft-list files | part of `gh pr create` | No — it is one argv with the body the PR is created with |
| The same section, on a REUSED pull request | `gh pr edit --body`, after the push updated it | Yes → recorded |
| `--add-label harness-review` | `gh pr edit`, after the PR exists | Yes → recorded |
| `--add-reviewer <handle>` | `gh pr edit`, after the PR exists | Yes → recorded |

The reuse branch is why the body needs a second application at all. A retry pushes to the same branch and
REUSES the pull request already open on it, so `gh pr create` — the call that carries the unfailable half —
never runs. The reachable shape is ordinary: attempt 1 is green with no soft-list file and opens the PR;
attempt 2 touches `packages/cli/**` and reuses it. Without the `--body` edit the reused body would name no
soft-list file at all and the whole mark would rest on the two halves this table allows to fail — whose
failures reach nothing but the run log.

**That rewrite must not recompose the body, and round 2 corrected it.** `gh pr edit --body` is a full
REPLACEMENT, and the pull requests this path touches are by construction the ones a person was asked to read
and annotate — the retry reuses the same branch, so the second attempt's rewrite lands on a body a reviewer may
already have added notes to. "The body is a deterministic function of the task" holds for the
dispatcher-authored half and is false for every word a human added, and a mark that destroys the review it asks
for is worse than no mark. So the reuse path READS the current body (`readPrBody`) and replaces only its own
delimited section (`upsertHumanReviewSection`, between `<!-- dispatcher:human-review:start -->` and its `end`
marker, which `composePrBody` emits on the create path too). A body that cannot be READ is not written at all:
the skip is recorded, like every other best-effort half — with no idea what is there, overwriting is the one
unrecoverable move.

The file list any mark renders is CAPPED on TWO budgets, with a count of what was dropped: the entry count
(`MAX_MARKED_FILES`) and the total characters (`MAX_MARKED_LIST_CHARS`, each path itself bounded by
`MAX_MARKED_PATH_CHARS`). It is derived from the attempt's own diff, so a wide refactor under `packages/cli/`
produces hundreds of entries spliced into a public body and into the `gh` argv — the same unbounded splice T-8
point 13 fixed for the worker-authored notes section immediately above it with `sanitizeCommentBody`. Round 3
added the length budget: the count alone bounds how MANY entries appear and says nothing about their size.

That length budget does NOT keep the `Blocked` comment's actionable line alive, and round 3's justification
claimed it did. Measured (round 4): 40 soft paths of ~60 chars fill the 2000-char list budget, a 1900-char
worker report fills most of the rest, and the comment came to exactly `MAX_COMMENT_CHARS` with `whatToDo` cut
off — a list budget that is half the comment budget and knows nothing about what the rest of the comment
already used cannot bound the total. `formatBlockComment` therefore composes under an explicit priority: the
reason, the pointers and `whatToDo` are never budgeted; the two leftover lines are capped against the room
those leave; the worker's report is capped against what remains, since it is the longest part and survives in
full in the `run.log` the comment names two lines above. The two caps stay the ceiling wherever there is no
comment budget to measure against — the pull-request body and the `gh` argv.

And each path is RENDERED, not spliced verbatim (`renderMarkedPath`): the paths arrive byte-for-byte from
`git diff -z`, which is the whole point of that flag, so `<`/`>` are escaped and control characters become
`?`. Measured (round 3): a file whose name spells the section's own end marker put a SECOND end marker inside
the list, so `upsertHumanReviewSection`'s `indexOf` landed mid-list and the next rewrite sliced at the wrong
offset — destroying exactly the human text the delimited section exists to preserve. ONE rendering serves both
channels, decided rather than left implicit (round 4): the escapes render back as `<`/`>` on GitHub and appear
literally (`&lt;`) in a `Blocked` comment read through `backlog task view --plain`, and a second channel-aware
renderer would mean two code paths over worker-supplied bytes for a cosmetic gain — the escaped spelling still
identifies the file.

A malformed or REPEATED marker arrangement is resolved deterministically rather than falling through to the
append branch, which accumulated a second section on every retry. Round 3 replaced from the first START to the
LAST end marker, which round 4 measured swallowing everything between TWO full pairs — a person's note
included, on exactly the bodies this fix exists to repair, since the pre-round-3 code appended a second section
on every retry and open pull requests already hold that shape. The body is now walked once: every full pair is
dropped, a trailing START with no end marker is a truncated section and dropped to the end of the body, a stray
end marker is removed, the new section is written where the FIRST pair was, and every byte between the regions
is kept. The result holds exactly one well-ordered pair, which makes the next rewrite the ordinary case.

The label is applied with a SEPARATE `gh pr edit` rather than as `gh pr create --label`, because a label the
repository does not have makes `gh pr create` fail outright — and losing the pull request over a marking
concern would turn a green attempt into a blocked task with a WIP commit. The two `gh pr edit` calls are also
separate from each other: a rejected reviewer must not take the label down with it.

**The reviewer's failure mode is the expected case, not the exception.** `gh pr create --reviewer <self>` (and
the equivalent edit) fails when the reviewer is the pull request's own author, and the dispatcher opens its
PRs as the same account. So the handle is OPTIONAL configuration (`harnessReviewer` in `lanes.json`), it ships
UNSET, and the absence is itself recorded once — `PR marcada con harness-review; sin revisor configurado`. When
a second account exists, setting the field is a one-line change and its failure path is already tested.

**A FAILED close has no pull request to mark at all**, and that path needs its own record (Decision 1's
mechanism (2)): `planClose`'s failure plan is `save-work` then `block`, with no `open-pr` step. So
`executeClose` carries the scope check's `humanReviewFiles` into `BlockDetails`, and `formatBlockComment` names
them in the `Blocked` comment — the same capped list shape, in the one channel that path does reach.

The label `harness-review` does not exist in the repository yet (measured: only the nine defaults). It is
created once with `gh label create`. Until then the label call is recorded as failing and the body section
carries the mark alone — which is the behaviour the design wants anyway, and the reason the body section is the
half that cannot fail.

### 9. Test strategy and runner

Runner: **`pnpm test:backlog`** (`node --import tsx --test "scripts/backlog/**/*.test.ts"`). TDD is mandatory
for every code step in `tasks.md`: the failing test comes first, is seen failing, and only then the
implementation.

The change is unusually well suited to it — every piece is a pure function:

- `checkDeclaredSlotExecutedPath` through `evaluateGuards` in `guards.test.ts`, including the evaluation-order
  tests that already exist there (guard 1 outranks it; it outranks the free-slot wait).
- `checkScope` in `close.test.ts`: hard hit, soft hit, mixed, mirror-prefix precedence, local-lane undeclared,
  local-lane extras.
- `buildPrCreateArgs` / `composePrBody` / `buildPrLabelArgs` / `buildPrReviewerArgs` in `close.test.ts`, pure
  argv and body assertions.
- The best-effort behaviour of the two `gh` calls in `dispatch.test.ts`, with injected runners that throw.

A test that would pass whether or not the logic is there is a defect to fix, not a box to tick: each new test
must fail if its rule is deleted, and the tasks call that out where it is easiest to get wrong (a
"records the failure" test that never asserts the record).

## Risks / Trade-offs

- **A task's `Test command:` is arbitrary code that runs in the slot** → NOT mitigated, and not hidden.
  `resolveTestCommand` bounds the SHAPE of the line (`pnpm`, an allowlisted script, a `--filter` or `--dir`
  value that cannot smuggle a flag), not what the script it names does. Every dispatched task has this property
  today and keeps it after this change. It is the single largest remaining hole in the slot's isolation and it
  belongs to its own task. It is also the mechanism that makes "a soft-list file is inert" untrue (Decision 1,
  mechanism (1)): admitting a `scripts/backlog/` diff at `scope-check` is what lets the triad run
  `test:backlog` over the SLOT's copy of those very files.
- **A soft-list edit survives a failed attempt** → recorded, not closed (Decision 1, mechanism (2)). The WIP
  push and the retry's `checkout -B` are the design (they are what makes a retry resumable); what this change
  adds is the `Blocked` comment naming the soft-list files on that path — on BOTH failure shapes, the
  session-level one included, which is the common one and which round 3 measured recording nothing — and
  keeping an INSTRUCTION file off the soft list entirely.
- **The queue guard reads declarations, and a frontier task may declare nothing** → the close's hard-list check
  over the real diff remains the enforcing gate on both lanes. The guard saves workers; it is not the security
  boundary, and the spec says so.
- **`packages/cli/` becoming soft means a dispatched worker can now change the generator** → this is the
  intended widening (10 of the 43 measured hits), bounded by three things: the mirror output stays refused, the
  close regenerates the mirror itself so the drift gate cannot be gamed by hand, and the PR is marked for a
  human who must read a generator diff before merging.
- **A marked PR is only as good as the person reading it** → the mark is a routing signal, not a control. What
  makes it safe is that the close never merges: `gh pr create` is the last thing the dispatcher does with a
  pull request, and there is no auto-merge anywhere in `close.ts`.
- **The lists move file, so every reference in prose can go stale** → the doc updates are tasks in this change,
  not a follow-up: `scripts/backlog/README.md` (eleven passages), `.claude/skills/catalyst-backlog/SKILL.md`
  §1, and the doc comments in `launch.ts` and `close.ts` that name the old constants.
- **The mirror drifts if the packager is not re-run** → `scripts/backlog/**` and `.claude/**` are both mirrored;
  the regeneration task runs `node scripts/packager/monorepo.mjs` and the mirror is NEVER edited by hand. CI's
  `cli-template-drift-check` fails the PR otherwise.

## Migration Plan

None needed beyond the change itself: the lists are read at run time by a process that is restarted on every
dispatch, there is no persisted state to migrate, and a task already `Queued` is simply evaluated by the new
guard on the next reconciler pass. The one repository-level step is creating the `harness-review` label once,
which is idempotent and independent of the code.

Rollback is a revert: the split is additive in shape (one list becomes two plus a marking path), and no data or
board state encodes it.
