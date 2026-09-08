---
id: AU-1
title: Dispatch backlog tasks to local and frontier Claude Code workers
status: In Progress
assignee: []
created_date: '2026-09-05 23:37'
updated_date: '2026-09-07 23:51'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
dependencies: []
references:
  - openspec/changes/add-backlog-task-dispatch
  - 'https://claude.ai/code/artifact/4658c42a-e8d4-469a-8679-fe893434b4f4'
  - 'https://claude.ai/code/artifact/7031d80f-662c-4d15-960b-b6c550d5c901'
  - 'https://claude.ai/code/artifact/641f72af-0371-4813-b2af-9206ee3a5099'
priority: high
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El harness de Aurora Catalyst solo se ejecuta en sesiones interactivas. Queremos encolar tareas en Backlog.md y que un dispatcher lance workers de Claude Code sin persona: un ejecutor local (Qwen en LM Studio) para tareas Minor y un orquestador headless (Sonnet/Opus) para el resto, con las puertas del harness recolocadas en creacion y cierre. Fase 0 medida el 2026-09-04: el harness completo pesa 62K tokens; un ejecutor local con prompt curado resuelve una Minor con TDD en 168 s y 0 fallos de herramienta. Diseno en el artifact Flujo Catalyst y en el PDF del usuario.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una tarea Minor con lane:local encolada se ejecuta en un slot aislado por el ejecutor local y termina en PR o en Blocked con motivo
- [ ] #2 Una tarea SDD con lane:frontier encolada recorre explore, propose, apply, verify y judgment-day en modo automatico y termina en PR
- [ ] #3 El estado de backlog se lee y escribe solo en el checkout principal; los slots nunca tocan su copia de .backlog
- [ ] #4 El dispatcher rechaza con Blocked las tareas sin triage, Complex en local y seguridad en local; deja en Queued las que esperan dependencias o slot
- [ ] #5 Al bloquear, el trabajo queda guardado en la rama task/<id> antes de liberar el slot
- [ ] #6 El estado del padre se deriva del de sus hijas con la precedencia Blocked > In Progress > Done > To Do
- [ ] #7 pnpm backlog:watch <id> muestra en directo el log renderizado del worker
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

9.1 Minor local -> PR: task AU-5 (Arr.hasSameValues), lane:local, Qwen3.8-27B. Attempt 3 opened PR #93 (https://github.com/avvale/aurora-catalyst/pull/93). Worker: TDD (red test first), 33 spec tests green, ACs ticked via worker-edit.ts; close: scope, prettier, declared test, Sonnet reviewer VERDICT: pass, PR.
9.3 Failure -> Blocked -> retry on the same branch: attempts 1 and 2 blocked with a cause (reviewer-failed: stale ANTHROPIC_API_KEY; open-pr-failed: stale GITHUB_TOKEN), work saved as WIP on task/AU-5 each time, retries reused the branch, attempt counter reached 3/3.
9.6 backlog:watch AU-5 followed the live stream and the final summary.
Fixes measured and applied on main (uncommitted, to go in a fix PR): dispatcher-owned writes carry BACKLOG_DISPATCH_ACTIVE and never spawn a pass; stderr captured on failures; onStatusChange/plist detach all stdio (Backlog.md holds the task lock while the callback's pipes are open); board writes retry 6x on "being modified by another process"; local lane --setting-sources user + deny composition (--bare does NOT skip settings; overlay Bash(python3 -c *) had leaked); envelope names the slot cwd; reviewer drops every ANTHROPIC_*; dispatcher gh calls drop GITHUB_TOKEN/GH_TOKEN; Edit(./**) measured as working.
Still unmeasured: mid-rule `*` wildcard in Bash rules; compound-line splitting; deny-beats-allow (9.7 on the first frontier task).

9.1 closed end to end: PR #93 merged by the person; the next reconciler pass moved AU-5 to Done (isPrMerged). Hardening PRs #94 and #95 merged; main carries the measured callback shape.

## 9.2 evidence (2026-09-07) — frontier, path:sdd, security path (AU-3)
Dispatched from the callback; Opus; 20 turns, 16 min, cost estimate 4.96 USD (cap 5 was still loaded for this run). Worker delegated to two Sonnet subagents, TDD on the backend handler (167 iam tests green), ticked the four ACs with notes, PR #96 opened (8 files, +419). 9.7 measured from its denials: compound lines are split and evaluated per segment (`ls && node -e` denied); a deny rule beats the read-only auto-allow (`find | head` denied); the declared test command was denied when piped (`| grep | tail`) — prompts now tell the worker to run it bare. Mid-rule `*` still unmeasured.
Gaps found: the worker skipped the SDD flow (no openspec change) and no /security-review ran despite editing iam/ — the addendum now makes the path label binding and names the security gate. `Files to touch` in the task declared a wrong frontend path (`modules/` instead of `domains/`); the worker used the real one. Personal claude.ai MCP connectors were visible to the worker — now denied on the frontier lane.

9.5 gap measured (2026-09-08): with all five children Done and merged into task/AU-6, re-queueing the parent AU-6 does nothing — the pass recomputes every parent BEFORE picking a Queued task (maintenance step 5, rule 4: all children Done + own PR not merged -> In Progress), so the hand-written Queued is reverted and outcome=no-queued-task. Nobody opens the parent's PR to main: design (e) says the parent integrates to main but names no actor. Options for the next hardening PR: (A, recommended) the reconciler opens the parent's PR mechanically when every child is Done, the parent branch exists and no PR is open or merged for it — the parent needs no worker, its diff is the union of the children; (B) let a Queued parent survive derivation so a worker runs the change's remaining gates and the close opens the PR. For AU-6 the gates 8.1/8.2/8.3 of the change run from the session over a temporary worktree and the PR to main is opened by hand.
<!-- SECTION:NOTES:END -->
