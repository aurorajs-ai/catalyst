---
id: T-434
title: >-
  Operaciones con efectos por voz: confirmación programática y verificación del
  hablante
status: To Do
assignee: []
created_date: '2026-11-22T08:28:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.641Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-433.1
references:
  - T-433
documentation:
  - >-
    .backlog/docs/doc-16 -
    PRD-—-Canal-de-voz-del-asistente-perfil-local-y-perfil-servicio.md
priority: medium
type: feature
ordinal: 308001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el canal de voz (T-433) solo da respuestas y acciones guiadas. El PRD doc-16 pide además operaciones con efectos por voz. Se aplazó a un change propio en `/openspec-explore` de T-433 (2026-11-22).

Alcance: operaciones con efectos desde el asistente, confirmación programática y verificación del hablante (ECAPA/SpeechBrain).

Restricción registrada: un «sí» hablado es entrada STT no fiable y nunca cuenta como confirmación sin una validación determinista en código.

Evidencia y contexto: `openspec/changes/add-assistant-voice-channel/proposal.md` (Out of scope) y doc-16.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ninguna operación con efectos se ejecuta por voz sin una confirmación validada de forma determinista en código
- [ ] #2 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #3 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #4 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
