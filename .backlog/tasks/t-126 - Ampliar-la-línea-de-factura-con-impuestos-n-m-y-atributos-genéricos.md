---
id: T-126
title: Ampliar la línea de factura con sus impuestos leídos y atributos genéricos
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-29 21:31'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 4001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una línea de factura del PRD IAG7 lleva varios impuestos (IVA, retención, otros) y atributos propios de cada cliente. Hoy la línea solo tiene taxPercent y taxAmount planos.
Evidencia: blueprint/business-partner-portal/purchase-invoice-position.aurora.yaml, 19 propiedades, sin relación con ningún catálogo. PRD sección 2, F5 y F6.
Decisión del propietario (2026-09-28, sesión de T-124): la factura es un documento histórico y debe guardar lo que dice el papel aunque el impuesto no case con el catálogo. Un pivote del canon m2m solo guarda dos IDs y no puede representar un impuesto leído sin casar, así que la línea lleva una tabla hija de impuestos con datos propios y una FK opcional al catálogo. El SAP de IAG7 deduce el indicador de impuesto con la sociedad y el porcentaje, por eso el porcentaje tiene que estar en la factura.
Hecho cuando: cada línea tiene sus impuestos leídos en una tabla hija (porcentaje, importe, texto impreso y FK opcional al catálogo de impuestos) y ofrece un campo de atributos genéricos que el núcleo no interpreta.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-position

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-position.aurora.yaml
- blueprint/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-position/
- backend/src/@api/business-partner-portal/purchase-invoice-position/
- backend/src/@app/business-partner-portal/purchase-invoice-position-tax/
- backend/src/@api/business-partner-portal/purchase-invoice-position-tax/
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
- [x] #1 La línea tiene una tabla hija de impuestos (no un pivote del canon m2m) con percentage, amount, label (texto que imprime la factura) y taxId: many-to-one a business-partner-portal/tax que puede quedar vacío cuando el impuesto leído no casa con el catálogo
- [x] #2 Se decide con el propietario el destino de taxPercent y taxAmount antes de regenerar
- [x] #3 Los ficheros .origin de la regeneración están conciliados, la migración está generada y pnpm db:check pasa
- [x] #4 La línea tiene la propiedad meta (jsonb, nullable) como plan de reserva de los campos no estándar; ningún código la lee ni la escribe, y ningún campo del núcleo nombra el localizador
- [x] #5 Un suplido se representa como un impuesto de la línea de categoría PASS_THROUGH, sin un flag aparte en la línea: su importe queda fuera de la base imponible y suma al total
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
2026-09-28: T-124 adopta el modelo de impuestos de FacturaDirecta (grupo en el maestro tax-group, categoría funcional, un solo ámbito compras o ventas, código de SAP en externalId) y renombra operation-type a fiscal-position. El suplido es la categoría PASS_THROUGH del catálogo, por eso el antiguo criterio «una línea puede marcarse como suplido» se reescribe.

2026-09-29: el propietario decide quitar taxPercent y taxAmount de la línea. La tabla hija de impuestos es la única fuente: guarda label, percentage y amount tal cual los lee la factura, y taxId (FK a fiscal/tax) queda vacío si el impuesto no casa, igual que paymentMethodLabel/paymentMethodId en la cabecera. El catálogo vive en fiscal/tax desde T-124, no en business-partner-portal/tax.

2026-09-29, evidencia de los criterios:
#1 blueprint/business-partner-portal/purchase-invoice-position-tax.aurora.yaml: tabla hija con purchaseInvoicePositionId, taxId (nullable, many-to-one a fiscal/tax, avoidConstraint), label, percentage y amount; relación cruzada servida en backend/src/@config/drizzle/aurora-drizzle-schema.ts (crossBcRelations) e inventariada en su spec (29 entradas en 20 tablas).
#3 sin ficheros .origin; migración 20260929203830_add-purchase-invoice-position-tax regenerada encima de 20260929182812_add-fixture-stateful-item; pnpm db:check: sin drift.
#4 meta jsonb nullable en purchase-invoice-position.aurora.yaml; solo lo usa el CRUD generado; ninguna mención al localizador.
#5 la línea no tiene flag de suplido; el suplido es un impuesto de categoría PASS_THROUGH (CONTEXT.md: fuera de la base imponible, suma al total). Sin lógica de totales (T-148).
Verificación: juez ciego conformidad 5/5, dos hallazgos corregidos; /code-review medium sin hallazgos; tests de @config/drizzle y business-partner-portal: 1 fallo heredado de main (agregados enmascarados, satélites fixture de T-163); ng build OK; test:packager 264/264.

PR #358: https://github.com/avvale/aurora-catalyst/pull/358. DoD #1 sin marcar: el comando de test declarado no encuentra ficheros (los módulos generados no tienen specs); las suites relacionadas pasan salvo el fallo heredado de main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #358
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 21:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
