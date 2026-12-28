---
id: T-498
title: >-
  Consultas analíticas en el MCP: agregar, agrupar por periodo y ordenar por
  agregado
status: To Do
assignee: []
created_date: '2026-12-15T12:37:44Z'
updated_date: '2026-12-28T11:41:15Z'
field_updated_at:
  labels: '2026-12-28T11:41:15.269Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:mcp
milestone: m-36
dependencies: []
references:
  - T-467
priority: medium
type: feature
ordinal: 371001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: desde Claude no se pueden responder preguntas analíticas típicas («ventas por mes», «los 10 clientes con más ventas»). query_resource no expone aggregation, el DSL no agrupa por periodo y no permite ordenar por el alias de un agregado.
Evidencia: con T-467, Claude simula «ventas por mes» con 12 llamadas (52 para semanas); .claude/skills/catalyst-query-dsl/query-language.md: «no ordering by an aggregate's `as` alias».
Hecho cuando: Claude responde por el MCP una agregación agrupada por periodo y un top-N ordenado por agregado en una sola llamada, con los permisos de la cuenta.

Decisiones abiertas para /openspec-explore: granularidades (día, semana, mes, trimestre, año), zona horaria del corte de periodo (dateTime canónico) y validación en la lista cerrada de query-dsl-validator.

Test command: pnpm --filter @aurorajs.dev/core-back test src/domain/persistence/query-dsl/

Files to touch:
- packages/core-back/src/domain/persistence/query-dsl/
- packages/core-back/src/infrastructure/persistence/drizzle/
- packages/core-front/src/domain/persistence/query-dsl/
- backend/src/@app/mcp/
- backend/src/@api/mcp/
- .claude/skills/catalyst-query-dsl/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 query_resource expone aggregation y Claude lo usa en una sola llamada
- [ ] #2 El DSL agrupa por periodo (día, semana, mes, trimestre, año) con la zona horaria decidida en el diseño, igual en core-back y core-front
- [ ] #3 El DSL permite ordenar por el alias de un agregado (top-N)
- [ ] #4 Procesos y reglas de negocio de `mcp` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
