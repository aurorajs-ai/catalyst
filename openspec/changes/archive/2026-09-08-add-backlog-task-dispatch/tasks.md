## 1. Verifications and spikes (pre-implementation)

- [x] 1.1 Spike: confirm whether `claude --settings <file>` injects the file's `env` block into the
      spawned process (or only the fallback of setting env on the spawn call works); record the
      result and the chosen approach in design.md's Assumptions section (Verifications explicitly
      pending list)
- [x] 1.2 Spike: confirm whether `--allowedTools` supports Edit/Write permission rules scoped by
      file path (e.g. `Edit(scripts/backlog/**)`) or only by tool name; record the result and its
      impact on the executor allowlist (`local.settings.json`) in design.md
- [x] 1.3 Spike: confirm `inject-prompt-context.ts` and `business-rules-injector.ts` can be driven
      with synthetic stdin (`{prompt, cwd}` and the tool-input envelope respectively) from a script
      rather than from a live UserPromptSubmit/PreToolUse event; record the result in design.md
- [x] 1.4 Spike: confirm `--max-budget-usd` semantics — enforced per run or per turn, and observed
      behavior on exhaustion (hard stop vs warning) — record the result in design.md
- [x] 1.5 Spike: measure that `onStatusChange`'s detached invocation (`nohup ... &`) returns control
      to the Backlog.md CLI/MCP caller immediately, without waiting on the reconciler; record the
      measured latency in design.md (implements backlog-task-dispatcher: Detached callback
      invocation)
- [x] 1.6 Spike: confirm LM Studio's `GET /api/v0/models` response shape reports which model is
      currently loaded, and record the exact field used for the readiness check in design.md
      (implements backlog-task-dispatcher: Local-lane model readiness check)

## 2. Backlog config and repo plumbing

- [x] 2.1 Write `.backlog/config.yml`: five states `To Do`/`Queued`/`In Progress`/`Done`/`Blocked`,
      label taxonomy `tier:`/`lane:`/`path:`/`bc:`, Definition of Done defaults, `auto_commit: true`,
      `check_active_branches: false`, and the single-quoted `onStatusChange` one-liner
      (`nohup npx --loglevel=error tsx scripts/backlog/dispatch.ts > ".backlog/.dispatch/$TASK_ID.log" 2>&1 &`);
      verify with `backlog config get --plain` that the five states and labels load (implements
      backlog-task-lifecycle: Task label taxonomy and required fields, Five-state lifecycle)
- [x] 2.2 Track `.backlog/` in git and add `.backlog/.dispatch/` to `.gitignore`; verify with
      `git check-ignore -v .backlog/.dispatch/anything` and `git status` showing `.backlog/config.yml`
      as tracked (implements backlog-task-dispatcher: Reconciler operates only on the main checkout)
- [x] 2.3 Add npm scripts to root `package.json`: `backlog:dispatch`
      (`tsx scripts/backlog/dispatch.ts`), `backlog:watch` (`tsx scripts/backlog/watch.ts`),
      `test:backlog` (`node --import tsx --test "scripts/backlog/**/*.test.ts"`); verify with
      `pnpm run` listing all three
- [x] 2.4 Write the launchd plist template `scripts/backlog/dev.aurora.backlog-dispatch.plist`
      (`StartInterval`, `WorkingDirectory` set to the main checkout, the same dispatch entry point)
      plus install notes (`launchctl load`) in `scripts/backlog/README.md`'s stub; verify the plist
      validates with `plutil -lint scripts/backlog/dev.aurora.backlog-dispatch.plist` (implements
      backlog-task-dispatcher: Three dispatch triggers — the timer trigger)

## 3. Dispatcher core (TDD per module)

- [x] 3.1 Write a failing test for `evaluateGuards(task, board, slots)` covering all six guards in
      order (missing triage, Complex on local, unmet dependency, security path on local, attempts
      exhausted, no free slot) plus the requeue-vs-block distinction — `scripts/backlog/guards.test.ts`,
      run with `node --import tsx --test scripts/backlog/guards.test.ts`
- [x] 3.2 Implement `scripts/backlog/guards.ts` (`evaluateGuards`) to make 3.1 pass (implements
      backlog-task-dispatcher: Six dispatch guards over the selected task)
- [x] 3.3 Write a failing test for `deriveParentStatus(children, ownPrMerged)` over the full
      precedence table, recursive grandchild derivation, and "a new To Do child reopens a Done
      parent" — `scripts/backlog/parent.test.ts`, run with
      `node --import tsx --test scripts/backlog/parent.test.ts`
- [x] 3.4 Implement `scripts/backlog/parent.ts` (`deriveParentStatus`) to make 3.3 pass (implements
      backlog-task-lifecycle: Derived parent state, Reopening a Done parent)
- [x] 3.5 Write a failing test for slot/lock lifecycle — acquire, heartbeat refresh, dead-PID
      detection (`process.kill(pid, 0)` throws), expired-TTL detection, release, double-acquire
      refused, and lane capacity caps (1 local, 2 frontier) — `scripts/backlog/slots.test.ts`, run
      with `node --import tsx --test scripts/backlog/slots.test.ts`
- [x] 3.6 Implement `scripts/backlog/slots.ts` (acquire/release a worktree slot, lock file read/write
      at `.backlog/.dispatch/locks/<TASK_ID>.json`, lockfile-hash install check, capacity caps) to
      make 3.5 pass (implements backlog-task-dispatcher: Lane capacity caps)
- [x] 3.7 Write a failing test for branch resolution — a retry checks out the existing remote
      `task/<id>` branch, a first-time subtask branches from its parent's branch, a first-time
      non-subtask branches from `main` — added to `scripts/backlog/slots.test.ts`
- [x] 3.8 Implement branch resolution in `scripts/backlog/slots.ts` (reset and clean the slot, then
      checkout-or-create the branch per 3.7's cases) to make 3.7 pass (implements
      backlog-task-dispatcher: Slot acquisition and branch resolution)
- [x] 3.9 Write a failing test for lane and model resolution — `tier:complex` refused on
      `lane:local`, only `tier:minor` accepted on the local lane, `path:direct` resolves to Sonnet
      and `path:sdd` to Opus on the frontier lane, and the local-lane launch is refused when the LM
      Studio health check reports the profile's model not loaded — `scripts/backlog/launch.test.ts`,
      run with `node --import tsx --test scripts/backlog/launch.test.ts`
- [x] 3.10 Implement `scripts/backlog/launch.ts` (per-lane command/env builder, model alias
      resolution, LM Studio `/api/v0/models` health check per 1.6's finding) to make 3.9 pass
      (implements backlog-task-dispatcher: Per-lane launch preparation, Local-lane model readiness
      check; headless-harness-execution: Sub-agent model resolution inside a worker)
- [x] 3.11 Write a failing test for the close planner's ordering — success path returns
      scope-check → format/lint/test → reviewer-or-AC-check → PR → release-slot → recompute-parent →
      drain; a mechanical scope-check or push failure returns save-then-release (never
      release-then-save); a failed push keeps the slot held; the third failed attempt returns a
      terminal block (no further retry) — `scripts/backlog/close.test.ts`, run with
      `node --import tsx --test scripts/backlog/close.test.ts`
- [x] 3.12 Implement `scripts/backlog/close.ts` (mechanical scope check per lane — allowlist for
      local, forbidden-paths list for frontier — prettier, lint-barrels, scoped test, the local
      lane's Sonnet reviewer, AC/DoD evidence check, commit+push+PR, the save-before-release failure
      path, the 3-attempt cap) to make 3.11 pass (implements backlog-task-dispatcher: Dispatch close
      ordering, Failure path preserves work before blocking, Retry reuses the same branch and prior
      context; headless-harness-execution: Security paths never dispatch to the local lane — the
      close-time re-check)
- [x] 3.13 Write a failing test for the `stream-json` event renderer — mapping representative event
      types (tool call, tool result, text delta, error, session end) to human-readable log lines —
      `scripts/backlog/render.test.ts`, run with
      `node --import tsx --test scripts/backlog/render.test.ts`
- [x] 3.14 Implement `scripts/backlog/render.ts` to make 3.13 pass, exporting the renderer for reuse
      by `watch.ts`
- [x] 3.15 Write a failing test for the maintenance pass — releasing a lock with a dead PID,
      releasing a slot with no live process, moving a task with a merged PR to `Done` (mocked `gh`
      response), recomputing every parent's derived state before any task is selected, killing a
      manually-cancelled `In Progress` task's worker only after its work is saved, and committing
      pending `.backlog/**` changes with a conventional message (`chore(backlog): ...`) —
      `scripts/backlog/maintenance.test.ts`, run with
      `node --import tsx --test scripts/backlog/maintenance.test.ts`
- [x] 3.16 Implement `scripts/backlog/maintenance.ts` to make 3.15 pass, including committing
      pending `.backlog/**` changes with a conventional message (`chore(backlog): ...`) — Backlog.md's
      own `auto_commit` stays `false` (see design.md decision (l): its non-conventional commit
      messages fail this repo's `commit-msg` hook and, with `bypass_git_hooks: false`, silently lose
      the write) — (implements backlog-task-dispatcher: Maintenance pass precedes task selection;
      backlog-task-lifecycle: Derived parent state; backlog-task-dispatcher: Manual cancellation kills
      the worker after saving work)
- [x] 3.17 Write a failing test for the entry/orchestration module — `BACKLOG_CWD` resolution via
      `findRepoRoot`, a single-flight file lock rejecting a concurrent second invocation, the
      anti-loop guard (acts only when `NEW_STATUS == Queued && OLD_STATUS != Queued`), setting
      `BACKLOG_DISPATCH_ACTIVE=1` in every worker's environment, and task selection ordered by
      priority then age — `scripts/backlog/entry.test.ts`, run with
      `node --import tsx --test scripts/backlog/entry.test.ts`
- [x] 3.18 Implement `scripts/backlog/entry.ts` and the `scripts/backlog/dispatch.ts` executable
      entry point wiring maintenance → task selection → guards → slot acquisition → launch → close,
      to make 3.17 pass (implements backlog-task-dispatcher: Anti-loop guard on status transitions,
      Task selection ordering, Reconciler operates only on the main checkout)
- [x] 3.19 Add recorded `stream-json` fixtures under `scripts/backlog/__fixtures__/` (success,
      `needs-guidance`, mid-run crash, budget exhaustion) and write contract tests replaying each
      through the renderer and the close planner — `scripts/backlog/contract.test.ts`, run with
      `node --import tsx --test scripts/backlog/contract.test.ts`
- [x] 3.20 Adjust `render.ts`/`close.ts` as needed to make 3.19 pass, then implement
      `scripts/backlog/watch.ts` (`pnpm backlog:watch <id>` tails that attempt's `run.log`; no id
      lists busy slots from `slots.json`) and verify manually by tailing one of the recorded fixtures
      (implements backlog-task-dispatcher: Observability of running and busy dispatch state)

## 4. Executor prompt assets

- [x] 4.1 Write `.claude/skills/catalyst-backlog/worker-system-prompt.md` (~600 tokens): role and
      single objective, the loop (read the task, write the failing test, make it pass, run the
      scoped test, report), hard limits (declared files only, never `.backlog/`, never a security
      path, no new artifacts), the Phase 0 fixes (no indentation number, "match the Prettier
      config"), the stop-and-`needs-guidance` rule on any permission denial or doubt, and the report
      format (per-file changes, test command and result, AC coverage, `skill_resolution` and
      `status`); verify by reading it back and confirming every listed element is present
      (implements headless-harness-execution: Executor conduct constraints)
- [x] 4.2 Write a failing test for prompt assembly — the five ordered blocks (task text, precomputed
      hook outputs, injected skill paths, the delegation contract verbatim, the operating envelope),
      and that a retry's assembled prompt includes the prior `Blocked` comment and reviewer findings
      — `scripts/backlog/prompt.test.ts`, run with
      `node --import tsx --test scripts/backlog/prompt.test.ts`
- [x] 4.3 Implement `scripts/backlog/prompt.ts` (assembles the executor's user prompt from
      `backlog task view <id> --plain`, the hook outputs computed via 1.3's approach, matched skill
      paths, and the delegation contract) to make 4.2 pass, and wire it into `launch.ts`'s local-lane
      branch (implements headless-harness-execution: Executor startup contract)

## 5. Skill `catalyst-backlog`

- [x] 5.1 Write `.claude/skills/catalyst-backlog/SKILL.md` with the eleven sections from design.md's
      outline: when to use; field mapping table; label taxonomy; the task rule; when the
      orchestrator creates it; the PRD planning loop; subtask rules; the allowed-new-artifacts
      field; the Entrada gate criterion; DoD defaults; how to release a `Blocked` task; verify by
      confirming all eleven headings are present (implements backlog-task-lifecycle: Task creation
      rule by tier, Subtask creation, PRD planning loop, Worker-proposed triage correction)
- [x] 5.2 Invoke `catalyst-update-skill-registry` to regenerate `.claude/skills/REGISTRY.md`; verify
      the new `catalyst-backlog` entry appears with its trigger and path

## 6. Root `CLAUDE.md` amendments

- [x] 6.1 Add the Worktree Gate closing clause on headless execution (the dispatcher's slot already
      satisfies the gate) verbatim from design.md's candidate wording; verify with
      `grep -n "Headless execution:" CLAUDE.md` (implements headless-harness-execution: Worktree Gate
      satisfied by the slot)
- [x] 6.2 Add the Task-Weight Triage note on the dispatched-Minor exception (TDD and a reviewer pass
      apply even to a dispatched Minor) verbatim from design.md; verify with
      `grep -n "Exception — dispatched Minor" CLAUDE.md` (implements headless-harness-execution:
      Dispatched-Minor exception to the tier table)
- [x] 6.3 Add the Task-Weight Triage paragraph requiring a Backlog task for every Medium and Complex
      request, created via `catalyst-backlog`, verbatim from design.md; verify with
      `grep -n "Every Medium and Complex request gets a Backlog task" CLAUDE.md` (implements
      backlog-task-lifecycle: Task creation rule by tier)
- [x] 6.4 Add the new "Task Gate (ZEROTH gate)" section before the Intent Gate, verbatim from
      design.md's candidate wording; verify with `grep -n "Task Gate (ZEROTH gate)" CLAUDE.md`
      (implements backlog-task-lifecycle: Entrada-de-prompt gate, Session pre-check before starting a
      named task)
- [x] 6.5 Add the Architectural Artifact Gate's "Headless invariant" closing clause verbatim from
      design.md; verify with `grep -n "Headless invariant" CLAUDE.md` (implements
      headless-harness-execution: Every human-required gate ends in Blocked with the question)
- [x] 6.6 Add the SDD Workflow clause that a headless run always executes in Automatic mode, without
      asking, verbatim from design.md; verify with
      `grep -n "the execution mode is \*\*Automatic\*\*" CLAUDE.md` (implements
      headless-harness-execution: Automatic SDD execution mode in headless)

## 7. Hook extension `inject-prompt-context.ts`

- [x] 7.1 Write a failing test for the new task block builder — matches `/\b<prefix>-\d+\b/i`
      against the prompt using `task_prefix` read from `.backlog/config.yml`, verifies the task via
      a mocked `backlog task view <id> --plain`, truncates at `MAX_TASK_BLOCK_CHARS`, returns `null`
      on no match / task absent / CLI failure or timeout, and orders the block before the existing
      skill block — add to `.claude/hooks/inject-prompt-context.test.ts`, run with `pnpm test:hooks`
- [x] 7.2 Implement the task block builder in `.claude/hooks/inject-prompt-context.ts` (exported for
      the test harness, `BACKLOG_CWD` set to the root returned by `findRepoRoot`, fails open on every
      error path with exit 0) to make 7.1 pass (implements backlog-task-lifecycle: Entrada-de-prompt
      gate — the mechanical half)

## 8. Documentation

- [x] 8.1 Write `scripts/backlog/README.md`: the module table (entry, maintenance, guards, slots,
      launch, close, parent, render), the on-disk data layout under `.backlog/.dispatch/`, the two
      lane profiles and `lanes.yaml`, the launchd install steps referencing 2.4's plist, and the
      three npm scripts; verify by confirming the file documents every module listed in design.md's
      Component design table

## 9. End-to-end manual checklist (evidence recorded on AU-1)

- [x] 9.1 Manual: move a Minor local task to `Queued` and confirm it reaches an open PR with the
      local lane's Sonnet reviewer's conformity check attached; record the task id, branch, and PR
      link on AU-1 (implements backlog-task-lifecycle: Two ways to work a To Do task from the board —
      Queueing a task; backlog-task-dispatcher: Dispatch close ordering)
- [x] 9.2 Manual: queue a frontier SDD task that declares a security-path file, confirm the guard
      keeps it off the local lane and it runs `/security-review` on the frontier lane before
      reaching an open PR; record evidence on AU-1 (implements headless-harness-execution: Security
      paths never dispatch to the local lane)
      EVIDENCE (2026-09-08, on AU-1): guard 4 measured with probe task AU-8 (lane:local, Files to touch under backend/src/@app/iam/) — Blocked in the callback pass with "declara un fichero bajo una ruta de seguridad; no puede ir a lane:local", no worker launched, task archived afterwards; frontier security-review measured on AU-6.5 (o-auth tables, Skill security-review in a fresh subagent, no confirmed findings) -> PR #106; AU-3 (iam, path:sdd) -> PR #96 had skipped both SDD and the review, which the frontier addendum now binds.
- [x] 9.3 Manual: deliberately fail a dispatched task (e.g. a scoped test left red), confirm it
      lands in `Blocked` with a pushed WIP branch and logs under
      `.backlog/.dispatch/<id>/intento-N/`, re-queue it, and confirm the retry continues on the same
      branch through to completion; record evidence on AU-1 (implements backlog-task-dispatcher:
      Failure path preserves work before blocking, Retry reuses the same branch and prior context)
- [x] 9.4 Manual: run a Complex task through headless SDD decomposition, confirm subtasks are
      created in `To Do` under the parent and the parent moves to `Blocked` asking for review before
      queueing; record the subtask ids on AU-1 (implements headless-harness-execution: Automatic
      decomposition into subtasks)
      EVIDENCE (2026-09-08, on AU-1): AU-6 (Complex, path:sdd) dispatched on the frontier lane created the change normalize-legacy-native-enums on task/AU-6 and five subtasks AU-6.1..AU-6.5 in To Do through worker-edit.ts --subtask --desc-file; the parent moved to Blocked with the split for review, the person approved it in the session and AU-6.1 was queued.
- [x] 9.5 Manual: bring the decomposed subtasks from 9.4 to `Done` one at a time and confirm the
      parent's derived state transitions through `In Progress` to `Done` exactly per the precedence
      rule; record the observed transitions on AU-1 (implements backlog-task-lifecycle: Derived
      parent state)
      EVIDENCE (2026-09-08, on AU-1): observed transitions of AU-6 — Blocked (split for review) -> In Progress (first child Queued) -> In Progress while children were a Done/To Do mix -> In Progress with all five children Done and its own PR #107 not yet merged (rule 4) -> Done on the reconciler pass after #107 merged (rule 3). Gap recorded: nobody opens the parent PR (see AU-1 follow-ups).
- [x] 9.6 Manual: while a task is dispatched, run `pnpm backlog:watch <id>` and confirm it tails the
      live human-rendered log, then run `pnpm backlog:watch` with no id and confirm it lists the busy
      slot; record evidence on AU-1 (implements backlog-task-dispatcher: Observability of running and
      busy dispatch state)
- [x] 9.7 Manual: on a dispatched frontier task, confirm from `stream.jsonl` the three assumptions
      the whole permission layering rests on — (i) deny-beats-allow-from-any-source: a command the
      project allow list grants and the lane does not (`fd .`) is REFUSED, while a command the lane
      grants under a rule broader than the project's (`openspec list`) still runs — still unmeasured;
      (ii) a mid-rule `*` is a wildcard — MEASURED (AU-7, 2026-09-07, Claude Code 2.1.263, `claude -p`
      probes with `--setting-sources user` and 0 allow rules, `--permission-mode dontAsk`), and the
      original claim was WRONG as stated: `Bash(pnpm --filter * test:*)` does NOT allow
      `pnpm --filter aurora-back test <file>` — that combination of a mid-rule `*` with a trailing
      `:*` matches nothing at all. The five frontier-lane rules shaped like that were dead; fixed by
      shipping each command as an exact-form/with-arguments PAIR instead (`Bash(pnpm --filter * test)`
      + `Bash(pnpm --filter * test *)`), which DOES match, per the same probes. `guards.ts` now
      exposes `isDeadBashRule` and `launch.ts`'s `assertNoDeadBashRules` refuses to launch a lane
      whose settings carry the dead combination; (iii) command splitting: a compound line
      (`git status && fd .`) is REFUSED rather than admitted by its allowed prefix — still unmeasured.
      The coverage comparison in `guards.ts` assumes all three, and treats a compound candidate as
      uncovered on that basis; record evidence on AU-1 (implements headless-harness-execution:
      Headless orchestrator launch configuration)
      EVIDENCE (2026-09-08, on AU-1): (i) measured — on AU-3 a deny rule refused `find | head` although Bash read-only is auto-approved, and in the claude -p probes deny Bash(echo mid *) beat allow Bash(echo mid end:*); (iii) measured on AU-3 — `ls && node -e` and the piped test command were refused although their first segment was allowed: compound lines are split and each segment is evaluated.

## 10. Verification gates

- [x] 10.1 SPEC CONFORMITY: in a fresh context, with a read-only verifier (Read/Grep/Glob plus Bash
      for the scoped tests only — no edits), walk every requirement and scenario in
      `specs/backlog-task-lifecycle/spec.md`, `specs/backlog-task-dispatcher/spec.md`, and
      `specs/headless-harness-execution/spec.md`, classifying each as implemented, partial, or
      missing with file:line evidence and the covering test; fix any partial or missing requirement
      before proceeding to 10.2
- [x] 10.2 FINAL VERIFICATION: run `judgment-day` (blind dual review → fix → re-judge, at most two
      scoped rounds) over the full diff in fresh context, not by the implementer; resolve every
      confirmed finding
- [x] 10.3 Update tracking task AU-1 with the final summary: PR links from section 9's manual runs,
      the Phase 0 measurements this change is built on, and a pointer to `scripts/backlog/README.md`
      EVIDENCE (2026-09-08): AU-1 carries the "Final summary" note with the PR list, the Phase 0 measurements and the pointer to scripts/backlog/README.md.
