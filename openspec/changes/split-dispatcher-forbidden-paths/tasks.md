**TDD is mandatory for every code task below.** Each one is a red → green pair: write the FAILING test first,
run it, SEE it fail, and only then write the implementation. Test runner for every step:
**`pnpm test:backlog`** (`node --import tsx --test "scripts/backlog/**/*.test.ts"`). Do not run the whole
repository suite; this change lives entirely under `scripts/backlog/`.

A test that passes whether or not the logic exists is a defect, not a tick. For each new test, ask: *would this
fail if I deleted the rule it covers?* If not, rewrite it.

## 1. Move the path criteria into `guards.ts`

- [x] 1.1 RED — in `guards.test.ts`, assert that `guards.js` exports `SLOT_EXECUTED_PATHS` (the nine hard
      entries of `design.md` Decision 1 — eleven after tasks 10.2 and 10.3 added the two the backward
      enumeration found), `HUMAN_REVIEW_PATHS` (`scripts/backlog/`, `packages/cli/`),
      `HUMAN_REVIEW_BASENAMES` (`CLAUDE.md`) and `LOCAL_FORBIDDEN_PATHS` (the hard list plus `.claude/`,
      `scripts/`, `.git/` — the extras byte-for-byte as they are today). Run `pnpm test:backlog` and see it
      fail because those exports do not exist. **Superseded by 11.1**: `HUMAN_REVIEW_BASENAMES` and
      `LOCAL_FORBIDDEN_BASENAMES` no longer exist — `CLAUDE.md` is hard on both lanes, as
      `SLOT_EXECUTED_BASENAMES`.
- [x] 1.2 GREEN — move `FORBIDDEN_PATHS`, `FORBIDDEN_BASENAMES`, `LOCAL_FORBIDDEN_PATHS` and the shared
      matcher out of `close.ts` into `guards.ts`, splitting the first list into the hard and soft lists under
      the new names. Carry the existing doc comments over and rewrite them around the criterion of `design.md`
      Decision 1 ("does this file execute inside the slot during the attempt or the close?"), keeping every
      per-entry justification that is still true and replacing the `scripts/backlog/` one with the measurement
      that demoted it. `close.ts` imports the lists from `./guards.js`. Verify with `pnpm test:backlog` green.
- [x] 1.3 Verify there is no import cycle: `grep -n "from './close.js'" scripts/backlog/guards.ts` returns
      nothing, and `pnpm test:backlog` still passes. The old names `FORBIDDEN_PATHS` / `FORBIDDEN_BASENAMES`
      must not survive as aliases — `grep -rn "FORBIDDEN_PATHS\|FORBIDDEN_BASENAMES" scripts/backlog/` returns
      only prose that task 6 rewrites.

## 2. Guard 1c — block a declared hard-list path in the queue

- [x] 2.1 RED — in `guards.test.ts`, add tests over `evaluateGuards`: a task declaring a hard-list file blocks
      with reason `slot-executed-path` and a comment NAMING that file; the same task on `lane:local` blocks
      identically; a task declaring only soft-list files launches; a task with no declared files at all is not
      blocked by this guard; and two ordering tests — a task with missing triage AND a declared hard path
      reports the triage cause, while a task with a declared hard path and no free slot reports the block, not
      the wait. Run `pnpm test:backlog` and see them fail.
- [x] 2.2 GREEN — add `GUARD_BLOCK_REASON.SLOT_EXECUTED_PATH`, its Spanish comment builder (naming the
      offending file and pointing at an interactive session), and `checkDeclaredSlotExecutedPath(task)` modeled
      on `checkSecurityPathOnLocal`; wire it into `evaluateGuards` immediately after `checkTriage` and before
      `checkPermissionComposition`, with a doc comment stating why that position (`design.md` Decision 4).
      Verify with `pnpm test:backlog` green, including the pre-existing evaluation-order tests.
- [x] 2.3 Correct `guards.ts`'s file header, which still says "the eight dispatch guards", to the guard set as
      it now stands. Verify by reading the header against the chain in `evaluateGuards` — they must enumerate
      the same guards in the same order.

## 3. The close's scope check: hard refuses, soft marks

- [x] 3.1 RED — in `close.test.ts`, add tests over `checkScope` for the six scenarios of the delta spec's
      "Forbidden paths are split by whether the file executes in the slot": a frontier diff with a hard file
      fails; a frontier diff with only soft files passes and reports them in `humanReviewFiles`; a mixed diff
      fails naming the hard file and does not soften; a file under the mirror output prefix fails even though
      `packages/cli/` is soft (precedence test — use a real mirror path such as
      `packages/cli/src/templates/monorepo/scripts/backlog/close.ts`, which matches both patterns); a local
      diff with an undeclared soft file fails as undeclared; a local diff under `scripts/`, `.claude/` or
      `.git/` still fails whether or not it was declared. Run `pnpm test:backlog` and see them fail.
- [x] 3.2 GREEN — extend `ScopeCheckResult` with `humanReviewFiles` and rewrite `checkScope` to evaluate in the
      order of `design.md` Decision 5 (mirror prefix → hard list → soft list), reusing the existing
      `MIRROR_OUTPUT_PREFIX` constant for the first test and leaving the local lane's declared-files check
      untouched. Verify with `pnpm test:backlog` green, and confirm the pre-existing scope-check tests still
      pass unchanged in meaning (a renamed constant is fine; a relaxed assertion is not).

## 4. Marking the pull request for human review

- [x] 4.1 RED — in `close.test.ts`, add tests: `composePrBody` / `buildPrCreateArgs` emit a review section
      naming the soft-list files when given some, and emit nothing extra when given none; `buildPrLabelArgs`
      and `buildPrReviewerArgs` produce the exact `gh pr edit` argv (label `harness-review`; reviewer handle),
      each as its own invocation. Run `pnpm test:backlog` and see them fail.
- [x] 4.2 GREEN — implement those four pure functions in `close.ts` (`HARNESS_REVIEW_LABEL`, the body section,
      the two argv builders). Verify with `pnpm test:backlog` green.
- [x] 4.3 RED — in `dispatch.test.ts`, add tests over the close runners: with soft-list files reported by
      `scopeCheck`, `openPr` applies the label and (when configured) the reviewer AFTER the pull request
      exists; a `gh pr edit` that THROWS leaves `openPr` returning `ok: true` with its compare URL and writes
      the reason to the attempt log; a rejected reviewer does not prevent the label; an unset `harnessReviewer`
      is recorded once and attempts no reviewer call; with no soft-list files, neither `gh pr edit` runs at
      all; and the reused-PR branch of `openPr` applies the same mark. Assert on the RECORD, not only on the
      absence of a throw. Run `pnpm test:backlog` and see them fail.
- [x] 4.4 GREEN — in `dispatch.ts`, have the `scopeCheck` runner return the richer scope result and store the
      soft-list files where the `openPr` closure reads them (never recomputed at PR time — `design.md`
      Decision 8), and apply the two best-effort `gh pr edit` calls on BOTH branches of `openPr`, each wrapped
      so its failure is logged with `describeExecFailure` and never propagated. Verify with
      `pnpm test:backlog` green, and check `contract.test.ts` still passes (it pins the runner contract).
- [x] 4.5 RED then GREEN — in `launch.test.ts`, assert `loadLaneConfig` accepts an optional top-level
      `harnessReviewer` string and yields `undefined` when it is absent (see it fail), then implement it in
      `launch.ts` — shipped UNSET, per `design.md` Decision 8. **Restated to what was actually done**: the
      original wording also said "document the field in `lanes.json`", which `lanes.json` cannot carry — it
      is JSON, so it holds no comment, and the field ships ABSENT, so there is no key to document either.
      The documentation landed where a reader looks for it: `scripts/backlog/README.md`'s lane-config
      section and the JSDoc on `LanesConfig.harnessReviewer` / `asOptionalGitHubHandle` in `launch.ts`.
      `lanes.json` is deliberately unchanged. Verify with `pnpm test:backlog` green.

## 5. One-time repository setup

- [x] 5.1 Create the GitHub label once from the main checkout:
      `gh label create harness-review --description "PR de un dispatch que tocó rutas de la lista blanda; requiere lectura humana" --color D93F0B`.
      Verify with `gh label list | grep harness-review`. If it already exists, `gh` says so and nothing is
      needed — the step is idempotent by inspection, not by force.

## 6. Documentation — no doc may keep describing a single list

- [x] 6.1 Rewrite the eleven passages in `scripts/backlog/README.md` that describe one forbidden list (lines
      ~25, 260, 282, 444, 584, 626, 647, 649, 836, 855, 1346) into the two lists plus the mirror output, with
      the criterion stated once and referenced from the rest. Describe the PRESENT state — no "antes/ahora"
      narrative. Verify with `grep -n "FORBIDDEN_PATHS" scripts/backlog/README.md` returning nothing that
      still implies a single list.
- [x] 6.2 Update `.claude/skills/catalyst-backlog/SKILL.md` §1: the "not dispatchable" paragraph currently
      tells task authors that `packages/cli/` and `scripts/backlog/` cannot be dispatched. It must state the
      hard list (blocked in the QUEUE by guard 1c, with the reason a person will see), the soft list (admitted,
      PR marked `harness-review`), and the local-lane rule that a soft path must still be DECLARED. §10
      ("Releasing a `Blocked` task") names block causes by their reason and must gain the new one: a
      `slot-executed-path` block asks for one concrete action — take the hard-list file out of
      `Files to touch:` and do that part of the work in an interactive session — then re-queue. Verify by
      re-reading §1 and §10 against `design.md` Decisions 1, 4 and 6.
- [x] 6.3 Update the doc comments that name the old constants from outside their new home: `launch.ts:690` and
      any `close.ts` comment still describing the list it no longer owns. Verify with
      `grep -rn "FORBIDDEN" scripts/backlog/*.ts` returning only the new names.
- [x] 6.4 Because §6.2 edited a `SKILL.md`, run the `catalyst-update-skill-registry` skill
      (`.claude/skills/catalyst-update-skill-registry/SKILL.md`) to regenerate `.claude/skills/REGISTRY.md`.
      Verify with `git diff --stat .claude/skills/REGISTRY.md` — an unchanged registry is a valid outcome, a
      hand-edited one is not.

## 7. CLI scaffold mirror

- [x] 7.1 Regenerate the mirror with `node scripts/packager/monorepo.mjs` — NEVER by hand. Both mirrored roots
      this change touched are affected (`scripts/backlog/**` and `.claude/**`). Verify with `git status` that
      the only files under `packages/cli/src/templates/` are mirror output matching the sources just edited,
      and that no other template directory moved.

## 8. Verification gates

- [x] 8.1 Full scoped suite: `pnpm test:backlog` green — paste the counts as evidence, not a claim.
      **Restated to the verifiable claim**: the original wording also promised "Prettier and the barrels
      lint clean over the diff", and neither is checkable over THIS diff. `prettier` is not resolvable from
      this worktree root (it is a workspace dependency, not a root one) and `scripts/` sits outside
      `PRETTIER_WORKSPACES` by project convention — running it there would reformat ~1700 lines that are
      not this change's. `hr:lint-barrels` governs `backend/src/@api|@app|@bridges|@aurora` and the frontend
      admin apps; this diff touches none of them, and a repo-wide run reports only pre-existing findings
      elsewhere. So the evidence for this task is the suite count alone.
- [x] 8.2 SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a READ-ONLY verifier
      (Read/Grep/Glob plus Bash for `pnpm test:backlog`). Walk EVERY requirement and scenario in
      `specs/backlog-task-dispatcher/spec.md` and classify each as implemented, partial or missing, citing
      `file:line` and the covering test. Checked boxes above are self-reported and are NOT evidence. Any
      partial or missing requirement goes back to implementation BEFORE task 8.3. **Ran; four gaps
      reported and all four applied in section 10.**
- [x] 8.3 `/security-review` in FRESH context over the change's diff. It fires because this change RELAXES what
      an unattended worker may write inside a slot: it is the harness's own permission surface, sitting beside
      the lane settings as the second mechanism. The review must specifically answer whether any file moved to
      the soft list can influence the attempt or the close after all, and whether the mirror-prefix precedence
      holds for every overlapping pattern. Fix confirmed findings before task 8.4. **Ran; both questions came
      back with a defect — `CLAUDE.md` DOES influence the local lane's close, and the mirror-prefix
      precedence does NOT hold for a quoted path. Six findings, all applied in section 10.**
- [ ] 8.4 `/code-review` in FRESH context over the whole diff, judging TEST QUALITY as well as defects: for
      each new test, would it FAIL if the logic it covers were broken? **Deliberate deviation, recorded:** the
      task is `tier:complex`, whose default gate is `judgment-day`; the user settled on a single `/code-review`
      pass for this change as proportionate to a diff that is one module wide and entirely pure functions.
      This is a decision, not an omission.
- [ ] 8.5 Open the PR to `main` from the working branch, after 8.1-8.4 are green and their findings fixed.
      Conventional Commits, no AI attribution in the commit message.

## 9. Follow-ups recorded, NOT built here

- [x] 9.1 Create a Backlog task for the local lane's pre-dispatch gap: guard 1c checks the HARD list only, so a
      `lane:local` task declaring a file that only `LOCAL_FORBIDDEN_PATHS` refuses (`scripts/`, `.claude/`,
      `.git/`) is still discovered at close (`design.md` Decision 6, Non-Goals).
- [x] 9.2 Create a Backlog task for the `Test command:` hole — a task's declared line is arbitrary code the
      close runs inside the slot, bounded in shape by `resolveTestCommand` but not in effect
      (`design.md` Risks). Unchanged by this work, and the largest remaining hole in the slot's isolation.


## 10. Review findings applied (tasks 8.2 and 8.3)

Every item below is red → green like the rest: the failing test first, then the fix. Runner unchanged.

- [x] 10.1 BLOCKING — `CLAUDE.md` stays refused at close on the LOCAL lane. **Superseded by 11.1**: it is
      refused on BOTH lanes now, and the lists this item introduced were replaced by one hard basename list. The split moved it to
      `HUMAN_REVIEW_BASENAMES` and the local branch of `checkScope` stopped checking any basename at all,
      while `buildReviewerCommand` (`reviewer.ts:87-109`) spawns the local lane's AI reviewer from inside
      the slot with no `--bare` — the only flag that disables `CLAUDE.md` auto-discovery. Added
      `LOCAL_FORBIDDEN_BASENAMES` beside `LOCAL_FORBIDDEN_PATHS` and applied it in `checkScope`'s local
      branch; `design.md` Decision 7 rewritten around the measured asymmetry (frontier executor reads it and
      finishes; local executor runs `--bare` and never reads it; local REVIEWER does).
- [x] 10.2 BLOCKING — `scripts/packager/` joins the hard list. The close's `mirrorRegen` runs
      `node scripts/packager/publish.mjs` with `cwd` = the slot, and that script globs `monorepo.mjs`,
      `backend/*.mjs` and `frontend/*.mjs` inside its OWN directory (`import.meta.url`, so the slot's copy)
      and spawns each match with the dispatcher's inherited environment. Doc comment states that mechanism.
- [x] 10.3 BLOCKING — the criterion applied BACKWARD, recorded in `design.md` Decision 1: an ordered
      enumeration of everything the dispatch and the close execute or read from inside the slot (fourteen rows
      as written here; fifteen after round 2 added the retry's restore, sixteen after round 3 added the
      executor's own system prompt — the count lives in the table, not in this sentence), certified
      against the hard list. It found a SECOND unlisted entry — `scripts/harness-rules/`, run as
      `tsx scripts/harness-rules/lint-barrels.ts` by the triad's barrels lint — now hard too, and four gaps
      recorded by name with their reasons: the slot's own `.git/` directory (its hooks run, but no
      `diff`/`status` output ever reports a path inside it, so a list entry could not be enforced),
      `.claude/` read as INSTRUCTIONS on the frontier lane, the declared `Test command:` (with the config
      files the executed tools read), and `.github/workflows/cli-template-drift-check.yml` (parsed from the
      slot, but a worker can only cost itself the attempt with it — no privilege to gain).
- [x] 10.4 SHOULD-FIX — the mark's body half now applies on the PR-REUSE branch too. **Amended by 11.2**: it
      no longer recomposes the body; it edits only its own delimited section, so human text survives.
      (`buildPrBodyArgs` + `composePrBody` from the board text re-read there), best-effort and recorded like
      the other two. The over-claiming test that asserted only the label and reviewer argv now asserts the
      body, and two more cover the failure path and the no-soft-file case.
- [x] 10.5 SHOULD-FIX — `collectChangedFiles` asks for verbatim paths. **Superseded by 11.6**: `-z` replaced
      `core.quotepath=false`, which covered only the non-ASCII half of the class.
      (`-c core.quotepath=false`). `--name-only` takes no `-z`, and `core.quotepath` is on by default, so a
      path with one non-ASCII byte came back quoted and C-escaped: it then missed `isMirrorOutput`'s
      anchored `startsWith` while still matching the unanchored soft `packages/cli/` pattern, inverting the
      mirror-first precedence on a retry.
- [x] 10.6 NOTE — guard 1c reads a DIRECTORY declaration as reaching the entries under it. **Amended by
      11.3**: the trailing slash is no longer required, and the bare-prefix test it claimed was inert.
      (`declarationReachesPathPattern`), so `- .claude/` no longer sails past it. Tests now exercise every
      hard entry, a case variant, three directory declarations, and the bare-prefix case that must NOT
      match.
- [x] 10.7 NOTE — `harnessReviewer` is validated for its SHAPE at load time
      (`asOptionalGitHubHandle`): a GitHub login or an `org/team-slug`. It becomes an argv token in
      `gh pr edit … --add-reviewer`, and `gh` reads a leading `-` as a flag.
- [x] 10.8 CONFORMITY — the untested scenario "the mirror regeneration does not mark the pull request by
      itself" now has a test that drives `scopeCheck → mirrorRegen → openPr` with a mirrored source root and
      a git fixture that only reports the regenerated mirror files AFTER the packager ran; it asserts no
      `gh pr edit` and no review section in the created body. Mutation-checked: recomputing the verdict at
      PR time makes it fail.
- [x] 10.9 CONFORMITY — the delta spec's MODIFIED requirement now calls the new guard **1c** and the
      permission-composition guard **1b**, which is what `design.md`, `tasks.md`, `GUARD_BLOCK_REASON` and
      `SKILL.md` all call them, with a sentence saying the labels are the code's own and not a running
      count. The trailing guards take the code's labels too (`2`, `3`, `4`, `4b`, `5`, `6`).
- [x] 10.10 CONFORMITY — the spec scenario "A local-lane refusal that predates the split still applies"
      named three extras and only `scripts/` was exercised. `.claude/` (through a path no hard entry
      reaches) and `.git/` are now tested directly, declared and undeclared, with the frontier-lane
      counterpart that proves they are a LANE rule.
- [x] 10.11 CONFORMITY — tasks 4.5 and 8.1 restated to what was actually done and what is actually
      verifiable (see their entries above).
- [x] 10.12 Documentation and mirror: `scripts/backlog/README.md` and
      `.claude/skills/catalyst-backlog/SKILL.md` updated for the local-lane `CLAUDE.md` rule, the two new
      hard entries, the directory-declaration match, the reviewer-handle validation, the reuse-branch body
      half and the `core.quotepath` flag; mirror regenerated with `node scripts/packager/monorepo.mjs`.

## 11. Round-2 review findings applied

Red → green like the rest; runner unchanged (`pnpm test:backlog`). Every test below was seen RED, and the
ones whose rule is easy to fake were mutation-checked (noted where so).

- [x] 11.1 CRITICAL — **the soft list's "inert during the attempt" certification was false, measured two
      ways.** *Its "every place that stated it now states the measurement instead" claim was itself FALSE:
      round 3 found three surviving certifications, one of them load-bearing, all three shipped in the
      mirror too. Corrected in 12.1 — read that item before trusting this one.* (a) A soft file DOES execute
      in the slot during the CLOSE: admitting the diff at `scope-check` unlocks the triad, whose last step
      spawns the task's declared `Test command:` with `cwd` = the slot and the dispatcher's inherited
      environment, and `ALLOWED_TEST_SCRIPT` admits `test:backlog` — a runner over `scripts/backlog/**`, the
      slot's copies. (b) A soft edit SURVIVES a failed attempt: the failure plan has NO `open-pr` step (so no
      mark of any kind is applied), `saveWipAndPush` pushes the whole slot tree to `task/<id>`, and the
      retry's `prepareSlot` runs `checkout -B task/<id> origin/task/<id>`, restoring it. Four parts applied:
      1. **`CLAUDE.md` back to HARD on both lanes.** `HUMAN_REVIEW_BASENAMES` and the derived
         `LOCAL_FORBIDDEN_BASENAMES` are gone, replaced by one `SLOT_EXECUTED_BASENAMES` applied on BOTH
         branches of `checkScope` (as the pre-split `FORBIDDEN_BASENAMES` was) and by guard 1c. It was 1 of
         the 43 measured hits (recounted in 12.8), so nothing of value is blocked, and mechanism (b) closes what would otherwise
         be a self-instruction channel with no mark anywhere on its path. The `frontend/claude.md` casing
         coverage is kept.
      2. **The failure path leaves a record.** `BlockDetails.humanReviewFiles`, carried by `executeClose`
         from the scope-check result and rendered by `formatBlockComment` — the existing block-comment
         channel, no new one. *Only half of the failure path, as round 3 measured: a plan that starts at
         `save-work` never runs the scope check, so the most common failures recorded nothing. Closed in
         12.2.*
      3. **`scripts/backlog/` and `packages/cli/` stay SOFT.** (a) is a pre-existing hole every task's
         `Test command:` already has; the certification changed, not the classification.
      4. **Docs and comments** rewritten around the measurement: `guards.ts`'s `HUMAN_REVIEW_PATHS` and
         `SLOT_EXECUTED_BASENAMES` doc comments, `design.md` decisions 1 and 7 (plus the enumeration's rows 2
         and 13, a new row 15 for the retry's restore, gap (b), Risks and Decision 5's order), `proposal.md`,
         `scripts/backlog/README.md`, `.claude/skills/catalyst-backlog/SKILL.md` §1 and §10, and the delta
         spec's requirements and scenarios.
- [x] 11.2 WARNING — **the reused PR's body no longer overwrites human text.** `applyHumanReviewBody` reads
      the current body (`readPrBody`) and edits only its own delimited section
      (`upsertHumanReviewSection`, between `<!-- dispatcher:human-review:start -->` and its `end` marker,
      which `composePrBody` emits on the create path too). A body that cannot be READ is not written at all —
      the skip is recorded. `design.md` decision 8's "safe because the body is a deterministic function of
      the task" is corrected: true of the dispatcher-authored half, false of any human addition.
- [x] 11.3 WARNING — **the directory-declaration match is no longer gated on a typed trailing slash.**
      `declarationReachesPathPattern` normalises the declaration to a directory prefix and matches on a
      SEGMENT boundary, so `- .claude` and `- scripts` block while `- package` (which prefixes
      `package.json` but names `package/`) does not. Mutation-checked: replacing the boundary with a raw
      `startsWith` turns the two bare-prefix tests red. `close.ts`'s `isDeclared` deliberately keeps
      requiring the literal slash — it decides whether a real changed file was AUTHORISED, so widening it
      there widens the local lane's allowlist, while widening it here only makes a refusal fire earlier.
      The inert bare-prefix test (input `packages/cli/src/generator.ts`, a prefix of nothing) was replaced.
- [x] 11.4 WARNING — `scripts/backlog/README.md` now records **four** deliberately unlisted mechanisms, not
      three: the `.claude/` instruction corners were the omitted one, and it is the one with a live
      self-instruction consequence — stated in full, including that mechanism (b) restores it for the next
      attempt.
- [x] 11.5 WARNING — `proposal.md` corrected: the hard list is ELEVEN entries plus the basename (it still
      listed nine, omitting the two directories the close spawns from inside the slot); the `lanes.json`
      claim is replaced by what was actually done; and `parseLanesConfig` — a function that exists nowhere —
      is now `loadLaneConfig`/`asOptionalGitHubHandle`, here and in task 4.5 above.
- [x] 11.6 WARNING — **the mirror-first precedence, both leaks.** `collectChangedFiles` asks the committed
      half with `-z` (measured: `--name-only` DOES accept it, contrary to the note this replaces), because
      `core.quotepath=false` governs only the non-ASCII half of the class and a path holding a `"`, a
      backslash or a newline still came back C-quoted. And `isMirrorOutput` lowercases both sides like every
      sibling matcher, so a casing variant of the mirror prefix no longer escapes into the soft branch. Both
      tested, the second with a frontier-lane input where nothing else refuses the path.
- [x] 11.7 SUGGESTION — the PR body's review section renders its soft-list MEMBERSHIP from
      `HUMAN_REVIEW_PATHS` instead of the hand-written "dispatcher, generador o `CLAUDE.md`" (already wrong
      after 11.1), and the file list is CAPPED at `MAX_MARKED_FILES` with a count of what it dropped — the
      same discipline `sanitizeCommentBody` carries for the worker-authored notes section beside it (T-8
      point 13). The block comment's list shares the cap.
- [x] 11.8 SUGGESTION — `LOCAL_FORBIDDEN_BASENAMES = [...HUMAN_REVIEW_BASENAMES]` is gone with 11.1: one
      basename list, derived from nothing. A test pins the list itself, and another asserts neither old name
      is exported any more.
- [x] 11.9 SUGGESTION — the stale "the other nine … four are exact files, six are directory prefixes" comment
      in `guards.test.ts` is replaced by wording that does not carry a count, since the loop is over the list
      itself and stays correct when an entry is added.
- [x] 11.10 Mirror regenerated with `node scripts/packager/monorepo.mjs`; `openspec validate
      split-dispatcher-forbidden-paths --strict` clean.
- [x] 11.11 Two round-2 follow-ups RECORDED, not built (created on the MAIN checkout's board, `To Do`,
      milestone `m-0`, `References: T-31`):
      - **T-37** — the frontier lane has no declared-files allowlist, so a worker can touch a soft-list path
        it never declared and be admitted-and-marked, where before the split it was refused. The option to
        evaluate (require declaration for soft paths on the frontier lane too) is recorded as an OPEN
        QUESTION: the user has not answered, and nothing was implemented.
      - **T-38** — `.claude/skills/catalyst-backlog/SKILL.md`'s headless-decomposition example shows a
        RELATIVE `tsx scripts/backlog/worker-edit.ts` path while `workerEditCommand`
        (`worker-edit.ts`) composes an ABSOLUTE main-checkout path, and that exact string is the
        worker's only Bash grant for the wrapper. Pre-existing, outside this change's scope.

## 12. Round-3 review findings applied

Red → green like the rest; runner unchanged (`pnpm test:backlog`). Suite: **1214/1214** (1199 before this
round; +15 tests). `openspec validate split-dispatcher-forbidden-paths --strict` clean; `tsc --noEmit
--strict` clean over the touched `scripts/backlog/*.ts` and their tests. Only what is listed here was
touched.

- [x] 12.1 CRITICAL — **three surviving FALSE certifications**, all three of which had also shipped in the
      byte-for-byte mirror. Task 11.1 claimed every place was fixed; it was not.
      1. `close.test.ts`'s `scripts/backlog/` scope-check block said the dispatcher's own sources "were
         measured INERT during the attempt (design.md decision 1's worked examples)" — design.md decision 1
         says the exact opposite. Rewritten to the real justification (nothing reads them as instructions,
         and the dispatcher runs from the MAIN checkout) plus both measured mechanisms.
      2. The same file's `.claude/hooks/` block said `CLAUDE.md` was "moved to the soft list (design.md
         decision 7)". Decision 7 is titled "`CLAUDE.md` is HARD on both lanes", `guards.ts`'s
         `SLOT_EXECUTED_BASENAMES` holds it, and `close.test.ts`'s own next block asserts it. Corrected.
      3. `launch.test.ts`'s `FRONTIER_ONLY_ALLOWANCES` justification — the LOAD-BEARING one, since it is
         the stated reason `Edit(scripts/**)`/`Write(scripts/**)` stay in that set — said a soft-list write
         to `scripts/backlog/` is kept "inert rather than dangerous" because no granted command executes
         `scripts/**`. Narrowed to what is true: nothing the WORKER is granted executes it, but the CLOSE
         does, through the task's own `Test command:`; what keeps the allowance proportionate is that the
         write is admitted-and-MARKED, never admitted silently.
      Re-verified by grepping the whole worktree (excluding `packages/core-back/dist/**`) for
      `inert`/`INERT` and "moved to the soft list": every remaining occurrence states the correction (soft
      does NOT mean inert) or quotes the false claim in order to refute it. Mirror regenerated, so the
      three fixes ship there too.
- [x] 12.2 BLOCKING — **a session-level failure recorded nothing.** `humanReviewFiles` was assigned only
      inside `executeClose`'s `case 'scope-check'`, and `entry.ts` builds a `save-work → block` plan for
      `needs-guidance`, a timeout, an exhausted budget and a crash — the most common non-green outcomes,
      none of which runs a mechanical step. So `formatBlockComment` named nothing, while `saveWipAndPush`
      still pushed the whole slot tree to `task/<id>` and the retry restored it. Three documents promised
      the record unconditionally (`SKILL.md`, `proposal.md`, `design.md` Risks). Fixed by COMPUTING the
      hits before diverting: a new narrow `CloseRunners.softListFiles` runner, implemented in `dispatch.ts`
      over `close.ts`'s new `collectSoftListFiles` (`collectChangedFiles` filtered by `HUMAN_REVIEW_PATHS`,
      no verdict attached — deliberately not `runScopeCheck`, which reports `[]` whenever the diff
      violates). Called ONLY on the plan that starts at `save-work`, before `saveWork` rewrites the tree; a
      throw is logged and recorded as "none found". Four tests: the probe's files reach `BlockDetails`; the
      probe runs before `saveWork`; a throwing probe still blocks with an empty list; and the probe does NOT
      run when a mechanical step failed (the recomputation `design.md` decision 8 forbids). Two
      `dispatch.test.ts` tests cover the runner itself (soft hits only, and no slot → no command).
- [x] 12.3 BLOCKING — **the PR body's delimited section was injectable and uncapped in length.** Paths
      arrive verbatim from `git diff -z`, so a file named with the literal END marker inside it put a second
      marker in the middle of the list: the first `indexOf(END)` then landed mid-list and the next rewrite
      sliced at the wrong offset, destroying the human text the section exists to preserve. Three fixes,
      each tested: (a) `renderMarkedPath` escapes `<`/`>` (so no rendered path can spell either marker) and
      turns control characters into `?` (so one changed file is one entry), with a per-path length bound;
      (b) `upsertHumanReviewSection` resolves a malformed pair deterministically instead of appending —
      replace to the LAST end marker, or to the end of a truncated section, and drop an end marker that
      precedes the first start — so the result always holds exactly one well-ordered pair and a retry can
      never accumulate a second section; (c) `capFileList` caps the total LENGTH as well as the count
      (`MAX_MARKED_LIST_CHARS`), which the sibling `Blocked` comment needed most: `sanitizeCommentBody`
      truncates at 4000 chars, so an uncapped list pushed `whatToDo` off the end. Mutation-checked: raising
      the char budget turns both length tests red.
- [x] 12.4 BLOCKING — **the executor's own system prompt was read from the SLOT.**
      `WORKER_SYSTEM_PROMPT_PATH` (now `WORKER_SYSTEM_PROMPT_FILE`, since it is a repo-relative file name
      and no longer the path handed over) was a RELATIVE path passed as `--append-system-prompt-file` to a
      process whose `cwd` is the slot, so
      the worker's brief was an instruction channel inside the tree the worker writes — and `--bare` does
      not close it, because the flag is explicit. The frontier lane already handed over an absolute path.
      `resolveWorkerSystemPromptPath(repoRoot)` now resolves it under the main checkout, asserted by a
      test. The row was added to `design.md`'s backward enumeration either way (row 2), since that
      enumeration is what the delta spec makes a SHALL and it had never covered the executor's own prompt.
- [x] 12.5 The README's only ordered enumeration of the dispatch guards omitted guard 1c — the headline new
      guard of this change — while `guards.ts` calls the set "the nine dispatch guards" and `evaluateGuards`
      evaluates `checkDeclaredSlotExecutedPath` SECOND. Added in its real position with its
      `slot-executed-path` reason.
- [x] 12.6 `guards.ts`'s module header said guard 1c and `checkScope` "both read" all four lists. They do
      not: guard 1c reads only the two HARD lists, and the soft list not blocking the queue is a
      load-bearing decision. The header now says which reader consults which list, and why.
- [x] 12.7 `design.md`'s round-2 evidence cited line numbers that had already rotted — the success plan, the
      failure plan (twice), `parseMirroredRoots`, `ALLOWED_TEST_SCRIPT`, `evaluateGuards` and
      `checkSecurityPathOnLocal` all pointed at unrelated code. Every citation in `design.md` and
      `proposal.md` now names a SYMBOL, and the two documents say so once at the top rather than repeating
      the reason. The stale `slots.ts:522-523` and `reviewer.ts:87-109` echoes in `guards.ts` and
      `close.test.ts` were symbol-anchored too.
- [x] 12.8 **The board measurement did not add up** (19 + 13 + 1 ≠ 34, and "the other seven never fired"
      contradicted `CLAUDE.md` firing). Recounted once against `.backlog/tasks/*.md` in the MAIN checkout,
      with the pre-split list plus the two entries this change added: of 36 tasks, **34 carry a
      `Files to touch:` line and 19 of those declare a listed path, for 43 hits** — `scripts/backlog/` 30,
      `packages/cli/` 10, `package.json` 1, `.backlog/` 1, `CLAUDE.md` 1 (by basename), and the other NINE
      path entries never fired. The board has GROWN since round 1's figures (this change's own follow-ups
      included), which is why the numbers moved. `proposal.md`, `guards.ts` and `design.md` (both places)
      now state the same recount with its date.
- [x] 12.9 `design.md`'s backward-enumeration table printed row 15 before row 14. Renumbered in order (and
      to sixteen rows, with 12.4's addition); `tasks.md` 10.3 no longer carries a count that goes stale —
      the count lives in the table.
- [x] 12.10 `README.md` contradicted itself on the PR mark ("part of `gh pr create`, so it cannot fail on
      its own", then "All three halves are best-effort"), and `proposal.md` listed three marks, omitting the
      reuse-branch `gh pr edit --body` that `design.md` decision 8, the delta spec and the README all treat
      as a fourth. Stated once, correctly, in all three: FOUR halves, of which exactly ONE (the body of a
      NEWLY created PR) cannot fail. `design.md`'s "Three marks" heading over a four-row table fixed too.
- [x] 12.11 The delta spec presented the `.git/` refusal as live coverage while `design.md` gap (a) says
      neither `git diff --name-only` nor `git status --porcelain` can report a path inside that directory,
      so it cannot fire. Resolved by SAYING so: `.git/` is out of the "local-lane refusal still applies"
      scenario and has its own scenario stating it is unreachable through the real diff sources; the tests
      that feed `.git/config` straight into `checkScope` are annotated as documenting intent (they pin the
      predicate against a silent drop; they are not evidence a write there is caught).
- [x] 12.12 `collectChangedFiles` asked git for `-z` output and then `trim()`ed every entry, silently
      rewriting exactly the paths that flag preserves — while the `status` half never trimmed, so the two
      halves disagreed about the same file. Trim dropped (the trailing NUL's empty field was all it was
      doing; `filter(Boolean)` already handles that), with a test pinning a path that has surrounding
      whitespace. Related: the fixtures that fed NEWLINE-separated output to the `-z` parser (six in
      `close.test.ts`, five in `dispatch.test.ts`) exercised ONE path containing a newline rather than the
      several their narrative claimed — all now NUL-separated. The one remaining `\n` fixture is
      deliberate: it feeds the `status` half a filename that really does contain a newline.
- [x] 12.13 `close.test.ts`'s frontier `.claude/skills/…SKILL.md` case asserted `ok: true` with no mark and
      no annotation, which reads as a settled decision that gap (b) is acceptable. Annotated as PINNING gap
      (b): present behaviour, recorded, not endorsed — and stating that closing the gap will turn the
      assertion red, and that this will be the fix landing rather than a regression.
- [x] 12.14 The failure path's file-list cap was untested — both block-comment tests passed two files, so
      `MAX_MARKED_FILES` and the dropped-count tail would have passed whether or not the cap applied there,
      on the one channel that path depends on entirely. Added the equivalent of the 120-file PR-body cap
      test, plus a length-cap test asserting the actionable line survives the splice.
- [x] 12.15 Mirror regenerated with `node scripts/packager/monorepo.mjs`; `openspec validate
      split-dispatcher-forbidden-paths --strict` clean.
- [x] 12.16 Delta spec updated for the behaviour changes above: the `Blocked`-comment requirement is now
      unconditional with the two failure shapes named (plus three scenarios — the session-level record, a
      probe that fails, and a hostile path name), the cap requirement covers total length as well as count
      and requires paths to be RENDERED, and the `.git/` scenario says what it actually covers.

## 13. Round-4 review findings applied

Red → green like the rest; runner unchanged (`pnpm test:backlog`). Suite: **1234/1234** (1214 before this
round; +20 tests). Every test added or changed here was MUTATION-CHECKED: the rule it covers was broken in
the source, the test was seen to go red, and the source was reverted. `openspec validate
split-dispatcher-forbidden-paths --strict` clean; `tsc --noEmit --strict` clean over `scripts/backlog/*.ts`
and their tests. Only what is listed here was touched.

- [x] 13.1 **The session-failure probe misreported and under-reported.** `collectSoftListFiles` filtered the
      leftover tree through `HUMAN_REVIEW_PATHS` alone, while that filter's own contract says the caller
      already knows there is no violation — measured on a tree holding a mirror path, `.claude/settings.json`
      and an ordinary file: the `Blocked` comment called the MIRROR path a soft-list file the close admits,
      and said nothing at all about `.claude/settings.json`, which the retry restores into the slot from
      `task/<id>`. Replaced by `collectLeftoverFiles`, which CLASSIFIES per lane through
      `classifyChangedPaths` — the one function `checkScope` now reads too, so the record and the verdict
      cannot order the three criteria differently. `BlockDetails` gained `forbiddenFiles`, and
      `formatBlockComment` renders the two kinds as two lines (read the soft one, remove the refused one).
      Runner renamed `softListFiles` → `leftoverFiles`. Documented in `README.md` (three passages),
      `SKILL.md` §1 and §10, `design.md` decision 1 and the delta spec (requirement + two scenarios).
- [x] 13.2 **Two full marker pairs destroyed the human text between them.** Measured on
      `START…A…END…<note>…START…B…END…tail`: the note was gone after one call, because the replacement ran
      from the first START to the `lastIndexOf(END)` — on exactly the bodies this change exists to repair,
      since the pre-round-3 code appended a second section on every retry. `upsertHumanReviewSection` now
      walks the body once, drops each dispatcher-authored region (every full pair, a trailing truncated
      START, a stray END), writes the new section where the FIRST region was, and keeps every byte between
      the regions. Idempotent and terminating, and the "exactly ONE well-ordered pair" claim (13.6) is now
      true rather than aspirational.
- [x] 13.3 **`MAX_MARKED_LIST_CHARS` did not achieve its stated purpose.** Its docstring justified the cap by
      saying it kept `whatToDo` inside the comment; measured with the cap in place (40 soft paths of ~60
      chars plus a 1900-char worker report) the comment reached exactly 4000 chars and `whatToDo` did NOT
      survive — a list budget that is half the comment budget cannot bound the total. `formatBlockComment`
      now composes under an explicit priority (never-budgeted reason/pointers/`whatToDo` → the two leftover
      lines against the room those leave → the worker's report against what remains, truncated with its own
      tail). The two existing "the actionable line must survive" tests now pass a realistic long `question`,
      so the assertion can fail for the risk it names, and the docstring says what the code does.
- [x] 13.4 **The control-character test was tautological.** Its filter
      (`line.startsWith('- ') && line.includes('packages/cli')`) counted one entry whether or not the escape
      ran, since the orphan second line matches neither half. It asserts the rendered entries BETWEEN the
      markers now, so deleting any part of the ` -` range makes it red.
- [x] 13.5 **The absolute worker system prompt was unverified at the point of use.** `buildLaunch` now
      ASSERTS `path.isAbsolute` on the flag's value, on both lanes, and throws otherwise (the abort path
      releases the slot and blocks the task) — the property belongs to the flag, not to either of the two
      ways the two lanes compute it. The sixteen doubles in `launch.test.ts`/`entry.test.ts` that still
      passed the relative literal now pass an absolute path, so the argv layer is no longer exercised
      exclusively with the value this change exists to eliminate.
- [x] 13.6 **The probe's base ref was unverified**, and the `softListFiles` runner's argv was asserted
      nowhere — replacing `base` with a hardcoded `origin/main` left the suite green, while for a subtask the
      correct base is `origin/task/<parentId>` and the wrong one reports the parent's whole accumulated diff
      as this attempt's leftovers. Both argv reads are asserted now, with a subtask case.
- [x] 13.7 **Two docstrings asserted properties the code did not hold.** The "exactly ONE well-ordered pair"
      claim is kept and made TRUE by 13.2 (with a test for the arrangement that broke it), and the
      `gitAnswering` comment no longer claims a measured several-paths-into-one defect its single-path
      fixtures never had.
- [x] 13.8 **Two coverage gaps closed while in these files.** `MAX_MARKED_FILES` has its own test — sixty
      SHORT paths, which only the count cap can cut, so raising it to a billion is now red. And
      `board-check`, the one mechanical step that diverts BEFORE `scope-check`, is probed like every other
      divert with no classification behind it: the probe is keyed on "has anything classified this tree yet",
      not on the plan's shape, so no future step ordering can reintroduce a divert that records nothing.
- [x] 13.9 **Two gratuitous round-3 edits reverted.** `args.includes('diff')` is back to the precise
      `args[0] === 'diff'` at all 13 sites (`args[0]` is exactly `'diff'` for the only diff call shape, and
      `includes` was strictly looser for no gain). And the `<`/`>` escaping question is DECIDED and written
      down rather than left implicit: ONE rendering for both channels — the escapes render back on GitHub and
      appear literally in a board comment, and a channel-aware renderer would be a second code path over
      worker-supplied bytes for a cosmetic gain, since `&lt;` still identifies the file. Recorded in
      `renderMarkedPath`, `README.md` and `design.md` decision 8.
- [x] 13.10 Mirror regenerated with `node scripts/packager/monorepo.mjs`; `openspec validate
      split-dispatcher-forbidden-paths --strict` clean.
