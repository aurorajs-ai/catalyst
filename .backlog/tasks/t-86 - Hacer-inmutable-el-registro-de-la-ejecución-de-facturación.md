---
id: T-86
title: Hacer inmutable el registro de la ejecución de facturación
status: In Progress
assignee: []
created_date: '2026-09-14 13:58'
updated_date: '2026-09-15 17:32'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-85
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario de edición de una ejecución de facturación deja cambiar a mano campos que escribe el motor: `period`, `cycle`, `state`, `launchedByAccountId`, `failureReason`, `startedAt`, `finishedAt` y `cancelledAt`. Editar `state` contradice la máquina de estados y tocar `period` rompe BR-BILLER-009, que garantiza una sola ejecución vigente por periodo.

Evidencia: medido el 2026-09-14. `cliter/biller/billing-run.aurora.yaml` solo marca `readOnly: true` cinco campos (líneas 67-90: los cuatro contadores y `parameters`); `excludedOperations` (línea 140) quita únicamente count, getRaw, max, min, sum y upsert, así que la API expone crear, editar y borrar ejecuciones.

Hecho cuando: un operador no puede alterar por API ni por pantalla ningún campo que escribe el motor, y el propio motor sigue escribiéndolos.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/biller/billing-run.aurora.yaml
- backend/src/@app/biller/billing-run/
- backend/src/@api/biller/billing-run/
- frontend/src/app/domains/admin/apps/biller/billing-run/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ningún campo escrito por el motor acepta escritura de cliente, ni en create ni en update
- [ ] #2 El motor sigue escribiendo estado, contadores y marcas de tiempo: el lanzamiento, el cierre y el reintento funcionan igual
- [ ] #3 La pantalla de la ejecución deja de ofrecer edición de esos campos
- [ ] #4 Queda escrito qué operaciones de escritura expone el módulo y por qué
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
