---
id: T-371
title: >-
  El asistente rellena el formulario de una acción guiada con los datos de la
  pregunta
status: In Progress
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-08T08:35:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-370
priority: medium
type: feature
ordinal: 243001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente abre el formulario de una acción guiada, pero el usuario tiene que escribir otra vez los datos que ya dijo en la pregunta («crea una cuenta para Juan»).

Evidencia: T-338 aplazó la fase B (relleno de campos) al change futuro add-guided-action-prefill; ToolsAssistantAction solo lleva actionId, kind, label, route y tourId, sin datos de campos.

Hecho cuando: el asistente propone una acción con los valores que saca del texto, el ejecutor del framework los escribe en el formulario abierto y nunca guarda nada; solo el asistente usa el relleno, la paleta de comandos no. Change OpenSpec: add-guided-action-prefill. Depende del catálogo y del ejecutor de add-command-palette.

Test command: pnpm --filter aurora-back test src/@app/tools/assistant-conversation/

Files to touch:
- openspec/changes/add-guided-action-prefill/
- backend/src/@app/tools/assistant-conversation/
- backend/src/@aurora/modules/manual/
- frontend/src/@aurora/modules/
- frontend/src/app/domains/admin/apps/tools/assistant/
- scripts/manual/
- cliter/tools/manual/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El asistente propone una acción guiada con los valores de los campos que saca de la pregunta
- [ ] #2 Solo se rellenan campos que la acción declara, y el backend valida los valores antes de devolverlos
- [ ] #3 El ejecutor del framework escribe los valores en el formulario abierto y nunca guarda
- [ ] #4 La paleta de comandos no usa el relleno
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
