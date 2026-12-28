---
id: T-435
title: Palabra de activación «Aurora» para la sesión de voz
status: To Do
assignee: []
created_date: '2026-11-22T08:28:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.744Z'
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
priority: low
type: feature
ordinal: 309001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la sesión de voz de T-433 se abre y se cierra a mano, como en Claude Desktop. El PRD doc-16 pide además la palabra de activación «Aurora». Se aplazó en `/openspec-explore` de T-433 (2026-11-22).

Motivo del aplazamiento, medido: los modelos preentrenados de openWakeWord son CC BY-NC-SA (no comerciales), su entrenamiento oficial solo cubre inglés y no hay un port oficial para el navegador.

Primer paso: revisión de licencias y una prueba en español antes de diseñar nada.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Licencias del modelo y del entrenamiento revisadas, con su compatibilidad comercial
- [ ] #2 Prueba en español medida antes de diseñar la integración
- [ ] #3 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
