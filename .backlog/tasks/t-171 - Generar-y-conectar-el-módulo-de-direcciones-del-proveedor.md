---
id: T-171
title: Generar y conectar el módulo de direcciones del proveedor
status: Done
assignee: []
created_date: '2026-09-18 21:35'
updated_date: '2026-10-08 18:39'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-131
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 49001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de edición de factura del PRD IAG7 (F10) muestra los datos de facturación del proveedor, y el envío a SAP los necesita a la vista para comprobarlos. partner-address tiene YAML pero no está generado ni conectado.
Evidencia: blueprint/business-partner-portal/CONTEXT.md declara partner-address pendiente del contexto common, que ya existe; backend/src/@app/business-partner-portal/ no tiene carpeta partner-address.
Hecho cuando: el módulo está generado, conectado al proveedor y editable desde la ficha del proveedor, como cualquier dato del maestro.

Test command: pnpm --filter aurora-back test business-partner-portal/partner-address

Files to touch:
- blueprint/business-partner-portal/partner-address.aurora.yaml
- blueprint/business-partner-portal/business-partner.aurora.yaml
- blueprint/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/partner-address/
- backend/src/@api/business-partner-portal/partner-address/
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
- [x] #1 El YAML se revisa con la skill catalyst-schema antes de generar y sus relaciones con common resuelven
- [x] #2 Las direcciones se crean y se editan desde la ficha del proveedor
- [x] #3 La regeneración de business-partner conserva el servicio de provisión IAM y sus dos tests e2e pasan
- [x] #4 CONTEXT.md deja de declarar partner-address como pendiente, la migración está generada y pnpm db:check pasa
- [x] #5 La dirección de facturación es la de type BILLING, que el YAML ya declara; no se añade ningún campo nuevo para ello
- [x] #6 partner-address gana externalId (nullable, indexado) para guardar el identificador de la dirección en SAP; una dirección creada a mano lo lleva vacío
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
Evidencia de los criterios (rama task/T-171, commits ae69c4b84 y 1c7bea191):
- AC1: YAML revisado con catalyst-schema. Las relaciones con common/country y administrative-area-level-1/2/3 resuelven (YAML y código generado presentes). Se añadieron front.embedSupport y detailMode: dialog, que exige el grid-elements-manager.
- AC2: probado en la app del worktree. Ficha de SYSCOVER > Direcciones: alta BILLING (Creado correctamente) y edición de la ciudad (Guardado correctamente). Test partner-address-list.component.spec.ts para las opciones del embed.
- AC3: los e2e business-partner-portal-iam-provisioning y partner-contact-tenant-scoping pasan en serie (55/55). Ningún handler de business-partner ni partner-contact cambió.
- AC4: CONTEXT.md ya no declara partner-address pendiente. Migración 20261008145610_add-partner-address (1 CREATE TABLE + 7 índices). pnpm db:check: sin drift.
- AC5: la dirección de facturación es type BILLING. No se añadió ningún campo.
- AC6: externalId varchar(64) nullable con índice bpp_partner_addr_external_id. Una dirección creada a mano guarda '' (cadena vacía), igual que business-partner: el handler varchar solo hace trim.
- DoD1: el comando declarado no encuentra ficheros (partner-address no tiene specs generados, como sus hermanos). Evidencia sustituta: pnpm --filter aurora-back test business-partner-portal 66/66 ficheros, 783 tests; specs del front acotados 16/16.
- DoD2: Prettier pasa en el diff. hr:lint-barrels sin violaciones blocking en lo staged.
- Revisión: /security-review sin hallazgos; judgment-day con dos jueces más /code-review medium; cinco correcciones verificadas (opciones del embed, test tautológico, ruta propia, documentación, claves i18n de columnas) y re-juicio limpio.

PR: https://github.com/avvale/aurora-catalyst/pull/424

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #424
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-08 18:39
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
