---
id: T-124
title: Crear el bounded context fiscal con el catálogo de impuestos
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-28 17:47'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:fiscal'
milestone: m-13
dependencies:
  - T-123
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 2001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6) exige un catálogo de impuestos multi-país para casar los impuestos leídos de una factura. Hoy la factura solo guarda un importe de impuesto plano.
Evidencia: mapa de huecos del 2026-09-18, ningún YAML de blueprint/ modela impuestos; purchase-invoice-header solo tiene taxAmount. PRD sección 2, F6.
Decisión del propietario (2026-09-28): el catálogo vive en un bounded context propio, fiscal, con el modelo de impuestos de FacturaDirecta. El módulo operation-type de business-partner-portal se retira y su tabla se borra (0 filas en desarrollo; IAG7 sin desplegar). Change de OpenSpec: add-fiscal-bounded-context. El intento anterior dentro de business-partner-portal (PR #339, cerrado sin fusionar) está en la etiqueta local backup/T-124-bpp-catalog.
Hecho cuando: el BC fiscal existe generado desde sus YAML (tax-group, tax, position y el pivote tax-position), operation-type ya no existe, y una sola migración borra la tabla antigua y crea las cuatro nuevas.

Test command: pnpm --filter aurora-back test aurora-drizzle-schema aurora-field-schemas

Files to touch:
- blueprint/fiscal/
- blueprint/business-partner-portal/
- backend/src/@app/fiscal/
- backend/src/@api/fiscal/
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/drizzle/
- backend/src/database/migrations/drizzle/
- backend/src/app.module.ts
- frontend/src/app/domains/admin/
- frontend/public/i18n/
- openspec/changes/add-fiscal-bounded-context/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El BC fiscal declara tax-group (maestro de grupos), tax (código, nombre, porcentaje, grupo por FK sin nombre copiado, categoría funcional de 14 valores, ámbito PURCHASES o SALES de un solo valor, país, territorio opcional por área administrativa de nivel 1, externalId como código de impuesto de SAP e isActive) y position (posiciones fiscales); ningún módulo tiene campo de deducibilidad
- [x] #2 Las relaciones de tax con common/country y con common/administrative-area-level-1 son many-to-one, cruzan de BC y están en el inventario del test (15 tablas, 23 entradas); el listado muestra el país, la región y el grupo
- [x] #3 La relación n:m entre impuesto y posición fiscal sigue el canon m2m con pivote (tax-position, en el BC fiscal) y valida con ajv
- [x] #4 El módulo operation-type de business-partner-portal ya no existe: ni YAML, ni código, ni permisos sembrados, ni traducciones; la migración borra su tabla y crea las cuatro tablas fiscales, y una segunda migración añade el territorio
- [x] #5 catalyst generate emite backend y frontend sin ficheros .origin pendientes, pnpm db:check pasa y el registro de field schemas cuenta 74 agregados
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
2026-09-28: el propietario reorienta el catálogo. No es un registro legal de tipos por país: refleja los indicadores de impuesto que la empresa ya tiene en SAP, y cada impuesto lleva su código de SAP en externalId. El casado por porcentaje solo propone un impuesto; el revisor puede cambiarlo.

2026-09-28: el propietario adopta el modelo de impuestos de FacturaDirecta (API OpenAPI en app.facturadirecta.com/openapi.json). Dos ejes: taxGroup (qué impuesto es, texto libre) y category (cómo funciona, enum de FacturaDirecta). Ámbito compras/ventas en un solo catálogo. El deducible pasa al desglose de la factura (T-127), como nonDeductible en FacturaDirecta. Tipo de operación pasa a llamarse posición fiscal (fiscal-position), igual que fiscalPosition en FacturaDirecta. Se mantiene la n:m impuesto-posición fiscal como forma configurable de las reglas internas de FacturaDirecta.

2026-09-28 — evidencia de los criterios (commits 25ea361af, 2ab777d8b, 89f576ab7):
#1 tax.aurora.yaml declara code, name, percentage, taxGroupId (many-to-one al maestro tax-group, sin nombre copiado), category (14 valores de FacturaDirecta), scope (PURCHASES o SALES, uno solo), countryId, externalId (código de impuesto de SAP) e isActive; sin campo deducible. Validado con ajv contra aurora-2.0.json.
#2 tax.columns.ts muestra country.name con relation association country; la relación entre BC está en aurora-drizzle-schema.ts y en CROSS_BC_INVENTORY (15 tablas, 22 entradas).
#3 migración 20260928121101_rename-operation-type-and-add-tax: ALTER TABLE, dos ALTER INDEX y ALTER SEQUENCE con RENAME, ningún DROP; grep sin referencias a operation-type fuera de las migraciones.
#4 pivote tax-fiscal-position con el canon de iam/role permissions (PK compuesta, excludedOperations); ajv true.
#5 ningún .origin en el diff; pnpm db:check sin drift.
Test command cambiado a aurora-drizzle-schema (42/42): el anterior, business-partner-portal/tax, no encuentra ningún spec porque los módulos son código generado sin lógica propia.
Revisión: judgment-day con dos jueces en dos rondas (hallazgos verificados y corregidos, re-juicio aprobado) y /code-review medium sin errores de corrección. Espejo del packager regenerado; pnpm test:packager 264/264.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/339

2026-09-28, decisión posterior del propietario: la deducibilidad del IVA no se modela en el portal, ni en el desglose (T-127) ni en la cabecera (T-125). La factura del proveedor no la indica; la decide la contabilidad en SAP. Anula la nota anterior que la llevaba al desglose.

2026-09-28: T-124 pasa a Complex por SDD (change add-fiscal-bounded-context). Criterios reescritos al alcance decidido; las casillas anteriores eran del intento en business-partner-portal (PR #339 cerrado).

2026-09-28 — evidencia de los criterios (change add-fiscal-bounded-context; commits fe87af622, fe799d7c2, 8e53d7f3d y el de CONTEXT.md):
#1 blueprint/fiscal/tax.aurora.yaml: code, name, percentage decimal(5,2), taxGroupId (FK a fiscal/tax-group, sin nombre copiado), category de 14 valores, scope PURCHASES|SALES, countryId, administrativeAreaLevel1Id opcional, externalId (código de impuesto de SAP) e isActive; tax-group y position existen; grep deduct sin resultados en el BC.
#2 aurora-drizzle-schema.ts crossBcRelations.fiscalTax con country y administrativeAreaLevel1; CROSS_BC_INVENTORY 15 tablas / 23 entradas, 43/43; tax.columns.ts muestra country.name, administrativeAreaLevel1.name y taxGroup.name; comprobado por el propietario en el panel.
#3 pivote fiscal/tax-position con el canon de iam/role (PK compuesta, avoidConstraint, excludedOperations); fiscal.relations.ts con through().
#4 grep operation-type vacío fuera de las migraciones (también en el espejo del packager); migración 20260928153045: 1 DROP TABLE business_partner_portal_operation_type, 4 CREATE TABLE fiscal_*, 0 RENAME; migración 20260928164230: ADD COLUMN administrative_area_level_1_id más su índice.
#5 ningún .origin; pnpm db:check sin drift; aurora-field-schemas.spec pinea 74 (7/8, solo falla el test preexistente de main).
Verificación: arranque desde el worktree (migración y seed sin errores, 25 permisos fiscal.* sin duplicados), panel revisado por el propietario, tsc backend filtrado y frontend sin errores, conformidad con la spec, /security-review sin hallazgos, judgment-day con dos jueces APPROVED, pnpm test:packager 264/264.
Hallazgo durante la prueba: el tipo decimal es asimétrico entre lectura y escritura en todo el framework, registrado como T-212.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/340 (sustituye al #339, cerrado).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #340
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 17:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
