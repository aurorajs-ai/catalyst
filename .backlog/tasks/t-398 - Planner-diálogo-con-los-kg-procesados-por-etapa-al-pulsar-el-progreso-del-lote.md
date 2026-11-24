---
id: T-398
title: >-
  Planner: diálogo con los kg procesados por etapa al pulsar el progreso del
  lote
status: Done
assignee: []
created_date: '2026-11-13T18:58:00Z'
updated_date: '2026-11-13T22:35:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
milestone: m-24
dependencies: []
references:
  - blueprint/production-planning/business-rules
priority: medium
type: feature
ordinal: 270001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el planner (production-planning/planner), la tarjeta de cada lote solo muestra el porcentaje de avance (arco de progreso). El planificador no puede ver cuántos kg han pasado por cada etapa del lote sin salir del tablero.

Evidencia: petición del propietario del producto (2026-11-13), con captura de la tarjeta 2026/0004/1. El planner no consulta los eventos de la posición (planner.graphql.ts solo pide totalWeight/totalProcessedWeight).

Hecho cuando: al pulsar el arco de progreso de una tarjeta se abre un diálogo Spartan, bien maquetado, que lista cada proceso con peso del lote y sus kg.

Decisiones tomadas con el propietario:
- Se agrupa por processId la suma de totalWeight de los eventos de la posición; aparece todo proceso con peso > 0, con el nombre del proceso en BD (no una lista fija de etapas).
- Un proceso sin peso no aparece. Si ningún proceso tiene peso, el diálogo muestra un estado vacío.
- Pesos en gramos en BD; se muestran en kg con el pipe GramsToKg existente.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/planner/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/planner/
- frontend/public/i18n/production-planning/es.json
- frontend/public/i18n/production-planning/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El arco de progreso de cada tarjeta del planner es pulsable (botón accesible por teclado) y su pulsación no inicia un arrastre CDK
- [x] #2 Al pulsarlo se abre un diálogo Spartan con el código del lote y una fila por proceso: nombre del proceso y suma de kg de los eventos de ese proceso en la posición
- [x] #3 Solo aparecen los procesos con peso > 0; sin ningún peso, el diálogo muestra un estado vacío traducido
- [x] #4 Los eventos se consultan al abrir el diálogo (carga perezosa), no en la carga inicial del tablero
- [x] #5 La agregación por proceso es una función pura con test que falla si se rompe la suma, el filtro de peso > 0 o el agrupamiento
- [x] #6 Textos nuevos en es.json y en.json de production-planning
- [x] #7 Revisión visual del diálogo en el navegador (tema claro y oscuro) aprobada por el propietario
- [x] #8 Procesos y reglas de negocio de production-planning revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-398, commit 1e679d5bc; P = frontend/src/app/domains/admin/apps/production-planning/planner):
- #1 P/features/planner.component.ts: el arco va dentro de un <button type="button"> con aria-label (código + porcentaje). La tarjeta no es cdkDrag (solo los chips de operario), así que pulsar el arco no inicia un arrastre.
- #2 P/features/planner-process-weights-dialog.component.ts: diálogo Spartan abierto con HlmDialogService; título con el código del lote, descripción con el producto, una fila por proceso con nombre y kilogramsLabel.
- #3 P/data-access/planner-process-weights.derive.ts: filtro weightGrams > 0; estado vacío traducido (ProcessWeightsEmpty). Un error de carga muestra ProcessWeightsError (Apollo directo, porque queryGet convierte el error en []).
- #4 rxResource en el diálogo: la consulta getPositionEventWeightsQuery se lanza al abrirlo; planner.resolvers.ts sin cambios.
- #5 P/data-access/planner-process-weights.derive.spec.ts: suma, agrupación, filtro > 0 y orden; 25 tests del planner en verde.
- #6 frontend/public/i18n/production-planning/{es,en}.json: claves planner.ProcessWeights*.
- #7 Revisión visual aprobada por el propietario en sesión (2026-11-13), tras ajustar el efecto hover a un halo difuminado.
- #8 /processes:check: sin cambios (el diálogo no cambia pasos de plan-campaign). /business-rules:check: sin cambios (BR-PROD-EQUIPMENT-001/002 solo casan por ruta).
Revisión: judgment-day (1 juez) + /code-review medium; 5 hallazgos verificados y corregidos; re-juicio APPROVED.
Aplazado (sin incidente): queryGet (frontend/src/@aurora/modules/graphql/fetchers/query-get.ts:25) oculta errores GraphQL bajo errorPolicy 'all' para todos sus consumidores.

## Registro de ejecución

- **Modo:** supervisada — decisión del propietario: el criterio «bien maquetado» pedía revisión visual
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #706
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-13T22:35:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
