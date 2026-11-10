---
id: T-369
title: >-
  SAP informa el estado contable de una factura enviada: contabilizada, pagada o
  anulada
status: In Progress
assignee: []
created_date: '2026-11-05T19:37:00Z'
updated_date: '2026-11-10T08:49:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
dependencies:
  - T-367
  - T-368
  - T-374
priority: medium
type: feature
ordinal: 241001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura termina en ARCHIVED y el portal no sabe qué pasa después en el ERP. Desde SAP quieren llamar al portal e indicar si una factura está contabilizada, pagada o anulada.
Evidencia: petición de IAG7 (2026-11-05). Los issues no sirven: cada issue es el motivo de un estado (BR-BPP-PURCHASE-INVOICE-HEADER-051 y -052). Nuevos estados tras ARCHIVED tampoco: ARCHIVED es el final del trabajo del portal y el estado del ERP es otra dimensión.
Decisión de la sesión (2026-11-05): una segunda máquina de estados en erpStatusId (depende de la clave entityType + field), con los estados sembrados POSTED, PAID y CANCELLED, que el cliente puede ampliar, ordenar, colorear y traducir sin despliegue. Una additionalApi recibe el id del header de la factura y el código del estado, y llama al puerto transition; su autenticación es la misma que la de download-supplier-document (@Auth con un permiso propio, asignado al rol del cliente OAuth de SAP). Toca una API pública nueva: pasa /security-review antes del juez.

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs (BC espejado en packages/cli).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-partner-portal/processes.yaml
- cliter/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/i18n/en/business-partner-portal.json
- backend/src/i18n/es/business-partner-portal.json
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La factura tiene una relación erpStatusId gobernada por su propia máquina de estados, con POSTED, PAID y CANCELLED sembrados una sola vez
- [ ] #2 Una API para SAP recibe el id del header y el código del estado del ERP y mueve la factura por el puerto transition, dejando fila de historial
- [ ] #3 La API rechaza una factura que no está en SENT o ARCHIVED, un código desconocido y una transición que la máquina no permite, con errores traducidos
- [ ] #4 La API exige un permiso propio con @Auth, el mismo mecanismo que download-supplier-document
- [ ] #5 Informar el estado del ERP no cambia stateId: la factura sigue en ARCHIVED
- [ ] #6 El listado y el detalle de la factura muestran el estado del ERP con su color y su nombre en el idioma del panel
- [ ] #7 Cada criterio de dominio cita su regla de negocio (nueva o existente) o su sección de CONTEXT.md
- [ ] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Paso previo al llevar T-368 a IAG7 (local y desarrollo)

T-368 (PR #660) identifica la máquina de estados por `entityType + field`. Al hacer `catalyst upgrade` en IAG7, `drizzle-kit generate` no basta, por dos motivos:

1. La migración generada añade `field` como `NOT NULL` sin valor por defecto y falla con las máquinas existentes. Editar su `migration.sql` igual que `backend/src/database/migrations/drizzle/20261107212415_state-machine-machine-field/migration.sql` de catalyst: `ADD COLUMN ... DEFAULT 'stateId' NOT NULL`, después `ALTER COLUMN "field" DROP DEFAULT`, y el cambio de índice único a `(entity_type, field)`.
2. Las reglas guardadas tienen `stateCode` sin campo y `MOVE_TO_STATE` falla al ejecutarlas. Crear una migración de datos con `pnpm db:generate --name move-to-state-state-code-with-field --custom` y copiar el `UPDATE` de `backend/src/database/migrations/drizzle/20261107212445_move-to-state-state-code-with-field/migration.sql` de catalyst (idempotente).

Después: `pnpm front:graphql:types` a mano (lo exige todo upgrade) y comprobar que los consumidores de IAG7 pasan `field` en registro, lector, transicionador y enlace `stateMachines` (el compilador los señala).
<!-- SECTION:NOTES:END -->
