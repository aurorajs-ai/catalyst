---
id: T-203
title: El panel del operador muestra los eventos de todos sus lotes vivos
status: Done
assignee: []
created_date: '2026-09-25 23:23'
updated_date: '2026-09-27 16:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
references:
  - T-202
priority: medium
type: feature
ordinal: 78001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Surgida en la sesión de pulido T-202. Hoy el operador tiene que elegir un lote en production-dashboard para ver eventos: la consulta (buildDashboardEventsConstraint) filtra por UN productionOrderPositionId. El operador necesita ver, nada más entrar, los eventos en curso y los finalizados en las últimas 72 h de TODOS sus lotes vivos (los que le envía el socket: PROVISIONED/IN_PROGRESS/ON_HOLD asignados a su cuenta por la m2m accounts). Elegir un lote NO filtra la lista: la lista de lotes solo sirve para crear un evento sobre ese lote. Cuando un perfil administrativo cierra un lote, el lote y sus eventos desaparecen del listado del operador (el lote sale del socket). Cada tarjeta muestra el producto y el código de SU lote, no los del lote seleccionado. La regla se documenta como BR-PROD-EVENT-002 (Workflow C del catálogo, tras implementar).

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/production-dashboard/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/production-dashboard/
- blueprint/production-planning/business-rules/production-order-position-event.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al entrar en production-dashboard se ven los eventos en curso y los finalizados en las últimas 72 h de todos los lotes vivos del operador, sin elegir lote
- [x] #2 Elegir un lote no filtra la lista de eventos; solo fija el lote sobre el que se crea un evento
- [x] #3 Cuando un lote sale del socket (cerrado por un perfil administrativo), sus eventos desaparecen del listado del operador
- [x] #4 Cada tarjeta muestra el producto y el código de su propio lote
- [x] #5 BR-PROD-EVENT-002 está documentada en blueprint/production-planning/business-rules/production-order-position-event.md y pnpm br:validate pasa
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
Evidencia de criterios (rama task/T-203, rebasada sobre main el 2026-09-27):
- #1: production-dashboard.component.ts, effect sobre liveIdsKey que llama a refreshEvents() al entrar; buildDashboardEventsConstraint en production-dashboard.derive.ts consulta IN(ids vivos) con ventana de 72 h o endAt nulo.
- #2: selectBatch ya no llama a refreshEvents(); onCreateEvent usa selectedBatch solo como destino; event-list se pinta sin la entrada batch.
- #3: el cambio del conjunto de ids vivos relanza refreshEvents con el conjunto reducido; conjunto vacio = lista vacia sin consulta; specs de production-dashboard.component.spec.ts lo cubren. disconnect() del servicio del socket vacia positions (commit 1b46f0601) para que el siguiente operador no consulte los lotes del anterior.
- #4: event-list.component.ts resuelve producto y codigo desde event.productionOrderPosition; el fragment de evento anade productionOrderHeader.product.
- #5: BR-PROD-EVENT-002 en blueprint/production-planning/business-rules/production-order-position-event.md; pnpm br:validate: 26 archivos, 0 errores, 0 warnings.
Verificacion: tests acotados 4 ficheros / 45 tests en verde; Prettier limpio en el diff salvo aurora.types.ts (codegen, tampoco cumple en main); hr:lint-barrels sin violaciones en el diff. Revision: judgment-day (un juez) con conformidad 5/5 y un aviso real verificado y corregido, re-juicio aprobado; /code-review medium sin hallazgos.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/332

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #332
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-26 23:27
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-203/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-27 15:51
---
Retomada en sesión interactiva el 2026-09-27: la rama task/T-203 tiene el trabajo commiteado; falta rebase sobre main, verificación, criterios y PR.
---

created: 2026-09-27 16:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
