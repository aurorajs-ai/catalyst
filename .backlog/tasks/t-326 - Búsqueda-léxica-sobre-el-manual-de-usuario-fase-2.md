---
id: T-326
title: Búsqueda léxica sobre el manual de usuario (fase 2)
status: Done
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-29T12:32:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-325
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: low
type: feature
ordinal: 198001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El usuario necesita encontrar la sección que responde a su pregunta escribiéndola en su idioma. Esta fase añade una búsqueda léxica en el backend detrás de un puerto, con lematizador del idioma, filtrada por permiso, y registra las búsquedas fallidas para decidir con evidencia si hace falta búsqueda semántica.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 7 de tasks.md).

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/

Files to touch:
- backend/src/@aurora/modules/manual/
- backend/src/@config/manual/
- backend/test/acceptance/manual/
- frontend/src/@aurora/modules/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una palabra flexionada encuentra su sección en el idioma del manual
- [x] #2 La búsqueda no devuelve secciones de pantallas sin permiso; sin token responde 401
- [x] #3 El motor está detrás de un puerto y el handler no importa tipos del motor
- [x] #4 Las búsquedas sin resultado o sin clic se registran sin identificar al usuario
- [x] #5 El panel de ayuda tiene la caja de búsqueda
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; cambio Complex por SDD en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #573
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T12:16:00Z

---

Evidencia de los criterios de aceptación (PR #573):
- #1: adaptador con lematizador es/en en backend/src/@aurora/modules/manual/orama/manual-orama-search-engine.ts; e2e backend/test/acceptance/manual/manual-search.e2e-spec.ts: «bloquear cuenta» encuentra «se bloquean las cuentas».
- #2: filtro isManualChapterAllowed en backend/src/@aurora/modules/manual/application/manual-search.handler.ts:50; @Auth() en resolvers/manual-search.resolver.ts:13; el e2e comprueba 401 sin token y que una cuenta sin permiso no recibe la sección.
- #3: puerto en domain/manual-search-engine.port.ts; el handler solo importa ../domain/index.js; adaptador cableado en backend/src/@config/manual/manual.providers.ts; protegido por manual-engine-isolation.spec.ts.
- #4: application/manual-search-log.ts (event, reason, query, lang, at; sin principal); no-result en manual-search.handler.ts; no-click en manual-report-search-no-click.handler.ts, disparado por frontend/src/@aurora/modules/manual/manual-search.service.ts antes de la siguiente búsqueda o al cerrar el panel.
- #5: caja de búsqueda en frontend/src/@aurora/modules/manual/manual-help-panel.component.ts; spec manual-help-panel-search.component.spec.ts.
Tests: unit backend 9 ficheros/47 tests; frontend 7 ficheros/51 tests; e2e 2 ficheros/15 tests. Prettier limpio; barrels lint sin avisos en manual. /security-review sin hallazgos altos; judgment-day APPROVED en la ronda 3.

---

created: 2026-10-29T12:32:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
