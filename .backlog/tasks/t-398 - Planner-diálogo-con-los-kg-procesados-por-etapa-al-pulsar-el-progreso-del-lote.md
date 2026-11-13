---
id: T-398
title: >-
  Planner: diálogo con los kg procesados por etapa al pulsar el progreso del
  lote
status: In Progress
assignee: []
created_date: '2026-11-13T18:58:00Z'
updated_date: '2026-11-13T18:58:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
milestone: m-24
dependencies: []
references:
  - cliter/production-planning/business-rules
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
- [ ] #1 El arco de progreso de cada tarjeta del planner es pulsable (botón accesible por teclado) y su pulsación no inicia un arrastre CDK
- [ ] #2 Al pulsarlo se abre un diálogo Spartan con el código del lote y una fila por proceso: nombre del proceso y suma de kg de los eventos de ese proceso en la posición
- [ ] #3 Solo aparecen los procesos con peso > 0; sin ningún peso, el diálogo muestra un estado vacío traducido
- [ ] #4 Los eventos se consultan al abrir el diálogo (carga perezosa), no en la carga inicial del tablero
- [ ] #5 La agregación por proceso es una función pura con test que falla si se rompe la suma, el filtro de peso > 0 o el agrupamiento
- [ ] #6 Textos nuevos en es.json y en.json de production-planning
- [ ] #7 Revisión visual del diálogo en el navegador (tema claro y oscuro) aprobada por el propietario
- [ ] #8 Procesos y reglas de negocio de production-planning revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
