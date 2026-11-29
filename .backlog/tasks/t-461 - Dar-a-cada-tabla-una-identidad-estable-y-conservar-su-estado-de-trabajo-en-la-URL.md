---
id: T-461
title: >-
  Dar a cada tabla una identidad estable y conservar su estado de trabajo en la
  URL
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-28T09:12:48Z'
updated_date: '2026-11-29T18:02:15Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-11
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/802
  - https://github.com/aurorajs-ai/docs/pull/23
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
- [x] #1 La plantilla del listado emite un tableId <bc>.<módulo>.<variante> y todos los listados están regenerados con los .origin conciliados
- [x] #2 La configuración de columnas de localStorage usa el tableId como clave, no router.url
- [x] #3 Búsqueda, orden, página y tamaño se reflejan en los parámetros legibles search, sort, page y size, y los filtros en un parámetro filter con el árbol en base64url
- [x] #4 El formato del árbol admite grupos AND/OR aunque la interfaz de este cambio solo produzca AND
- [x] #5 Al entrar desde el menú sin parámetros, el listado restaura la última URL guardada de esa tabla en localStorage
- [x] #6 Al recargar el navegador se conservan búsqueda, filtros, orden y página
- [x] #7 El analizador usa lista de permitidos: rechaza columna no filtrable, operador no permitido, valor de tipo incorrecto, clave extra, profundidad y tamaño excesivos, sort no ordenable, page y size fuera de rango
- [x] #8 Ante cualquier parte no válida se descarta todo el filtro, se avisa al usuario y se limpia la URL
- [x] #9 El analizador tiene tests de tabla con entradas maliciosas
- [x] #10 La skill de tablas documenta el tableId y el formato de los parámetros de URL
- [x] #11 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #12 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #13 Revisión visual hecha por una persona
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

- **Modo:** supervisada — tier:complex con cambio del contrato de generación (tableId en la plantilla del listado), decisión de arquitectura
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra (Blocked huérfano del reconciliador corregido a mano; extensión de Chrome reconectada)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #802
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-29T09:17:26Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-461/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

author: @carlos
created: 2026-11-29T13:32:13Z

---

Sesión interactiva viva en el worktree T-461 (rama task/T-461): vuelve a In Progress; el Blocked por «In Progress huérfano» no aplica.

Evidencia de los criterios marcados (rama task/T-461, HEAD e39c37e2d):
- #1: plantilla `__module_name__-list.component.ts.eta` emite `<bc>.<module>.list` (y `.embed` en modo embebido); listados regenerados por BC en 68541ca80..b063ec90f con `.origin` conciliados; arreglos de juicio en e39c37e2d.
- #2: `column-toggle.component.ts` guarda en `au-data-table-state:<tableId>` sin `router.url`; medido en el navegador (claves `businessPartnerPortal.legalEntityContact.list` y `.embed`).
- #3, #4: `serialize-working-state.ts` y `filter-tree-codec.ts` (nodos `and`/`or`, base64url) con sus specs.
- #5, #6: verificado en el navegador (tarea 16.3 de OpenSpec): retorno desde el menú y recarga conservan búsqueda, filtro, orden y página.
- #7, #8, #9: `parse-working-state.spec.ts` y `resolve-list-working-state.spec.ts` (tabla de entradas maliciosas, `__proto__`, filtro descartado entero con aviso y URL limpia).
- Specs de data-table y composables: 25 ficheros, 282 tests en verde; `pnpm cli:test` 5261 en verde; `ngc` sin errores.
- #10: `frontend/.claude/skills/catalyst-data-table-management/SKILL.md`, sección «Table Identity and Working State» (0a13bf4bd).
- #11: `framework` no tiene `blueprint/framework/`. `/processes:check --branch task/T-461`: catálogo válido; los 12 BC tocados solo reciben `tableId` y estado en la URL en el listado, sin pantalla nueva ni cambio de orden en ningún proceso → sin cambios. `/business-rules:check --branch task/T-461`: coinciden reglas BR-BPP-*, BR-TOOLS-*, BR-REPORT-* por ruta; ninguna cambia (el diff no toca su comportamiento, como declara el proposal; BR-REPORT-015 se mantiene) → sin cambios.
- Judgment Day: ronda 1 con dos jueces + /code-review high; ronda 2 con un juez → APPROVED.

---

author: @carlos
created: 2026-11-29T14:56:04Z

---

#13: revisión visual hecha en el navegador (app del worktree, puerto 4258) mientras la persona la observaba, y aprobada por ella el 2026-11-29. Comprobado: Países con search/sort/page en la URL, recarga y vuelta desde el menú conservan el estado; Etiquetas restaura la copia guardada con filtro; ocultar «Idioma» en los contactos embebidos de la sociedad no cambia la lista principal de contactos; `?filter=!!!&search=b` descarta el filtro, conserva la búsqueda, limpia la URL y muestra el aviso «Filtro descartado».

---

author: @carlos
created: 2026-11-29T17:12:16Z

---

#12: actualizada en https://github.com/aurorajs-ai/docs/pull/23 (commit 62e44b9, rama docs/table-identity-and-url-working-state). Escrita con `catalyst-docs-from-spec` desde el change archivado `openspec/changes/archive/2026-11-29-add-table-identity-and-url-working-state/`: concepto, guía y referencia nuevas del estado de trabajo de la tabla (en, es), referencia de composables e índices. `pnpm build` 214 páginas; `pnpm check:links` 478 enlaces, ninguno roto.

---

author: @carlos
created: 2026-11-29T17:22:01Z

---

DoD (HEAD 815642f70): #1 test acotado de la tarea 148 ficheros / 1872 tests en verde; #2 Prettier aplicado a 14 ficheros de frontend/ y espejo regenerado (`pnpm test:packager` 526 en verde), `hr:lint-barrels` sin violaciones blocking (solo avisos HR-BARRELS-005 en generados); #3 los 13 criterios marcados con evidencia. Pendiente #4: PR a main.

---

created: 2026-11-29T18:02:15Z

---

PR mergeado: tarea completada.

---

created: 2026-11-29T18:02:15Z

---

rama task/T-461 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
