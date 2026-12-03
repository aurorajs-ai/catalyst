---
id: T-471
title: 'Paso 1: la última base impresa decide si un anticipo es línea de la factura'
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-03T17:25:31Z'
updated_date: '2026-12-03T17:53:01Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
references:
  - T-428
  - >-
    backend/private/business-partner-portal/supplier-document/legal-entity/9faae788-164b-4b67-ad46-9224e74b4a8e/eb64d9b5-fff3-468a-97fe-f65d854b633d.pdf
priority: medium
type: bug
ordinal: 344001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con varias bases impresas, el paso 1 mira solo el cuadro de impuestos para decidir si un anticipo es línea (BR-BPP-SUPPLIER-DOCUMENT-038). Montaró imprime «Tax summary» 2.700 sin descontar los depósitos y «Total amounts» 702 descontándolos: siguiendo el prompt, el modelo no descuenta los anticipos y la factura va a revisión por importes que no cuadran.
Evidencia: factura del proveedor 6000012345 (Montaró, B70000088). acme development 2026/000217 (id 411f0ae6-…): sin depósitos, base 2.700, total 772,20, revisión. Local 2026/000039 (id 4eaa4de6-…): depósitos como líneas (594 + 1.603,80 con IVA = −1.998 neto), base 702, aprobada. Mismo código (acme b3a5772f) y mismo modelo (claude-haiku-5-5), prompt step-one-v13.
Criterio acordado con el dueño: (1) con varias bases impresas pesa más la última, la de los totales tras todas las operaciones; (2) los importes descontados son anticipos ya facturados, y por tanto líneas, si un total impreso anterior menos esos importes da el total final, comparando con impuesto contra con impuesto y sin impuesto contra sin impuesto (2.970 − 2.197,80 = 772,20).
Hecho cuando: el paso 1 lee 6000012345 con base 702 de forma estable y el banco de facturas no empeora frente a step-one-v13.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El prompt del paso 1 dice que, con varias bases impresas, decide la última (los totales finales), y que un anticipo o depósito es línea solo si un total impreso anterior menos esos importes da el total final, sin mezclar importes con y sin impuesto; la versión del prompt sube a step-one-v14
- [ ] #2 Tests unitarios del texto del prompt y de la versión, que fallan si se retira la regla nueva
- [ ] #3 Relectura con claude-haiku-5-5 de la factura 6000012345, 5 veces: en las 5 los dos depósitos son líneas negativas, la suma de líneas da 702,00 y el total 772,20
- [ ] #4 Relectura de los dos casos de T-428 (450123 de ASTUREL y 105-26): mantienen el resultado de T-428 (el depósito cobrado de 450123 no es línea; el anticipo facturado de 105-26 sí)
- [ ] #5 Banco completo de facturas (~/Desktop/ocr-eval, 815 PDF) con claude-haiku-5-5, step-one-v14 frente a step-one-v13: el número de facturas cuya suma de líneas cuadra con la cabecera no baja, y se listan las facturas que cambian de resultado con su causa
- [ ] #6 Regla de negocio que sustituye o extiende BR-BPP-SUPPLIER-DOCUMENT-038 con el criterio nuevo, citada con @rule en la función del prompt; br:validate sin avisos
- [ ] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
