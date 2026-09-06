---
id: AU-1
title: Dispatch backlog tasks to local and frontier Claude Code workers
status: In Progress
assignee: []
created_date: '2026-09-05 23:37'
updated_date: '2026-09-06 00:05'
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
<!-- SECTION:NOTES:END -->
