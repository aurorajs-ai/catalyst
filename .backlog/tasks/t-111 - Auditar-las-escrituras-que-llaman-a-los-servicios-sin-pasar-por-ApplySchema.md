---
id: T-111
title: Auditar las escrituras que llaman a los servicios sin pasar por @ApplySchema
status: In Progress
assignee: []
created_date: '2026-09-17 08:42'
updated_date: '2026-09-17 18:26'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-10
dependencies: []
references:
  - T-103
  - 'https://github.com/avvale/aurora-catalyst/pull/241'
priority: high
type: spike
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un handler de negocio que llama directamente a un servicio escribe sin validar ni normalizar. Los decoradores `@ApplySchema` y `@Sanitize` viven en la frontera del handler CRUD, así que ese camino los salta. El valor llega crudo a la base de datos, y el tipo declarado en el YAML deja de ser un contrato.

Evidencia: medido en T-103 (PR #241). El cierre de un lote escribe `new Date().toISOString()` en `endDate` a través de `updatePositionByIdService` (`production-planning-close-production-order-position.handler.ts:60` y `:63`), sin pasar por el handler decorado. En el legacy esto era imposible: el value object vivía en el dominio y ningún camino lo esquivaba. El valor `2026-06-10 15:20:41+00` que paró la facturación tampoco pasó por `DateTypeHandler`, porque un valor validado tendría la hora a cero.

Hecho cuando: existe el inventario de esas escrituras, con su riesgo por campo, y una propuesta de dónde debe vivir la normalización para que ningún camino la salte.

Test command: pnpm --filter aurora-back test -- production-planning

Files to touch:
- backend/src/@app/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe el inventario de handlers que escriben por servicio sin pasar por un handler decorado, con fichero y línea, y el campo que escribe cada uno
- [ ] #2 Cada entrada declara qué validación o normalización se salta y qué valor incorrecto podría persistir, con una medición que lo demuestre
- [ ] #3 La propuesta dice dónde debe vivir la normalización para que ningún camino la esquive, con sus alternativas y su coste; la decisión la toma una persona
- [ ] #4 Queda registrado si el valor `15:20:41` de `device.deregisteredAt` proviene de uno de esos caminos o de una importación externa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
