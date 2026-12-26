---
id: T-532
title: >-
  Retirar las cinco APIs de tenant de partner-address y dejar en verde el lint
  del backend
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-26T17:44:08Z'
updated_date: '2026-12-26T18:40:53Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
milestone: m-14
dependencies: []
references:
  - T-175
  - T-171
priority: medium
type: chore
ordinal: 404001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: partner-address publica cinco APIs de tenant (paginate, find-by-id, create, update-by-id, delete-by-id) sin implementar. Las tres mutaciones responden `true` y no guardan ni borran nada. Además, `pnpm back:lint` sale con código 1, así que un error nuevo queda enterrado.
Evidencia: `pnpm back:lint` da 17 errores `no-unused-vars` (medido el 2026-12-26). Quince están en los cinco handlers `*-partner-address-tenant.handler.ts`. Dos son variables sobrantes en tests: `db` y `none`. Ninguna pantalla, test ni tarea abierta usa las cinco APIs. T-175 retiró las cinco iguales de partner-contact.
Hecho cuando: las cinco APIs no existen en el YAML, el backend ni el frontend, y `pnpm back:lint` sale con código 0.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/partner-address.module.yaml
- blueprint/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/partner-address/
- backend/src/@api/business-partner-portal/partner-address/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts
- frontend/src/app/aurora.types.ts
- frontend/src/app/aurora.operations.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-address/data-access/partner-address.graphql.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las cinco APIs de tenant de partner-address no existen en el YAML, en el esquema GraphQL, en los controladores REST ni en los documentos del frontend
- [x] #2 Los endpoints estándar de partner-address y la pestaña de direcciones de la ficha del proveedor siguen igual
- [x] #3 pnpm back:lint sale con código 0
- [x] #4 CONTEXT.md de business-partner-portal deja de declarar la API de tenant de partner-address
- [x] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios:
- Criterio 1: git grep de PartnerAddressTenant, partner-address-tenant y partner-address/tenant solo devuelve el lock del generador (se limpia en la siguiente regeneración) y cambios de OpenSpec.
- Criterio 2: las siete operaciones estándar siguen conectadas en el esquema, los controladores, los resolvers y el documento del frontend; ningún fichero de la pestaña de direcciones ni de permisos está en el diff. Comprobado por lectura, no en la aplicación en marcha.
- Criterio 3: pnpm back:lint sale con código 0 y 0 errores.
- Criterio 4: CONTEXT.md declara API de tenant solo para supplier-document.
- Criterio 5: procesos sin cambios; reglas de negocio sin cambios.
- Criterio 6: manual sin cambios; ninguna pantalla usa las APIs retiradas.
- Tests: 171 ficheros y 2673 tests de business-partner-portal en verde; tsc del backend y build del frontend correctos.
- Documentación técnica (catalyst-docs-from-spec): sin cambios; del harness solo cambia un ejemplo de rutas en una skill.
- Cambio de OpenSpec: 2026-12-26-retire-partner-address-tenant-apis, archivado.

## Registro de ejecución

- **Modo:** supervisada — retirar APIs publicadas es una decisión del dueño
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #36
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-26T18:40:53Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
