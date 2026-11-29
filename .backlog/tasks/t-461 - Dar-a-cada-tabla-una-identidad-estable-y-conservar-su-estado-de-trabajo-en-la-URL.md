---
id: T-461
title: >-
  Dar a cada tabla una identidad estable y conservar su estado de trabajo en la
  URL
status: Blocked
assignee:
  - '@carlos'
created_date: '2026-11-28T09:12:48Z'
updated_date: '2026-11-29T09:17:26Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-11
dependencies: []
priority: high
type: feature
ordinal: 335001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el estado de trabajo de un listado (búsqueda, filtros, orden, página) se pierde al salir de la ruta o al recargar, y la configuración de columnas se guarda con una clave basada en `router.url`, que cambia con la query string y los ids y colisiona si una ruta tiene dos tablas.
Evidencia: `column-toggle.component.ts:37,439-441` (clave `au-data-table-state:<router.url>:<tableId>`, ningún listado generado pasa `tableId`); `use-paginated-data-table.ts` guarda el estado en señales sin persistencia; `table-filters.component.ts:174` no acepta valor inicial. Exploración del 2026-11-27/28 (plan de cuatro cambios: este, T-255, backend de vistas y gestor de vistas).
Hecho cuando: cada listado tiene un `tableId` estable `<bc>.<módulo>.<variante>` emitido por el generador, y su estado de trabajo vive en la URL con copia en `localStorage`, leído por un analizador estricto.

Allowed new artifacts: `tableId` emitido por la plantilla del listado (contrato de generación, consentido por el usuario el 2026-11-28); formato serializable del estado de la tabla y su codec de URL (parámetros legibles + árbol `filter` en base64url); analizador estricto con lista de permitidos.

Test command: pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/
- frontend/src/@aurora/components/data-table/
- frontend/src/@aurora/composables/
- frontend/src/app/domains/admin/apps/
- frontend/.claude/skills/catalyst-data-table-management/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La plantilla del listado emite un tableId <bc>.<módulo>.<variante> y todos los listados están regenerados con los .origin conciliados
- [ ] #2 La configuración de columnas de localStorage usa el tableId como clave, no router.url
- [ ] #3 Búsqueda, orden, página y tamaño se reflejan en los parámetros legibles search, sort, page y size, y los filtros en un parámetro filter con el árbol en base64url
- [ ] #4 El formato del árbol admite grupos AND/OR aunque la interfaz de este cambio solo produzca AND
- [ ] #5 Al entrar desde el menú sin parámetros, el listado restaura la última URL guardada de esa tabla en localStorage
- [ ] #6 Al recargar el navegador se conservan búsqueda, filtros, orden y página
- [ ] #7 El analizador usa lista de permitidos: rechaza columna no filtrable, operador no permitido, valor de tipo incorrecto, clave extra, profundidad y tamaño excesivos, sort no ordenable, page y size fuera de rango
- [ ] #8 Ante cualquier parte no válida se descarta todo el filtro, se avisa al usuario y se limpia la URL
- [ ] #9 El analizador tiene tests de tabla con entradas maliciosas
- [ ] #10 La skill de tablas documenta el tableId y el formato de los parámetros de URL
- [ ] #11 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #12 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #13 Revisión visual hecha por una persona
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-29T09:17:26Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-461/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
