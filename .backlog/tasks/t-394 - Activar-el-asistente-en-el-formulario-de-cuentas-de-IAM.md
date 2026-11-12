---
id: T-394
title: Activar el asistente en el formulario de cuentas de IAM
status: In Progress
assignee: []
created_date: '2026-11-12T19:10:00Z'
updated_date: '2026-11-12T19:10:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
dependencies: []
priority: medium
type: enhancement
ordinal: 266001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al preguntar al asistente «¿cómo puedo crear una cuenta de servicio?» ofrece ir al formulario, pero no preselecciona el tipo SERVICE.

Evidencia: cliter/iam/account.module.yaml no declara hasAssistant: true, así que el manual compilado deja la acción create-account con "prefill": [] (backend/src/assets/manual/manual.es.json).

Hecho cuando: el asistente puede proponer la acción create-account con el tipo de cuenta preseleccionado y el formulario lo aplica.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/**/*.spec.ts --watch=false

Files to touch:
- cliter/iam/account.module.yaml
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 cliter/iam/account.module.yaml declara hasAssistant: true y el formulario regenerado se registra en AssistedFormService sin perder las personalizaciones
- [ ] #2 Tras pnpm manual:compile, la acción create-account lleva en prefill el campo type con las opciones USER y SERVICE
- [ ] #3 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
