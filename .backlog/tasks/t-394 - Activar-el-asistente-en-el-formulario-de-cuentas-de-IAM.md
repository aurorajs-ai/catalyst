---
id: T-394
title: Activar el asistente en el formulario de cuentas de IAM
status: Done
assignee: []
created_date: '2026-11-12T19:10:00Z'
updated_date: '2026-11-12T20:20:00Z'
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

Evidencia: blueprint/iam/account.module.yaml no declara hasAssistant: true, así que el manual compilado deja la acción create-account con "prefill": [] (backend/src/assets/manual/manual.es.json).

Hecho cuando: el asistente puede proponer la acción create-account con el tipo de cuenta preseleccionado y el formulario lo aplica.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/**/*.spec.ts --watch=false

Files to touch:
- blueprint/iam/account.module.yaml
- frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 blueprint/iam/account.module.yaml declara hasAssistant: true y el formulario regenerado se registra en AssistedFormService sin perder las personalizaciones
- [x] #2 Tras pnpm manual:compile, la acción create-account lleva en prefill el campo type con las opciones USER y SERVICE
- [x] #3 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios:
- AC1: blueprint/iam/account.module.yaml:9 hasAssistant: true; account-form.component.ts registra en AssistedFormService (formulario en excludedFiles, registro a mano); personalizaciones intactas (juez).
- AC2: manual.es.json create-account prefill = type[USER,SERVICE], isActive (hasAddChildTenants excluido con hasAssistant: false, decisión del usuario).
- AC3: procesos de iam — sin cambios (pnpm processes:validate OK, el diff no cambia ningún recorrido); reglas de iam — sin cambios (br:check solo lista reglas de backend de account; el diff no toca el servidor).

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva; toca un BC del framework y el usuario decidió el campo oculto
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #701

DoD 1 sin marcar: el comando declarado (iam/account/**) da 1 fallo previo ajeno al cambio (account-profile-dialog › initials), que también falla en main; account-form.component.spec.ts pasa 74/74.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-12T20:20:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
