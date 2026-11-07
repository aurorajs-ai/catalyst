---
id: T-368
title: Una entidad puede tener una máquina de estados por campo
status: In Progress
assignee: []
created_date: '2026-11-05T19:37:00Z'
updated_date: '2026-11-07T13:11:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
dependencies: []
priority: medium
type: enhancement
ordinal: 240001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entidad solo puede tener una máquina de estados. La factura ya usa la suya en stateId y necesita otra para el estado que informa el ERP (contabilizada, pagada, anulada).
Evidencia: state-machine-machine.aurora.yaml (entityType con index unique: «a consuming entity has exactly one machine»); el registrador, el lector (findStateByCode) y el transicionador resuelven la máquina solo por entityType (backend/src/@bridges/automation/state-machine/adapters/).
Decisión de la sesión (2026-11-05): clave única compuesta entityType + field, donde field es la columna que gobierna la máquina (stateId, erpStatusId). Las máquinas actuales toman field = stateId. Consumidores hoy: fixture y purchase-invoice-header. Un futuro filtro por select en el listado (T-255) pedirá los estados de (entityType, field).

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs si cambia código espejado.

Test command: pnpm --filter aurora-back test src/@bridges/automation/ src/@app/automation/

Files to touch:
- cliter/automation/state-machine-machine.aurora.yaml
- cliter/automation/business-rules/state-machine.md
- cliter/automation/CONTEXT.md
- backend/src/@app/automation/state-machine-machine/
- backend/src/@api/automation/state-machine-machine/
- backend/src/@bridges/automation/state-machine/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/fixture/
- backend/.claude/skills/catalyst-automation/SKILL.md
- frontend/src/app/domains/admin/apps/automation/state-machine-machine/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una máquina se identifica por entityType + field, con índice único compuesto, y una migración asigna field = stateId a las máquinas que ya existen
- [ ] #2 El registrador, el lector y el transicionador reciben el campo y resuelven la máquina por entityType + field
- [ ] #3 Una misma entidad puede registrar dos máquinas en campos distintos, y una transición en una no cambia la otra
- [ ] #4 Los consumidores actuales (fixture y purchase-invoice-header) siguen funcionando con su máquina en stateId
- [ ] #5 La skill catalyst-automation documenta la clave entityType + field
- [ ] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
