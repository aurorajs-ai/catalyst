---
id: T-442
title: >-
  Guardar la cuota del impuesto de línea en la extracción y descartar las filas
  del desglose sin porcentaje ni cuota
status: Done
assignee: []
created_date: '2026-11-23T11:12:00Z'
updated_date: '2026-11-23T13:25:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: high
type: bug
ordinal: 316001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la extracción guarda el impuesto de cada línea solo con el porcentaje, sin cuota; el envío a BTP la convierte en 0 y manda `totalAmount` igual a `netAmount`. Además, una fila del cuadro de IVA sin porcentaje ni cuota («Non Hotel Sup −626,80») entra en el desglose como «Impuesto sin identificar» y también viaja a BTP.

Evidencia: factura 2026/000030 (Barceló, nº 4000079792, id 3aee94e1-d0ac-4980-93e8-1f9331c7645e). Sus 17 filas de `purchase_invoice_position_tax` tienen `amount` NULL. El paso 1 (`business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts`, `taxes: [{ percentage }]`) y el paso 2 (`writeLineTax` del writer) escriben sin cuota; solo guardar la revisión la calcula. El PDF imprime «Non Hotel Sup -626.80 -626.80» en el cuadro de IVA y esa fila no suma al total (3.859,20 + 2.838,00 = 6.697,20). PDF local: ~/Desktop/IAG7/facturas/10 - A84523505 - FACTURA CON LINEAS CON IVA Y DESPUESTOS.pdf

Hecho cuando: una factura recién extraída lleva la cuota en cada impuesto de línea y su desglose solo contiene filas de impuesto reales.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El paso 1 y el paso 2 de la extracción guardan en cada impuesto de línea con porcentaje su cuota: positionTotal × porcentaje / 100, redondeada a céntimos (también cuando el paso 2 cambia el porcentaje)
- [x] #2 Una fila del cuadro de impuestos que el OCR lee sin porcentaje y sin cuota no se guarda en el desglose ni en extractedData.taxBreakdowns; ocrData la conserva
- [x] #3 Reextraer la factura 4000079792 de Barceló da 17 impuestos de línea con cuota y un desglose de dos filas (10 % y 21 %), y su envío a BTP lleva en cada línea totalAmount = netAmount + cuota
- [x] #4 Regla de negocio nueva BR-BPP-SUPPLIER-DOCUMENT-042 que extiende BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-PURCHASE-INVOICE-HEADER-080 con los dos comportamientos (la 015 está derogada desde el 2026-10-13), citada con @rule en el código que los implementa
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Catálogos consultados
- Reglas de negocio: ninguna activa enuncia la cuota del impuesto de línea que escribe la extracción (033 paso 1, HEADER-080 paso 2 solo dicen porcentaje y taxId nulo) ni el filtrado de filas del desglose (016 solo describe el síntoma). Sin contradicción.
- Reglas del harness (byPath backend/src/@app/**): HR-BARRELS-001/003/004/005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001.

2. Declaraciones
- Procesos afectados: se revisa con /processes:check al cerrar.
- Reglas de negocio: Nuevas: BR-BPP-SUPPLIER-DOCUMENT-042, extiende BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-PURCHASE-INVOICE-HEADER-080. Mantiene 016, 041, HEADER-018, HEADER-078.
- Reglas del harness: COMPLY HR-BARRELS-* (imports por barrel), COMPLY HR-MODES-001 (solo los campos afectados), resto no aplica.

3. Diseño
- Cuota = businessPartnerPortalRoundAmount(positionTotal × round(porcentaje) / 100), la misma fórmula que la derivación de la revisión (HEADER-018).
- Paso 1: el mapeador añade amount a cada impuesto de línea con porcentaje (también al deducido por 016); extractedData.positions[].taxes lleva lo mismo.
- Paso 2: toda escritura de línea (porcentaje nuevo o importe nuevo) deja la cuota de su fila de impuesto calculada con el positionTotal resultante; el snapshot del paso 2 también.
- Desglose: el mapeador descarta, tras la deducción de 016, las filas con percentage y amount nulos antes de construir la tabla y extractedData.taxBreakdowns; ocrData no cambia.
- Alternativa descartada: calcular la cuota al enviar a BTP. Taparía el dato nulo en origen (regla de oro 2).
- Test: vitest, pnpm --filter aurora-back test src/@app/business-partner-portal/shared/

4. Pasos (TDD: test que falla primero)
a. Mapeador paso 1: cuota en impuestos de línea (con y sin conversión, línea negativa, porcentaje deducido).
b. Mapeador paso 1: fila del desglose sin porcentaje ni cuota descartada de la tabla y de extractedData; ocrData intacto.
c. Paso 2: cuota escrita al cambiar porcentaje, al cambiar importe y al crear fila; snapshot con cuota.
d. Regla BR-BPP-SUPPLIER-DOCUMENT-042 + índice + @rule.
e. Verificación manual (criterio #3): reextraer 4000079792 con la API real en una terminal aparte.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de criterios:
- #1: paso 1 businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice + businessPartnerPortalLineTaxAmount; paso 2 validate-line-tax-corrections, settle-line-tax-amounts (vía de lectura de campos), writer writeLineTax, record applyLineTax. Tests en sus spec.
- #2: filtro de filas sin porcentaje ni cuota en el mapeador del paso 1, antes de la tabla y de extractedData.taxBreakdowns; spec 'does not touch the raw OCR result'.
- #3: pendiente de verificación manual (reextraer 4000079792 con la API real).
- #4: BR-BPP-SUPPLIER-DOCUMENT-042 (extiende 033 y HEADER-080), citada con @rule en los 5 ficheros; br:validate 0 errores, 0 warnings.
- #5: /processes:check sin cambios (processes:validate OK); /business-rules:check actualizados BR-BPP-SUPPLIER-DOCUMENT-042 (nueva), ninguna activa contradicha.
- #6: manual es/en purchase-invoice-header y supplier-document revisados con catalyst-user-manual: sin cambios.
Verificación (doc-14): judgment-day ronda 1: 1 hallazgo grave verificado (WARNING real: la lectura de campos del paso 2 dejaba la cuota vieja), corregido; ronda 2: 0 graves, 2 sugerencias. /code-review medium: 5 menores, 1 aplicado (comentarios en inglés), 1 refutado, 3 sin incidente.
Tests: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/ → 75 ficheros, 1449 tests en verde. Prettier y hr:lint-barrels sin violaciones en el diff.

- #3: reextraída como 2026/000031 (id 77c5e7e0-5e40-4bfa-a7e6-a790b91caed8): 17/17 impuestos de línea con cuota = positionTotal × porcentaje / 100 (db:query); desglose de 2 filas, 10 % (3.508,36 / 350,84) y 21 % (2.345,45 / 492,55), sin «Non Hotel Sup»; extractedData.taxBreakdowns con 2 filas; total 6.697,20. Envío a BTP no ejecutado (acción externa): iag7-purchase-invoice-sender.adapter.ts:103 calcula totalAmount = positionTotal + cuota y la cuota ya no es nula.
- Diferencia de un céntimo por tipo entre la suma de cuotas de línea y el desglose (redondeo por línea): se sigue en T-444.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva (/task T-442)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #762
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-23T13:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
