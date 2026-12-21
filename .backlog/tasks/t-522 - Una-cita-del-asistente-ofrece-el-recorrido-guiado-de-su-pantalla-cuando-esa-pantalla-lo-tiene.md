---
id: T-522
title: >-
  Una cita del asistente ofrece el recorrido guiado de su pantalla cuando esa
  pantalla lo tiene
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-21T19:09:58Z'
updated_date: '2026-12-21T20:22:03Z'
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
- [x] #1 Junto a una cita cuya pantalla declara un recorrido guiado, el chat del asistente ofrece una acción que abre esa pantalla y empieza su recorrido desde el primer paso
- [x] #2 Junto a una cita cuya pantalla no declara recorrido, el chat muestra solo el enlace de la cita
- [x] #3 El modelo no nombra ningún recorrido y el puerto del asistente no cambia: el enlace sale de las declaraciones (sección, capítulo, ruta, recorrido)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. ToolsAssistantService: computed that maps each citation chapterId to its chapter in ManualService.index(); a citation offers the tour only when the chapter has route and tour. No change to ManualService or to the backend port.
2. ToolsAssistantService.startCitationTour(citation): GuidedActionRunner.run({ id: chapterId, route, kind: 'open', tourId: tour.id }, { withTour: true }) — reuses the existing navigate-then-start path.
3. Chat template: beside each citation with a tour, an xs button (new i18n key in frontend/public/i18n/tools/en.json and es.json); a citation without a tour keeps only its link.
4. TDD: failing tests first in tools-assistant.service.spec.ts and tools-assistant-chat.component.spec.ts.
5. Gates: one blind judge (judgment-day, single-judge, acceptance criteria as checklist, dual verdict) + /code-review medium; then PR to main.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (commit c9a2af92dc, rama task/T-522):
- CA #1: tools-assistant.service.ts:151-160 (citationTourActions) y :400-412 (startCitationTour → GuidedActionRunner.run con withTour); control junto a la cita en tools-assistant-chat.component.ts:290-311. Tests: 'opens the screen and starts the tour from the first step, reporting nothing' y 'offers a tour control beside a citation whose screen declares a tour'.
- CA #2: @if (assistant.hasCitationTour(citation)) en el chat; tests 'shows only the link for a citation whose screen declares no tour', 'has no tour when the chapter declares no tour' y 'has no tour when the chapter declares a tour but no route'.
- CA #3: el enlace sale de ManualService.index() (capítulo → ruta → recorrido); sin cambios en backend, GraphQL ni aurora.types.ts. Regla nueva BR-TOOLS-ASSISTANT-USAGE-013 (decisión del dueño: el recorrido de una cita no es una acción guiada; la 004 no cambia).
- DoD #1: 330 tests del asistente en verde con el comando de la tarea. DoD #2: Prettier y hr:lint-barrels sin violaciones en los ficheros staged (hook pre-commit).
- Revisión: juez ciego (conformidad 3/3 presente) + /code-review medium; corregidos el conflicto con la 004 (regla 013) y el control activo durante una acción ([disabled]); re-juicio acotado sin hallazgos graves. JUDGMENT: APPROVED.

PR: https://github.com/aurorajs-ai/catalyst/pull/10

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #10
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T20:22:03Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
