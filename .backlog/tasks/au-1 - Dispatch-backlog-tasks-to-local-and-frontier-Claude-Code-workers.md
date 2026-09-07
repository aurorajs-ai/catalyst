---
id: AU-1
title: Dispatch backlog tasks to local and frontier Claude Code workers
status: In Progress
assignee: []
created_date: '2026-09-05 23:37'
updated_date: '2026-09-07 15:57'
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
<!-- SECTION:NOTES:END -->
