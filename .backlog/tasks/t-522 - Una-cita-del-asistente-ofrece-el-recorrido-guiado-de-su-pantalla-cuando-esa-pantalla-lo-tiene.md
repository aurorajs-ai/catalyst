---
id: T-522
title: >-
  Una cita del asistente ofrece el recorrido guiado de su pantalla cuando esa
  pantalla lo tiene
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-21T19:09:58Z'
updated_date: '2026-12-21T19:14:07Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/6
priority: low
type: feature
ordinal: 394001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente cita secciones del manual, pero no ofrece el recorrido guiado de la pantalla citada. El usuario tiene que abrir la pantalla y buscar el recorrido en el panel de ayuda.

Origen: requisito escrito el 2026-10-29 para el change add-in-app-user-manual (tarea 8.6 de ese change). Su commit llegó a la rama 31 segundos después de fusionar la PR #576 del repositorio archivado y nunca entró en main; el change se archivó el 2026-10-30 sin él. Se recuperó como PR #6 del repositorio nuevo, que se cerró al crear esta tarea.

Regla de diseño del requisito original: el enlace de la cita al recorrido sigue lo que ya está declarado (sección → capítulo → ruta de la pantalla → recorrido de esa pantalla). El modelo nunca nombra un recorrido y el puerto del asistente no cambia.

Hoy las citas se muestran en frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant-chat.component.ts (assistant-citation) y se abren con ToolsAssistantService.openCitation.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/tools/assistant/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Junto a una cita cuya pantalla declara un recorrido guiado, el chat del asistente ofrece una acción que abre esa pantalla y empieza su recorrido desde el primer paso
- [ ] #2 Junto a una cita cuya pantalla no declara recorrido, el chat muestra solo el enlace de la cita
- [ ] #3 El modelo no nombra ningún recorrido y el puerto del asistente no cambia: el enlace sale de las declaraciones (sección, capítulo, ruta, recorrido)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. ToolsAssistantService: computed that maps each citation chapterId to its chapter in ManualService.index(); a citation offers the tour only when the chapter has route and tour. No change to ManualService or to the backend port.
2. ToolsAssistantService.startCitationTour(citation): GuidedActionRunner.run({ id: chapterId, route, kind: 'open', tourId: tour.id }, { withTour: true }) — reuses the existing navigate-then-start path.
3. Chat template: beside each citation with a tour, an xs button (new i18n key in frontend/public/i18n/tools/en.json and es.json); a citation without a tour keeps only its link.
4. TDD: failing tests first in tools-assistant.service.spec.ts and tools-assistant-chat.component.spec.ts.
5. Gates: one blind judge (judgment-day, single-judge, acceptance criteria as checklist, dual verdict) + /code-review medium; then PR to main.
<!-- SECTION:PLAN:END -->
