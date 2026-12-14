---
id: T-458
title: 'Contexto de petición: actor, tenant y correlation-id en cualquier capa'
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:21Z'
updated_date: '2026-12-14T12:11:57Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-35
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-17 -
    PRD-—-Auditoría-de-datos-y-monitorización-de-integraciones.md
priority: high
type: feature
ordinal: 332001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el interceptor de llamadas salientes (P3) y el escritor de auditoría (P2) no tienen acceso a la petición entrante; los workers, schedulers y listeners no tienen ningún contexto. Sin actor, tenant ni correlation-id no hay auditoría útil.
Evidencia: no existe AsyncLocalStorage ni correlation-id en backend/src ni en packages/core-back/src; add-biller-billing-run-pipeline/design.md (D9) documenta que los procesos en segundo plano no tienen auditing meta. PRD doc-17, pieza P1.
Hecho cuando: cualquier capa lee actor, impersonatedBy, tenant y correlation-id del contexto de la petición o del proceso, sin pasarlos por parámetro.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/
- backend/src/@aurora/
- backend/src/main.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe un contexto asíncrono por petición con actor, impersonatedBy, tenant y correlation-id, legible desde cualquier capa sin pasarlo por parámetro
- [ ] #2 Cada petición entrante REST o GraphQL tiene un correlation-id
- [ ] #3 Los workers BullMQ, schedulers y listeners tienen contexto, con un actor de sistema declarado
- [ ] #4 La propuesta pasa la Architectural Artifact Gate con consentimiento explícito del humano
- [ ] #5 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Criterio #5 (rama task/T-458): procesos sin cambios (processes:validate y manual:compile OK; la rama no toca pantallas ni blueprint/). Reglas de negocio sin cambios: br:check --branch empareja 85 reglas por ruta; ninguna cambia de comportamiento (proposal.md: 5 'mantiene').
<!-- SECTION:NOTES:END -->
