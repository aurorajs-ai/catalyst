---
id: T-131
title: Crear la relación proveedor-sociedad del portal
status: Done
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-25 08:37'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 9001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F7, F8, F13) necesita saber qué proveedores están asignados a cada sociedad: lo usa la regla proveedor pertenece a la sociedad y el selector de proveedor de la pantalla de edición. No existe esa relación.
Evidencia: mapa de huecos del 2026-09-18, ningún pivote entre business-partner y legal-entity. PRD F11 y F13.
Hecho cuando: business-partner y legal-entity se relacionan n:m con pivote generada y la ficha de cada uno muestra la asignación.

Test command: pnpm --filter aurora-back test business-partner-portal/business-partner

Files to touch:
- blueprint/business-partner-portal/business-partner.aurora.yaml
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La relación n:m sigue el canon m2m con pivote y valida con ajv
- [x] #2 La regeneración de business-partner conserva el servicio de provisión IAM y sus dos tests e2e pasan
- [x] #3 Los ficheros .origin están conciliados, la migración está generada y pnpm db:check pasa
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
PR 320 abierta a main. Evidencia de los criterios. 1: business-partner.aurora.yaml y legal-entity.aurora.yaml declaran la pivote business-partner-legal-entity con el canon de iam/role, validados con ajv contra aurora-2.0.json. 2: los handlers de business-partner y la provision IAM quedan intactos; e2e business-partner-portal-iam-provisioning 29 de 29 aserciones en verde. 3: catalyst origin list da 0 pendientes, migracion 20260925075840_add-business-partner-legal-entity-pivot y pnpm db:check sin drift. Puertas: security-review, judgment-day con dos jueces y code-review medium; unico hallazgo confirmado, etiquetas i18n sin traducir, corregido en la rama. Riesgo aceptado para decidir al configurar el rol del portal: TenantConstraint solo filtra la raiz, asi que una lectura de partner-contact con relaciones anidadas via legalEntities y businessPartners alcanzaria proveedores de otros tenants que comparten sociedad. Hoy ningun rol de portal tiene partnerContact.get.

## Registro de ejecución

- **Modo:** supervisada — regeneración de business-partner con conciliación de `.origin` que protege la provisión IAM (BR-BPP-001)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #320
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 08:37
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
