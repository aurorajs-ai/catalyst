---
id: T-471
title: 'Paso 1: la última base impresa decide si un anticipo es línea de la factura'
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-03T17:25:31Z'
updated_date: '2026-12-03T20:42:51Z'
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
  - https://github.com/aurorajs-ai/catalyst/pull/819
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
- [x] #1 El prompt del paso 1 dice que, con varias bases impresas, decide la última (los totales finales), y que un anticipo o depósito es línea solo si un total impreso anterior menos esos importes da el total final, sin mezclar importes con y sin impuesto; la versión del prompt sube a step-one-v14
- [x] #2 Tests unitarios del texto del prompt y de la versión, que fallan si se retira la regla nueva
- [x] #3 Relectura con claude-haiku-5-5 de la factura 6000012345, 5 veces: en las 5 los dos depósitos son líneas negativas, la suma de líneas da 702,00 y el total 772,20
- [x] #4 Relectura de los dos casos de T-428 (450123 de ASTUREL y 105-26): mantienen el resultado de T-428 (el depósito cobrado de 450123 no es línea; el anticipo facturado de 105-26 sí)
- [x] #5 Banco completo de facturas (~/Desktop/ocr-eval, 815 PDF) con claude-haiku-5-5, step-one-v14 frente a step-one-v13: el número de facturas cuya suma de líneas cuadra con la cabecera no baja, y se listan las facturas que cambian de resultado con su causa
- [x] #6 Regla de negocio que sustituye o extiende BR-BPP-SUPPLIER-DOCUMENT-038 con el criterio nuevo, citada con @rule en la función del prompt; br:validate sin avisos
- [x] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (2026-12-03, rama task/T-471):

#1 Prompt step-one-v14 (build-step-one-request.function.ts): con varias bases impresas decide la última (los totales tras todas las operaciones); una deducción que solo esa base refleja es un anticipo ya facturado si un total impreso anterior menos los importes deducidos da el total final, con impuesto contra con impuesto y sin impuesto contra sin impuesto; el importe a pagar o saldo pendiente no es el total final.

#2 Tests en build-step-one-request.function.spec.ts, describe BR-044 (5 tests) + versión v14; prueba de mutación: quitar la frase de ASTUREL hace fallar su test (1 failed / 44 passed). `pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/` = 9 ficheros, 276 tests en verde.

#3 Relectura claude-haiku-5-5 de 6000012345 (Montaró), 5 veces (`~/Desktop/ocr-eval/bulk/results/t471-6000012345-r*-claude-haiku-5-5.json`, runner `t471.t471-run.mts`): en las 5 los depósitos −594 y −1.603,80 al 10 % son líneas; líneas con IVA incluido = 772,20 (702,00 netas), subtotal 702, desglose 702 + 70,20, total 772,20. La lectura 5 pone el «Descuento Agencia» en discountAmount de cada habitación en vez de en línea aparte: misma suma.

#4 450123: 46 posiciones, sin depósito como línea, subtotal 1.978, total 2.175,80. 105-26: línea «PAGO FACTURA DEPOSITO D24/26» −16.625 al 10 %, subtotal 15.715, total 17.325. Igual que T-428.

#5 Banco 815 PDF, claude-haiku-5-5 (`results/haiku-v13` y `results/haiku-v14`, analizador `analyze.wt.bench-run.mts` con la conciliación del producto, tolerancia 0,01): cuadran 807 con v13 y 807 con v14. Cambian 4: D4202600009908 y HVL_63560 mejoran; 26110919 y SABATIC GAVA MAR empeoran. Repetición 5×versión (`results/t471-repeat/`): 26110919 v13 4/5 v14 5/5 y D4202600009908 v13 4/5 v14 5/5 (azar); HVL_63560 5/5 en ambas; SABATIC v13 2/5 v14 0/5: elige la columna con IVA de las líneas positivas frente a comisiones netas; inestabilidad que ya existía con v13 (3/5 fallos), aceptada por el dueño; corregirla sería otra tarea (columna del importe de línea).

#6 BR-BPP-SUPPLIER-DOCUMENT-044 extiende la 038 (enunciado de la 038 sin tocar; referencia cruzada y sección Tests actualizadas); @rule BR-BPP-SUPPLIER-DOCUMENT-044 en la función; `pnpm br:validate`: 43 archivos, 0 errores, 0 warnings.

#7 Procesos: sin cambios (`processes:validate` y `manual:compile` en verde; el diff no cambia pantallas ni pasos). Reglas: actualizadas BR-BPP-SUPPLIER-DOCUMENT-044 (nueva) y BR-BPP-SUPPLIER-DOCUMENT-038 (referencia cruzada y sección Tests).

#8 Manual: sin cambios; purchase-invoice-header.md:211 (es/en) sigue siendo cierto con v14.

Revisión: judgment-day (1 juez + conformidad) y /code-review medium; verificados y corregidos 4 hallazgos (test de ASTUREL, nombre de test desfasado, JSDoc, CONTEXT.md v14); refutado el riesgo de TOTALS_MISMATCH en Montaró (desglose 702 en 5/5); la tensión de redacción del prompt queda como teórica sin incidente por decisión del dueño. Re-juicio: APPROVED. Lint de barrels: sin avisos en los ficheros del cambio (los avisos que existen ya estaban en main, en el frontend).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #819
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-03T20:42:51Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
