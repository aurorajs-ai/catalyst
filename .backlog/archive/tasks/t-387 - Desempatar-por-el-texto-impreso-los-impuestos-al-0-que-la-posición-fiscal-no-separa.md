---
id: T-387
title: >-
  Desempatar por el texto impreso los impuestos al 0 % que la posición fiscal no
  separa
status: In Progress
assignee: []
created_date: '2026-11-11T10:04:00Z'
updated_date: '2026-11-11T11:09:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: enhancement
ordinal: 259001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al 0 % el catálogo de compras de España tiene cinco impuestos (exento, intracomunitario, inversión del sujeto pasivo, importación de servicios, suplido). BR-BPP-PURCHASE-INVOICE-HEADER-045 solo desempata con la posición fiscal de la cabecera, y NATIONAL_COMPANY enlaza a la vez ES_VAT_EXEMPT_P y ES_PASSTHROUGH_PASSTHROUGH_P: la fila queda TAX_AMBIGUOUS y la factura en revisión con TAX_ERROR aunque el documento diga qué régimen es.

Evidencia: medido 2026-11-11 en local, factura 2026/000309 (RENTACAR, la misma que 2026/000002 de app.dev.example.com). Línea 2 «Operaciones no sujetas/exentas de IVA», 0 %: traza TAX_AMBIGUOUS con 5 candidatos (proveedor sin purchasesFiscalPositionId). La regla -045 prohíbe hoy desempatar por la etiqueta impresa o la descripción de la línea.

Hecho cuando: entre los candidatos al 0 % que deja la posición fiscal, el texto impreso de la factura elige uno cuando lo identifica sin duda, y la ambigüedad sigue cuando no.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El texto impreso (etiqueta del impuesto o descripción de la línea) solo elige entre los candidatos que ya dejan el porcentaje, el territorio y la posición fiscal; nunca añade un impuesto que la posición fiscal excluye
- [ ] #2 Un texto que identifica el régimen sin duda (p. ej. «exentas de IVA» frente a suplido) casa la fila con ese impuesto, sin TAX_AMBIGUOUS
- [ ] #3 Un texto que no identifica el régimen, o que señala más de un candidato, deja la fila TAX_AMBIGUOUS como hoy
- [ ] #4 La previsualización de la revisión aplica el mismo desempate que la validación fiscal
- [ ] #5 Una regla nueva sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-045 y el código cita su id con @rule
- [ ] #6 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T11:09:00Z

---

Cerrada sin cambios (decisión del propietario, 2026-11-11). Medición: la factura de la evidencia (ahora 2026/000310) guarda en la línea 2 la descripción «Cargo Total PAI» y la etiqueta vacía; el contrato del OCR no tiene etiqueta de impuesto y Azure no envía texto en TaxDetails. En ocr_data, «Operaciones no sujetas/exentas de IVA» es una línea de resumen que no se guarda, y el detalle pone los mismos 6,00 € bajo «Suplidos»: el documento señala dos candidatos (exento y suplido). Con el criterio #3 de la propia tarea, la fila seguiría TAX_AMBIGUOUS. La ambigüedad es correcta y la resuelve quien revisa. Sin otro incidente medido, no hay tarea.

---
<!-- COMMENTS:END -->
