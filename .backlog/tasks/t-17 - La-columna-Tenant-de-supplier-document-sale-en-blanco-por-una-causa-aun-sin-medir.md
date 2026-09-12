---
id: T-17
title: >-
  La columna Tenant de supplier-document sale en blanco por una causa aun sin
  medir
status: Done
assignee: []
created_date: '2026-09-08 15:33'
updated_date: '2026-09-12 16:24'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:business-partner-portal'
dependencies: []
references:
  - T-4.1
priority: medium
type: bug
ordinal: 18406.25
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
T-4 registro `/business-partner-portal/supplier-document` como el ejemplo del "fallo silencioso": el servidor responde `total: 1` sin ningun error, y la columna Tenant sale en blanco.

T-4.1 midio que esa explicacion es falsa. `businessPartnerPortalSupplierDocument.tenant` SI esta declarado en `crossBcRelations` (`backend/src/@config/drizzle/aurora-drizzle-schema.ts:196-201`) y `aurora-drizzle-schema.spec.ts:150` lo afirma. La guarda `assertKnownRelations` valida siempre y no puede callar para una tabla real del schema fusionado. Por tanto la relacion se resuelve, y la columna en blanco tiene OTRA causa.

Hipotesis pendientes de medir, en orden de coste:
1. `tenantId` nulo en esa fila concreta. Se descarta o se confirma con una consulta de solo lectura.
2. Build del backend anterior al arreglo de `crossBcRelations`, es decir, el codigo servido no incluye la fusion.
3. La relacion resuelve, pero el fragmento GraphQL o la columna del listado leen una ruta distinta del campo.

Esta tarea NO cambia la guarda de la capa de datos. Su entregable es la causa, medida, y el arreglo que se derive de ella. Mientras no se sepa, T-4.3 no puede clasificar este modulo.

Test command: pnpm --filter aurora-front test -- --include=**/business-partner-portal/supplier-document/**/*.spec.ts

Files to touch:
- backend/src/@app/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La causa de la columna en blanco esta identificada con una medicion reproducible, no con una lectura
- [x] #2 La columna Tenant de supplier-document muestra el dato, o desaparece porque el dato no existe; en blanco no es un resultado aceptable
- [x] #3 Si la causa afecta a otras relaciones del bloque crossBcRelations, el alcance real queda escrito en las notas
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
MEDICION T-17 (2026-09-12)

AC1 — Causa, reproducible con pnpm db:query (rol de solo lectura) sobre aurora-catalyst-dev:

  SELECT sd.id, sd.tenant_id, t.id AS tenant_row, sd.business_partner_id, bp.id AS bp_row
  FROM business_partner_portal_supplier_document sd
  LEFT JOIN iam_tenant t ON t.id = sd.tenant_id
  LEFT JOIN business_partner_portal_business_partner bp ON bp.id = sd.business_partner_id;

  id ...d0c1 | tenant_id ...00a1 | tenant_row NULL | business_partner_id ...00b0 | bp_row NULL

La unica fila de la tabla (SDOC-SMOKE-000042, fixture del smoke test archivado 2026-07-10) apunta a un tenant y a un business partner que no existen. tenantId se declara con avoidConstraint: true, asi que Postgres no tiene FK y nunca lo impidio. La relacion resuelve honestamente a null: no es fallo de la app ni del cauce, es dato huerfano de la BD de dev. purchase_invoice_header_id si existe (PINV-SMOKE-001).

Hipotesis descartadas: (2) build obsoleto — no aplica, 1 explica el caso completo; (3) cauce — el resolver del listado (frontend supplier-document.resolvers.ts:32) manda relations: { tenant: true, businessPartner: true, purchaseInvoiceHeader: true } via getRelationsNode(getSupplierDocumentStandaloneColumns()), el fragmento selecciona tenant { id name }, y DrizzleCriteria conserva la clave en el with. Verificado por lectura y por un test que se retiro por tautologico (probaba core-back, no el proyecto).

AC2 — Fix en frontend supplier-document.columns.ts: las tres celdas de relacion (tenant.name, businessPartner.tin, purchaseInvoiceHeader.invoiceNumber) muestran un guion SOLO cuando el objeto de la relacion falta; con relacion presente muestran el valor tal cual. Helper unico de modulo; tests por columna para los tres estados (ausente / con valor / vacio) en supplier-document.columns.spec.ts, rojo antes y verde despues.

AC3 — Alcance sobre las 18 relaciones de crossBcRelations (tabla completa en el informe del escritor): dos listados tienen fallo de CAUCE real, la columna existe y el statement nunca pide la relacion: business-partner-portal/business-partner.tenant (siempre en blanco) y hub/app.application (blanco en la primera carga; se corrige al ordenar o filtrar). Anotado en T-4.3. Ademas, business-partner.tenant y partner-contact.tenant comparten la misma forma (r.one.iamTenant con avoidConstraint: true) y sus celdas siguen con el patron `?? ''`, asi que una FK huerfana alli tambien saldria en blanco. El resto: sin columna expuesta, pivote sin columnas o resolver correcto.

Seguimiento del generador (sin tarea, anotado tambien en T-4.3): la plantilla packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta (~133,182,220,263,332) emite la celda en blanco para toda rama de relacion; 33 ficheros *.columns.ts generados llevan el mismo patron. Cuando T-4.3 sanee los modulos con relacion cruzada, aplicar la misma celda; el cambio de plantilla es modo framework.

Test command actualizado al del frontend porque el unico test que fija el fix vive alli (el declarado, pnpm --filter aurora-back test, no lo ejecuta y CI tampoco corre aurora-front en PR).

Revision del tier aplicada: spec tautologico del backend retirado (b56b59dce); helper relationCell distingue relacion ausente (guion) de campo vacio (valor tal cual), 12/12 tests del modulo rojo->verde (44366cf2f). Backend 2241/2241. Espejo sin cambios (supplier-document no se empaqueta).

PR: https://github.com/avvale/aurora-catalyst/pull/164
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-12 16:24
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
