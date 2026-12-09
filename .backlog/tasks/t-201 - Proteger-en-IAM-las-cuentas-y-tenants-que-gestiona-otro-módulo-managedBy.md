---
id: T-201
title: Proteger en IAM las cuentas y tenants que gestiona otro módulo (managedBy)
status: Done
assignee: []
created_date: '2026-09-25 18:24'
updated_date: '2026-09-27 21:02'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-14
dependencies: []
priority: medium
type: feature
ordinal: 76001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el portal de partners crea tenants (uno por business partner) y cuentas (una por contacto con acceso al portal) en IAM. Desde las pantallas de IAM se pueden editar o borrar, y eso deja huérfanos o desincroniza el registro de origen en el portal.

Evidencia: `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts` crea el tenant con `IIamTenantWriter` y la cuenta con el adaptador `@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts`. Ni `iam/account` ni `iam/tenant` guardan qué módulo gestiona el registro.

Hecho cuando: `iam/account` e `iam/tenant` tienen el campo `managedBy` (varchar, admite nulo); si tiene valor, IAM rechaza editar y borrar el registro, y solo el módulo de origen lo modifica.

Decisiones ya tomadas: un único campo `managedBy` en lugar de `isChild` + `parentName` (el booleano se deriva de `managedBy IS NOT NULL`); `iam/role` no cambia. Queda por medir en `/opsx:explore`: si los adaptadores de `@bridges/iam` usan los mismos comandos que la API de IAM, lo que decide en qué capa vive el bloqueo.

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- blueprint/iam/account.aurora.yaml
- blueprint/iam/tenant.aurora.yaml
- backend/src/@app/iam/account/
- backend/src/@app/iam/tenant/
- backend/src/@api/iam/account/
- backend/src/@api/iam/tenant/
- backend/src/@bridges/iam/account/
- backend/src/@bridges/iam/tenant/
- backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
- frontend/src/app/domains/admin/apps/iam/account/
- frontend/src/app/domains/admin/apps/iam/tenant/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 iam/account e iam/tenant tienen el campo managedBy (varchar, admite nulo) declarado en su YAML y migrado
- [x] #2 El portal rellena managedBy al crear el tenant de un business partner y la cuenta de un contacto
- [x] #3 La API de IAM rechaza actualizar o borrar una cuenta o un tenant con managedBy informado
- [x] #4 El portal sigue pudiendo actualizar y borrar sus propias cuentas y tenants
- [x] #5 Las pantallas de IAM muestran el origen y no ofrecen editar ni borrar esos registros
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
Evidencia de los criterios de aceptación (rama task/T-201):
- #1: managedBy (varchar(64), admite nulo, readOnly) en blueprint/iam/account.aurora.yaml y tenant.aurora.yaml; migración 20260925203016_add-iam-managed-by (dos ADD COLUMN "managed_by"); pnpm db:check sin deriva.
- #2: e2e Scenario 9 de business-partner-portal-iam-provisioning.e2e-spec.ts (managed_by = business-partner-portal en tenant y cuenta); comprobado en desarrollo el 2026-09-27 con el partner NIKE y el contacto mike@nike.com.
- #3: bloqueo en los 8 handlers de @app (por id y masivos) con tests unitarios y prueba de mutación; e2e Scenario 9 (409 en las cuatro mutaciones por id, también con constraint.aggregation); judgment-day APPROVED en dos rondas.
- #4: e2e Scenario 9 (renombrar y borrar el partner siguen funcionando), Scenarios 3, 4 y 7 sobre registros gestionados.
- #5: acción Ver y vista en solo lectura en cuentas y tenants (tests del front 106/106 con prueba de mutación); comprobación visual del dueño el 2026-09-27.

## Registro de ejecución

- **Modo:** supervisada — cambia la frontera de autorización de IAM y crea la convención meta.managedBy, decidida con el dueño en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #336
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-26 18:27
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-201/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-27 16:38
---
Sesión interactiva viva: T-201 sigue en curso en .claude/worktrees/T-201 (supervisada).
---

created: 2026-09-27 20:42
---
PR mergeado: tarea completada.
---

created: 2026-09-27 20:53
---
Done escrito a mano revertido a In Progress: la rama task/T-201 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-09-27 21:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
