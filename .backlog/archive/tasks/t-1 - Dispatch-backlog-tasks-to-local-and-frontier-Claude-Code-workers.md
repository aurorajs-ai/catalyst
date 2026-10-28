---
id: T-1
title: Dispatch backlog tasks to local and frontier Claude Code workers
status: Done
assignee: []
created_date: '2026-09-05 23:37'
updated_date: '2026-09-09 17:19'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - openspec/changes/add-backlog-task-dispatch
  - 'https://claude.ai/code/artifact/4658c42a-e8d4-469a-8679-fe893434b4f4'
  - 'https://claude.ai/code/artifact/7031d80f-662c-4d15-960b-b6c550d5c901'
  - 'https://claude.ai/code/artifact/641f72af-0371-4813-b2af-9206ee3a5099'
priority: high
type: feature
ordinal: 73500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El harness de Aurora Catalyst solo se ejecuta en sesiones interactivas. Queremos encolar tareas en Backlog.md y que un dispatcher lance workers de Claude Code sin persona: un ejecutor local (Qwen en LM Studio) para tareas Minor y un orquestador headless (Sonnet/Opus) para el resto, con las puertas del harness recolocadas en creacion y cierre. Fase 0 medida el 2026-09-04: el harness completo pesa 62K tokens; un ejecutor local con prompt curado resuelve una Minor con TDD en 168 s y 0 fallos de herramienta. Diseno en el artifact Flujo Catalyst y en el PDF del usuario.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una tarea Minor con lane:local encolada se ejecuta en un slot aislado por el ejecutor local y termina en PR o en Blocked con motivo
- [x] #2 Una tarea SDD de una sola pieza con lane:frontier encolada recorre explore, propose, apply y verify en modo automatico, con la puerta de calidad de su tier, y termina en PR
- [x] #3 El estado de backlog se lee y escribe solo en el checkout principal; los slots nunca tocan su copia de .backlog
- [x] #4 El dispatcher rechaza con Blocked las tareas sin triage, Complex en local y seguridad en local; deja en Queued las que esperan dependencias o slot
- [x] #5 Al bloquear, el trabajo queda guardado en la rama task/<id> antes de liberar el slot
- [x] #6 El estado del padre se deriva del de sus hijas con la precedencia Blocked > In Progress > Done > To Do
- [x] #7 pnpm backlog:watch <id> sigue el fichero del intento y termina solo cuando desaparece el lock; el renderizado en vivo durante el intento queda pendiente en T-30
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. openspec new change add-backlog-task-dispatch (hecho). 2. /opsx:propose en modo Interactivo: proposal, design, specs, tasks, con el esquema del usuario y las tres paginas de diseno como referencia. 3. Consentimiento humano a cada artefacto en la propuesta. 4. /opsx:apply por tareas. 5. Verificacion, judgment-day, archive.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-06: propuesta completa en openspec/changes/add-backlog-task-dispatch (proposal, design, 3 specs, tasks: 53 tareas en 10 fases). openspec validate --strict OK. Consentimiento del usuario a los seis artefactos arquitectonicos dado sobre la propuesta. Pendiente: /opsx:apply.

## Judgment Day (2026-09-07) — ESCALATED, 12 rounds

Suites: backlog 205 -> 789, hooks 208 -> 214; strict tsc clean; openspec validate --strict valid.
Rounds 1-3 closed 6 wiring CRITICALs (WIP commit type, prettier location, AC gate before PR, slot provisioning, worker PID, backlog grant). Rounds 4-8 hardened the frontier lane (credentials, writable hooks, inherited git commit, worker-edit.ts wrapper, explicit allow list). Rounds 9-12 built the permission composition (settings sources user+project, coverage-aware deny, guard 1b).

Follow-ups left open (exposure nil on this machine: the user settings file has 0 allow rules):
- guards.ts: a USER-file relative path rule (Edit(Documents/**)) reads as covered by Edit(./**) and is neither denied nor blocked; ancestor globs (../**, ~/**) fall through to a deny that would revoke the slot's Edit(./**). Fix: resolve against the slot path; user path rules covered only by a bare grant.
- guards.ts: PATH_TOOLS vs FILE_TOOLS asymmetry between the user-source check and the escalation; permissionConflictComment wording for the user-source branch.
- guards.test.ts: assert the conflict kind for the user-file bare Edit case; cover Read/Write in the FILE_TOOLS loops.
- Phase 9 (task 9.7) must measure: deny beats allow from any source; mid-rule `*` as wildcard; compound-line splitting before rule matching.

## Phase 9 evidence (2026-09-07)

9.1 Minor local -> PR: task T-5 (Arr.hasSameValues), lane:local, Qwen3.8-27B. Attempt 3 opened PR #93 (https://github.com/avvale/aurora-catalyst/pull/93). Worker: TDD (red test first), 33 spec tests green, ACs ticked via worker-edit.ts; close: scope, prettier, declared test, Sonnet reviewer VERDICT: pass, PR.
9.3 Failure -> Blocked -> retry on the same branch: attempts 1 and 2 blocked with a cause (reviewer-failed: stale ANTHROPIC_API_KEY; open-pr-failed: stale GITHUB_TOKEN), work saved as WIP on task/T-5 each time, retries reused the branch, attempt counter reached 3/3.
9.6 backlog:watch T-5 followed the live stream and the final summary.
Fixes measured and applied on main (uncommitted, to go in a fix PR): dispatcher-owned writes carry BACKLOG_DISPATCH_ACTIVE and never spawn a pass; stderr captured on failures; onStatusChange/plist detach all stdio (Backlog.md holds the task lock while the callback's pipes are open); board writes retry 6x on "being modified by another process"; local lane --setting-sources user + deny composition (--bare does NOT skip settings; overlay Bash(python3 -c *) had leaked); envelope names the slot cwd; reviewer drops every ANTHROPIC_*; dispatcher gh calls drop GITHUB_TOKEN/GH_TOKEN; Edit(./**) measured as working.
Still unmeasured: mid-rule `*` wildcard in Bash rules; compound-line splitting; deny-beats-allow (9.7 on the first frontier task).

9.1 closed end to end: PR #93 merged by the person; the next reconciler pass moved T-5 to Done (isPrMerged). Hardening PRs #94 and #95 merged; main carries the measured callback shape.

## 9.2 evidence (2026-09-07) — frontier, path:sdd, security path (T-3)
Dispatched from the callback; Opus; 20 turns, 16 min, cost estimate 4.96 USD (cap 5 was still loaded for this run). Worker delegated to two Sonnet subagents, TDD on the backend handler (167 iam tests green), ticked the four ACs with notes, PR #96 opened (8 files, +419). 9.7 measured from its denials: compound lines are split and evaluated per segment (`ls && node -e` denied); a deny rule beats the read-only auto-allow (`find | head` denied); the declared test command was denied when piped (`| grep | tail`) — prompts now tell the worker to run it bare. Mid-rule `*` still unmeasured.
Gaps found: the worker skipped the SDD flow (no openspec change) and no /security-review ran despite editing iam/ — the addendum now makes the path label binding and names the security gate. `Files to touch` in the task declared a wrong frontend path (`modules/` instead of `domains/`); the worker used the real one. Personal claude.ai MCP connectors were visible to the worker — now denied on the frontier lane.

## 9.4 evidence (2026-09-07) — Complex on frontier, SDD decomposition (T-6)
T-6 (ten native Postgres ENUM types inherited from Sequelize -> varchar) dispatched on the frontier lane, path:sdd. The worker created the OpenSpec change normalize-legacy-native-enums on task/T-6, then split the work into five subtasks T-6.1..T-6.5 through worker-edit.ts --subtask --desc-file (the first attempt with --subtask and a quoted description was denied: a rule with a trailing quote never matches). The parent moved to Blocked with the split for a person to review; the person approved it in the session and T-6.1 was queued. Measured and fixed on the way (PRs #98, #99, #100): subtasks created as tier:medium,lane:local were caught by guard 1 (tier-lane-mismatch); the Blocked comment now carries the worker report (needsGuidanceQuestion); db:check allowed on the frontier lane; parseDependencies read the Dependents subsection as dependencies and left T-6.1 waiting; the close now regenerates the CLI mirror when the diff touches a mirrored root (PR #96 had failed the drift gate because a worker may not write packages/cli).
T-6.1 dispatched by a manual pass after PR #100 (slot dispatch-a, branch task/T-6.1 from origin/task/T-6). Chain: 6.1 -> 6.2 -> 6.3 -> 6.4 -> 6.5, each PR to task/T-6; then the parent is re-queued to open its PR to main (9.5: parent derivation).

Follow-ups recorded, not done:
- Board commits: the reconciler message names only the status transition; a notes-only or AC-only write lands as a generic housekeeping commit. Decide whether the message should list the touched task ids.
- packages/core-back/dist is tracked and rebuilt only at release; the packager rewrites it on a regen, so a mirror-regen on a slot ignores that artifact. Verify the release process tolerates a stale dist between releases.
- T-4 is not dispatchable: it changes packages/cli (FORBIDDEN_PATHS on both lanes). Work it in an interactive session in framework mode.
- T-2 (IAM account edit form) is a candidate for the second frontier direct run once the chain of T-6 is done.

## 9.7 measured (2026-09-07) — mid-rule `*`, Claude Code 2.1.263
Probes with claude -p (Haiku, --setting-sources user with 0 allow rules, dontAsk, non read-only mkdir because echo is auto-approved): Bash(mkdir * end:*) does NOT match `mkdir mid end` (a mid-rule * combined with the :* suffix is a dead rule); Bash(mkdir * end) matches it (glob form works); Bash(mkdir aa * bb *) matches `mkdir aa mid bb tail1 tail2` but not `mkdir aa mid bb` nor `mkdir aa mid cc`; deny Bash(echo mid *) beats allow Bash(echo mid end:*) and the read-only auto-approval. Consequence: the five frontier rules `Bash(pnpm --filter * <script>:*)` were dead (tests ran only through the per-launch verbatim grant of the declared test command); fix in progress: glob pairs plus a loader that refuses a dead rule. README line 554 had asserted the opposite without measuring.

T-6.1 attempt 1 (2026-09-08, frontier, Opus, 52 turns, 9.5 min, estimate 5.66 USD, no cap): the worker read the change, planned, and wrote the migration folder by hand per D2; db:check was denied (dead mid-asterisk rule) and cp was denied, so it copied the 432 KB snapshot.json through Read/Write and left 167 bytes; the close failed at prettier --write (no parser for .sql; broken JSON). Fixes: frontier rules rewritten as glob pairs plus a loader that refuses a dead rule; close passes --ignore-unknown and excludes backend/src/database/migrations/drizzle/ from prettier; measured pnpm --filter aurora-back db:generate --name X --custom creates the chained snapshot and an empty migration.sql, db:check clean; T-6.1 description rewritten to use it and to update D2; branch task/T-6.1 cleaned with a commit dropping the truncated folder. Retry after the fix PR merges.

T-6.1 attempt 2 (2026-09-08, frontier, Sonnet, 39 turns, 5.5 min, estimate 1.29 USD): db:generate --custom, db:check and the declared test all allowed under the glob-pair rules; snapshot 432 KB valid and chained; SQL per D4; design.md D2 rewritten by the worker and the open question closed honestly (mv/rm denied, so the no-snapshot probe was not run). Close: scope, prettier with --ignore-unknown and drizzle output excluded, test, mirror-regen (CLI templates got the migration folder), PR #102 -> task/T-6, CI green; merged by the person; reconciler pass moved T-6.1 to Done. 9.5 partial evidence: parent T-6 derived In Progress (one child Done, four To Do). Descriptions of T-6.2..6.5 rewritten to the db:generate --custom procedure before queueing; T-6.2 queued and dispatched to dispatch-a from origin/task/T-6.

Follow-up approved by the person (2026-09-08) for the next hardening PR: backlog:watch <id> must exit on its own when the lock of the task disappears, after flushing the last chunk of run.log. Today followFile is an endless setInterval; two watchers launched in the background for T-5 (9.6) lived six hours as orphans, four processes each (shell, pnpm, tsx, node).

T-6.2 (Sonnet, 27 turns, 98 s, 0.67 USD) and T-6.3 (Sonnet, 35 turns, 208 s, 0.96 USD) closed on attempt 1 each: db:generate --custom, db:check, declared test, mirror-regen, PRs #103 and #104 to task/T-6, CI green, merged by the person, reconciler moved both to Done. T-6.3 could not run the D5 catalog query (no psql, no read-only SQL script) and recorded the gap instead of guessing; the person ran the query from the main checkout: the fourth type is enum_sap_integration_sap_connection_type, orphan (no live column), so its DROP TYPE and the closed question were added to the branch by hand before merge, plus a mirror regen (the drift check had passed with a stale migration mirror: the check does not cover that path). Follow-up candidate: a read-only catalog query command in backend/scripts/db/ so a headless worker can do D5-style discovery. T-6.4 queued and dispatched to dispatch-a.

T-6.4 (Sonnet, 29 turns, 116 s, 0.75 USD) closed on attempt 1: PR #105 -> task/T-6, CI green. Gap measured: the PR body the close composes is only 'Dispatched attempt N for <id>' — the implementation notes, AC list and run stats stay on the board, so the merger reads nothing useful on GitHub; the login-lock note of T-6.4 had to be posted as a PR comment by hand. Follow-up for the next hardening PR (with the backlog:watch exit): compose the PR body from the task (title, description summary, implementation notes, AC with evidence, attempt stats).

T-6 parent closed by hand (2026-09-08) because the dispatcher cannot dispatch a parent (see the 9.5 gap above): gates of the change run from the session over a temporary worktree of task/T-6 — 8.1 spec conformity (Opus, read-only): one absent item, the fourth sap-integration type; 8.2 security-review (Opus): no confirmed findings; 8.3 judgment-day: round 1 both judges confirmed the same CRITICAL (fourth type without DROP TYPE) plus three documentation warnings from judge A, fixed (cherry-pick of the two commits pushed to task/T-6.3 after PR #104 was merged, proposal/design/tasks wording nine columns / ten types, tasks.md 2.2 rewritten to db:generate --custom, tasks ticked with evidence); round 2 judge B clean, judge A one SUGGESTION (Spanish SQL comment) applied without re-judge; JUDGMENT: APPROVED. PR #107 task/T-6 -> main opened by hand with a composed body. Lessons: (1) a subtask PR merged by the person before a late follow-up push silently drops that push from the parent branch — the close should not push to a branch whose PR is already merged; (2) a backlog CLI command run with the shell cwd inside a worktree writes the board into THAT worktree — it produced a conflicting .backlog file on task/T-6, removed by hand; always run backlog from the main checkout (BACKLOG_CWD).

## Final summary (2026-09-08)
Change openspec/changes/add-backlog-task-dispatch, documentation in scripts/backlog/README.md (permission model, close steps, lanes, measurements). Phase 0 (2026-09-04): the full harness weighs 62K tokens; a local Qwen3.8-27B executor with a curated prompt solved a Minor task with TDD in 168 s and 0 tool failures. PRs: dispatcher #92 (initial), hardening #94 #95 #97 #98 #99 #100 #101; dispatched work: T-5 local -> #93; T-3 frontier path:sdd -> #96; T-6 Complex decomposition -> #102 #103 #104 #105 #106 into task/T-6, parent #107 to main. Manual checklist: 9.1 T-5; 9.2 T-3 (security path, frontier) plus T-6.5 (security-review ran headless) plus the guard-4 probe task; 9.3 T-5 attempts 1-2 Blocked and retried on the same branch; 9.4 T-6 split into T-6.1..6.5 by the worker, parent Blocked for review; 9.5 parent derived In Progress while children mixed, Done after all children Done and PR #107 merged; 9.6 backlog:watch T-5; 9.7 measured: compound lines split per segment, deny beats allow from any source and the read-only auto-allow, mid-rule * works only in glob form and is dead with :*. Open follow-ups for the next hardening PR: backlog:watch exits with the lock, PR body composed from the task, parent PR opened by the reconciler, the close must not push to a branch whose PR is merged, a task branch must never carry a .backlog file, a read-only catalog query command for headless discovery, guards.ts user-file relative path rules, core-back/dist staleness vs release, T-2 (frontier direct candidate), T-4 (not dispatchable: packages/cli).

AC evidence (2026-09-08): #1 T-5 local -> PR #93 (Blocked with reason on attempts 1-2); #3 board read/written only in the main checkout, the slots never touched .backlog (the one .backlog file that reached a branch came from a person's shell, not from a slot); #4 guards measured: no triage / tier-lane mismatch (T-6 subtasks), security path on local (probe task, archived), waiting on dependency (T-6.1 before the Depends-on fix) and slot capacity (unit-tested); #5 WIP saved on task/<id> before releasing the slot on every Blocked (T-5, T-6.1 attempt 1); #6 parent derivation observed Blocked -> In Progress -> Done on T-6; #7 backlog:watch T-5 tailed the rendered log (9.6). #2 PARTIAL: a headless frontier path:sdd task ran explore+propose and decomposed (T-6); apply/verify/judgment-day were then run per subtask (path:direct) and by a person for the parent; a single SDD task carried headless through verify and judgment-day to a PR is still unobserved (T-3 skipped the flow before the addendum fix). Candidate: T-2 as path:sdd.

Follow-up approved by the person (2026-09-08): GitHub 'Automatically delete head branches' is now ON for the repository (remote task branches vanish on merge). Layer 2 for the next hardening PR: in maintenance step 3 (merged PR -> Done) the reconciler deletes the LOCAL ref task/<id> with git branch -D (the slot is released and detached by then, so nothing has it checked out) and, if the remote branch still exists, git push origin --delete. Only on the transition to Done, never on Blocked (that branch holds the saved work for the retry). Test: a task moved to Done has neither ref afterwards; a task whose slot is still occupied is untouched.

## Follow-ups, consolidated (2026-09-08) — the single list to read before the next hardening change

Approved by the person for the next hardening PR (Medium, direct path, TDD + code-review):
1. backlog:watch <id> exits on its own when the lock of the task disappears, after flushing the last chunk of run.log (watch.ts followFile is an endless setInterval today).
2. The close composes the PR body from the task: title, description summary, implementation notes, AC with evidence, attempt stats (today: 'Dispatched attempt N for <id>').
3. The reconciler opens the parent PR (task/<parent> -> main) when every child is Done, the parent branch exists and no PR is open or merged for it; a parent is never dispatched (derivation reverts a hand-written Queued). Touches the lifecycle design: if it grows, judgment-day instead of code-review.
4. The close never pushes to a branch whose PR is already merged (late commits are silently dropped from the parent branch); on that case it Blocks with the reason.
5. On the transition to Done the reconciler deletes the local ref task/<id> (git branch -D; slot already released and detached) and the remote if it still exists; never on Blocked. GitHub 'Automatically delete head branches' is ON since 2026-09-08 as layer 1.
6. A task branch must never carry any version of a .backlog/ file (not even the one from main): the scope check or the close should refuse it; a person had to reset one to the merge-base by hand.

Recorded, not yet approved for a concrete PR:
7. guards.ts: a USER-file relative path rule (Edit(Documents/**)) reads as covered by Edit(./**) and is neither denied nor blocked; ancestor globs (../**, ~/**) fall through to a deny that would revoke the slot Edit(./**). Fix: resolve against the slot path; user path rules covered only by a bare grant. Plus the PATH_TOOLS vs FILE_TOOLS asymmetry and the conflict-comment wording; tests for the user-file bare Edit case.
8. A read-only catalog query command in backend/scripts/db/ so a headless worker can do D5-style discovery (T-6.3 and T-6.5 could not query the development database).
9. Board commit message names only the status transition; notes-only writes land as 'housekeeping'. Decide whether to list the touched task ids.
10. packages/core-back/dist is tracked and rebuilt only at release; the packager rewrites it on every regen. Verify the release process tolerates a stale dist between releases.

Next dispatched runs:
11. T-2 (IAM account edit form) as a frontier path:sdd single task: the missing evidence for AC #2 of this task (propose -> apply -> verify -> judgment-day headless to a PR).
12. T-4 is not dispatchable (it changes packages/cli, FORBIDDEN_PATHS on both lanes): work it in an interactive session in framework mode.

Decision (2026-09-08, the person): follow-up 3 of the consolidated list becomes option B — when every child of a Complex parent is Done, the reconciler queues the parent ONCE for a closing attempt on the frontier lane (path:sdd -> Opus) with a fixed brief: run the change's 8.x gates (spec conformity, security-review when the surface is touched, judgment-day) over the accumulated diff of the parent branch, tick tasks.md with evidence, no new implementation; the close then opens the PR task/<parent> -> main. Parent derivation must admit that state (all children Done, parent Queued/In Progress for its closing attempt, own PR not merged). A judgment-day that needs fixes ends in Blocked with the findings (headless invariant). Option A (reconciler opens the PR without gates) rejected: the harness makes judgment-day mandatory for Complex.

Follow-up 13, approved by the person (2026-09-08), for the next hardening PR: maintenance step 3 must also REVERT a hand-written Done whose PR GitHub does not report as merged — set the task back to In Progress with a comment naming the branch and the PR state; a Done with no branch/PR at all (a task never dispatched) is left alone. Prevents a false Done from propagating to the parent derivation, the option-B closing attempt and the branch deletion. Rule for people: by hand only Blocked and To Do (and Queued to start); Done is written by the reconciler when the PR is merged.

## Cierre de los AC #2 y #7 (2026-09-09)

AC #2 recompuesto por decision de la persona, via (a). El enunciado original pedia judgment-day dentro del recorrido de una tarea SDD, y eso es inalcanzable por construccion: el harness asigna judgment-day al tier Complex y una pasada de /code-review al tier Medium, y una Complex se descompone en subtareas (medido en T-6). El enunciado nuevo separa las dos mitades y se limita a lo que una pieza SDD demuestra.

Evidencia: T-29, tier:medium, lane:frontier, path:sdd, una sola pieza, creada y encolada el 2026-09-09. Intento 1 sin bloqueos, 44 turnos, 29 min, 16.72 USD. Change reject-null-elements-in-array-columns con proposal, design, spec y tasks; implementacion con TDD; dos revisiones independientes en contexto fresco (conformidad de spec y defectos) con 8 hallazgos aplicados; tests 8 -> 21; openspec validate --strict verde. PR #122 a main con CI en verde, fusionada a las 19:10. El reconciliador la movio a Done a las 19:14 y borro la rama local y la remota. Ciclo completo sin intervencion humana salvo el merge.

Medido en el mismo run: judgment-day NO corrio, con cero llamadas a jd-judge-a y jd-judge-b en stream.jsonl. Es la conducta correcta para tier:medium.

Pendiente, y fuera de este AC: observar judgment-day headless. Corresponde al intento de cierre de un padre Complex (opcion B de T-8), cuyo brief fijo lo incluye. Sin observar todavia y sin tarea abierta.

AC #7 recompuesto sobre una medicion del 2026-09-09. run.log se escribe una sola vez, en finish() (attempt.ts:168, unico llamante en entry.ts:646), y watch.ts:313 sigue ese fichero: durante el intento el watcher no muestra nada. Lo que si funciona, y esta medido, es la salida automatica cuando desaparece el lock (punto 1 de T-8). El renderizado en vivo queda registrado en T-30.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 05:54
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-1/, y con updated_date de hace 19.5h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Dispatcher headless completo: carril local y frontera, guards, slots, cierre, derivacion de padre y observabilidad. Cerrada el 2026-09-09 con el ciclo medido de punta a punta en T-29: encolada, despachada, PR #122, merge y Done automatico del reconciliador. Dos AC recompuestos con la medicion real. El #2 separa lo que demuestra una pieza SDD de la puerta judgment-day del tier Complex. El #7 refleja que el watcher sale solo pero no renderiza en vivo, pendiente en T-30.
<!-- SECTION:FINAL_SUMMARY:END -->
