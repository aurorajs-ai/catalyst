---
id: T-421
title: Casar los impuestos de la factura con el catálogo del país del proveedor
status: Done
assignee: []
created_date: '2026-11-18T09:44:00Z'
updated_date: '2026-11-18T13:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: bug
ordinal: 293001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la validación fiscal de PROCESSING casa cada fila de impuesto con el catálogo fiscal_tax del país y del territorio de la SOCIEDAD. Una factura trae los impuestos del país del PROVEEDOR (o un 0 % intracomunitario o exento), así que una factura extranjera se casa con un impuesto de otro país y llega a SAP con un código de impuesto equivocado.

Evidencia: factura 2026/000012 (Malpensa Gestioni, Italia, id 9fcacacc-2553-4a58-ac3b-7424f1cfea61) a la sociedad española A84523505: su 10 % se casaría con el IVA español del 10 %. Código: business-partner-portal-purchase-invoice-tax-validation.service.ts:69 lee el catálogo por legalEntity.countryId y :119 el territorio por legalEntity.administrativeAreaLevel1Id. Regla actual: BR-BPP-PURCHASE-INVOICE-HEADER-077. El país y el territorio del proveedor están en su dirección de facturación del maestro (partner_address.country_id y administrative_area_level_1_id). Decisión del usuario (2026-11-18): el casado usa el país del proveedor; una fila sin casar sigue la opción sendWithUnmatchedTaxes.

Hecho cuando: cada fila se casa con el catálogo de compras activo del país y del territorio del proveedor asignado, y sendWithUnmatchedTaxes / sendWithAmbiguousTaxes de la sociedad siguen decidiendo las filas sin casar y ambiguas.

Experimento: vía directa con plan (doc-14).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts
- blueprint/business-partner-portal/business-rules/
- blueprint/business-partner-portal/CONTEXT.md
- blueprint/business-partner-portal/manual/
- blueprint/business-rules-index.json
- docs/business-rules/
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada fila de impuesto sin taxId guardado, de línea o del desglose, se casa con el catálogo fiscal_tax de compras activo del país del proveedor asignado (su dirección de facturación del maestro), no con el de la sociedad; la factura Malpensa (proveedor italiano, sociedad española) casa su 10 % con el IVA italiano — documentado en una regla que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-077
- [x] #2 El territorio es el del proveedor (administrative_area_level_1 de su dirección de facturación): con territorio, los impuestos de ese territorio si hay alguno al porcentaje y si no los nacionales (un proveedor de Canarias casa con el IGIC); con administrative_area_level_1 a null, solo los nacionales — documentado en la misma regla
- [x] #3 Una fila sin casar en el catálogo del país del proveedor (también un país sin impuestos dados de alta) deja TAX_UNMATCHED y pone TAX_ERROR salvo con sendWithUnmatchedTaxes de la sociedad; las ambiguas siguen sendWithAmbiguousTaxes — documentado en la misma regla
- [x] #4 Sin proveedor asignado no se evalúan los impuestos: el control no corre, no casa ninguna fila y la factura no lleva TAX_ERROR (quita uno que dejara una ejecución anterior); el único fallo es el de proveedor no encontrado — documentado en la misma regla
- [x] #5 La previsualización de la revisión casa con el mismo catálogo que PROCESSING (mismo país y territorio del proveedor)
- [x] #6 La regla, CONTEXT.md y el manual dejan claro que sendWithUnmatchedTaxes está pensado para cuando los datos del proveedor no son precisos y falta lo que permite ubicarlo fiscalmente (dirección de facturación sin país o sin territorio), de modo que sus filas no casan con el catálogo
- [x] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo), incluido el fallo de impuesto sin casar o país sin impuestos y su solución (crear o corregir el impuesto en el país del proveedor y reprocesar) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## 1. Consulta de catálogos

- Reglas de negocio (bpp): BR-BPP-PURCHASE-INVOICE-HEADER-077 (casado fiscal, catálogo del país de la sociedad) es la que cambia. Relacionadas sin contradicción: -011 y -074 (aritmética, tolerancias de la sociedad), -078 (envío: `isWithholding` por categoría del `taxId` o por signo), -063 (selección de la dirección BILLING: activa, la principal o la primera por rowId), -041/-043 (`WITHOUT_SUPPLIER`, propiedad del veredicto), BR-BPP-SUPPLIER-DOCUMENT-016 (extracción; fuera de alcance: aún no hay proveedor).
- Reglas del harness por `byPath` (`backend/src/@app/**`, `backend/src/@bridges/**`): HR-BARRELS-005, HR-BARRELS-002, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001, HR-BRIDGES-004. Ningún VIOLATE previsto.

## 2. Declaraciones

- Procesos afectados: `business-partner-portal.review-supplier-invoice` — mantiene (los pasos no cambian; el proceso no lista -077).
- Reglas de negocio: deroga BR-BPP-PURCHASE-INVOICE-HEADER-077; Nuevas: BR-BPP-PURCHASE-INVOICE-HEADER-079 (sustituye a -077: catálogo y territorio del proveedor, sin proveedor no corre, sendWith* de la sociedad); mantiene -078 (solo se actualiza su «Implementa»: la búsqueda por id no cambia su enunciado), -011, -074, -063.
- Reglas del harness: HR-BARRELS-005 COMPLY (los ficheros de servicio mantienen sus imports de hoja por el ciclo documentado); HR-BRIDGES-004 COMPLY (el método nuevo vive en el puerto y el adaptador existentes de `@bridges/business-partner-portal/purchase-tax/`); HR-BARRELS-002 COMPLY; HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001, HR-CODEGEN-001: None (no se tocan).

## 3. Diseño

Ubicación fiscal del proveedor = país y territorio de su dirección de facturación del maestro: `partner_address` activa de tipo BILLING, la principal si la hay y si no la primera por rowId (la misma selección que -063).

Enfoque A (elegido): resolverla en el momento de casar, desde el maestro. Una función pura de selección `businessPartnerPortalSelectBillingAddress(addresses)` extraída de `master-data-copy.service.ts:177` (lo reutiliza también ese servicio), y un servicio del BC `BusinessPartnerPortalSupplierFiscalLocationService.main(businessPartnerId) → { countryId, administrativeAreaLevel1Id } | null` sobre `BusinessPartnerPortalGetPartnerAddressesService`. Lo usan la validación y el contexto de revisión, así que PROCESSING y la previsualización casan con el mismo catálogo.
- Pro: lee el maestro vigente en cada ejecución; un cambio en el maestro y un reproceso basta.
- Contra: una lectura más por factura.

Enfoque B (descartado): copiar `countryId` / `administrativeAreaLevel1Id` a la factura en la copia de datos maestros (-063). Contra: esa copia solo ocurre con BILLING activa y la cabecera puede llevar la dirección leída del OCR, que no es el maestro; añadiría columnas y una migración.

Cambios:
- Validación (`purchase-invoice-tax-validation.service.ts`): sin `businessPartnerId` devuelve `{ set: [], clear: ['TAX_ERROR'] }` y no escribe filas ni trazas. Con proveedor: catálogo = `findActivePurchaseTaxesByCountry(location.countryId)`, o `[]` si el proveedor no tiene dirección BILLING activa (todas las filas quedan TAX_UNMATCHED y deciden los sendWith*). Sin sociedad sigue sin correr (tolerancias y sendWith* son de la sociedad).
- Función de reglas: `administrativeAreaLevel1Id` sale del bloque `legalEntity` a un campo propio del territorio del proveedor; el resto no cambia.
- Contexto de revisión: calcula la ubicación del proveedor efectivo (payload o guardado) y lee su catálogo; sin proveedor marca que el control no corre y la función de derivación no llama a la validación fiscal (no hay avisos TAX_*).
- Envío (`send-payload.service.ts`): deja de leer el catálogo por país. Método nuevo del puerto `findActivePurchaseTaxesByIds(ids)` (activos, de compras) en el adaptador de fiscal; `isWithholding` decide por la categoría del impuesto encontrado y, si el id no aparece, por el signo (caso 8 de -078 sin cambios).
- `legal-entity.module.yaml`: las descripciones de sendWithUnmatchedTaxes / sendWithAmbiguousTaxes citan -079 y dicen para qué sirve la opción (proveedor sin país o sin territorio fiable); se regenera solo si la descripción llega a código generado.
- Espejo del packager: `node scripts/packager/publish.mjs` regenera `packages/cli/src/templates/backend/**` (no se edita a mano).

Estrategia de test: Vitest, `pnpm --filter aurora-back test src/@app/business-partner-portal/` (y el spec del adaptador en `@bridges`). Los specs que hoy afirman el país de la sociedad (`tax-validation.service.spec.ts:158`, `review-context.service.spec.ts:187,232,252`) se reescriben para el país del proveedor.

## 4. Pasos (TDD: test que falla antes de cada implementación)

1. `businessPartnerPortalSelectBillingAddress`: specs de selección (principal, primera por rowId, ninguna) → extraer la función y usarla en `master-data-copy.service.ts`.
2. `BusinessPartnerPortalSupplierFiscalLocationService`: specs (BILLING activa → país y territorio; territorio null; sin BILLING → null) → implementar y registrar en `business-partner-portal.module.ts`.
3. Función de reglas: specs del territorio del proveedor (Canarias → IGIC; territorio null → solo nacionales) → mover el campo.
4. Servicio de validación: specs (Malpensa: proveedor IT, sociedad ES → catálogo IT; sin proveedor → no corre y limpia TAX_ERROR; proveedor sin BILLING → TAX_UNMATCHED con y sin sendWithUnmatchedTaxes) → implementar.
5. Contexto de revisión y derivación: specs (catálogo del proveedor del payload y del guardado; sin proveedor sin avisos TAX_*) → implementar.
6. Puerto y adaptador: spec de `findActivePurchaseTaxesByIds`; envío: specs (id italiano de retención con cuota positiva → `isWithholding: true`; id no listado → signo) → implementar.
7. Documentación: BR-079 con `catalyst-business-rules-guard` (deroga -077, `Implementa` de -078), `pnpm br:generate`, CONTEXT.md (sección del casado fiscal y de sendWithUnmatchedTaxes), manual es/en (`legal-entity`, `purchase-invoice-header`: impuesto sin casar o país sin impuestos → crear o corregir el impuesto en el país del proveedor y reprocesar), descripciones de `legal-entity.module.yaml`.
8. `/processes:check` y `/business-rules:check`; espejo del packager; Prettier y lint de barrels.
9. Verificación Medium vía directa: judgment-day (un juez, veredicto doble con los criterios como lista) + `/code-review medium`; hallazgos graves por ronda en las notas.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (rama task/T-421, cc71514c7):
- #1 tax-validation.service.ts (catálogo por país de la dirección BILLING del proveedor, supplier-fiscal-location.service.ts); spec 'matches an Italian supplier 10 %'; regla BR-BPP-PURCHASE-INVOICE-HEADER-079 (caso 26), deroga -077.
- #2 tax-rules.function.ts (bloque supplier.administrativeAreaLevel1Id; región si hay tipo, si no nacionales; null → nacionales); -079 casos 8/9/12/29.
- #3 vacío sin BILLING o país sin impuestos → TAX_UNMATCHED; sendWith* de la sociedad; -079 casos 3/4/24/25/27/27b/28.
- #4 sin proveedor el control no corre y limpia TAX_ERROR (spec 'does not run without a supplier'); también sin sociedad; -079 casos 22/22b.
- #5 review-context.service.ts loadSupplierTaxScope usa el mismo servicio; derive no valida sin proveedor o sin sociedad, como PROCESSING.
- #6 -079, CONTEXT.md «Fiscal Matching», manual es/en legal-entity.md:47, legal-entity.module.yaml (sin dirección de facturación activa o sin territorio; countryId es NOT NULL).
- #7 /processes:check: sin cambios (review-supplier-invoice no cambia pasos). /business-rules:check: actualizados BR-BPP-PURCHASE-INVOICE-HEADER-077 (derogada), -079 (nueva), -078 (Implementa y relacionadas).
- #8 manual actualizado: es/en legal-entity.md, es/en purchase-invoice-header.md (Error de impuestos: crear o corregir el impuesto en el país del proveedor o completar la dirección de facturación y reprocesar; selector por proveedor).
Ampliaciones aprobadas por el usuario: envío al ERP lee impuestos por id (puerto findActivePurchaseTaxesByIds; -078 sin cambio de enunciado); selector de impuestos del formulario por país de facturación del proveedor.
Tests: backend 166 ficheros / 2496 tests; frontend purchase-invoice-header 17 / 386. br:validate sin avisos. Espejo del packager regenerado.
Experimento T-351 (doc-14) — judgment-day (1 juez, veredicto doble): ronda 1 = 2 hallazgos graves verificados (WARNING real: selector vs catálogo vacío sin sociedad; previsualización corría el control sin sociedad, preexistente) + 2 sugerencias verificadas; conformidad 10/10 presente. Ronda 2 = 0 graves, 2 sugerencias (JSDoc y cita de test) corregidas. /code-review medium: 7 hallazgos, 3 coinciden con el juez, resto refutados o fuera de alcance (extracción sin proveedor).

PR: https://github.com/avvale/aurora-catalyst/pull/744

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #744
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-18T13:55:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
