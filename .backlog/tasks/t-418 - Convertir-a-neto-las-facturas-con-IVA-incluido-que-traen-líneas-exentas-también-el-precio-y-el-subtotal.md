---
id: T-418
title: >-
  Convertir a neto las facturas con IVA incluido que traen líneas exentas,
  también el precio y el subtotal
status: Done
assignee: []
created_date: '2026-11-17T18:05:00Z'
updated_date: '2026-11-17T21:23:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: bug
ordinal: 290001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en una factura con los importes de línea con IVA incluido, la conversión a neto también descuenta un IVA proporcional a las líneas sin porcentaje, que son exentas (tasa turística, gastos de cancelación). La conversión no cuadra con la base, se descarta, y la validación ve el IVA dos veces. Además, en las facturas convertidas, `unitPrice` y `subtotal` de la línea guardan el importe con IVA, aunque el modelo los define sin impuestos.

Evidencia: factura 2026/000009 (Malpensa Gestioni, `d1a0c566-651c-4cc0-954a-bb7f06cf5d0d`). Las líneas suman el total (6.644). Las líneas al 10 % convertidas suman 5.618,32 (la base impresa), pero las 464 € sin porcentaje bajan a 424,74; el resto es 39,26 y la conversión se descarta. Traza `TOTAL_AMOUNT_MISMATCH` `LINES_VS_SUBTOTAL` 6.644 frente a 6.082,32.

Hecho cuando: la factura con líneas exentas se convierte a neto y cuadra con la base, y en toda línea convertida `unitPrice`, `subtotal` y `positionTotal` quedan sin IVA.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con líneas con IVA incluido y líneas sin porcentaje exentas que suman el total, las exentas quedan sin cambio y la suma de netos iguala la base leída (BR-BPP-SUPPLIER-DOCUMENT-033)
- [x] #2 Si el intento exento no cuadra, las líneas sin porcentaje se convierten de forma proporcional como antes (BR-BPP-SUPPLIER-DOCUMENT-033)
- [x] #3 En toda línea convertida, unitPrice, subtotal y positionTotal se guardan sin IVA; una línea exenta o no convertida no cambia (BR-BPP-SUPPLIER-DOCUMENT-033)
- [x] #4 BR-BPP-SUPPLIER-DOCUMENT-027 queda derogada por -033 y el código cita -033
- [x] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Consulta de catálogos
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-027 (activa) define la conciliación. Su caso 21 (líneas con y sin porcentaje: cada una con su método, la sin porcentaje proporcional) y su asunción «unitPrice y subtotal NO se convierten» chocan con el cambio. El propietario decidió el nuevo comportamiento en sesión (2026-11-17). BR-BPP-PURCHASE-INVOICE-HEADER-011 (cuota por fila) y -074 (sumas) se mantienen: la diferencia de cuota por redondeo línea a línea del proveedor la cubre `rowAmountTolerance` de la sociedad, sin código.
- Reglas del harness por ruta (`backend/src/@app/**`): HR-FLOWS-001, HR-PERSISTENCE-001, HR-ACL-001, HR-CODEGEN-001, barrels. El cambio son dos funciones puras: COMPLY, ninguna VIOLATE.
- El código cita `@rule BR-BPP-SUPPLIER-DOCUMENT-023` (derogada): se corrige la cita a la regla nueva.

2. Declaraciones
- Procesos: None (review-supplier-invoice no cambia de pasos).
- Reglas de negocio: deroga BR-BPP-SUPPLIER-DOCUMENT-027; Nueva BR-BPP-SUPPLIER-DOCUMENT-033, que la sustituye con el texto íntegro de 027 más los dos cambios. HEADER-011 y HEADER-074 mantiene.
- Reglas del harness: COMPLY.

3. Diseño
- Líneas sin porcentaje en la lectura con IVA incluido. Opción A (elegida): dos intentos en orden; primero exentas (sin cambio), y si el resto supera el margen de redondeo, proporcional como hoy. Mantiene el caso 20 (ninguna línea con porcentaje: el intento exento da resto = total − subtotal y cae al proporcional). Opción B: siempre exentas; descartada porque rompe el caso 20 y las facturas que hoy convierten bien con el proporcional.
- Precio y subtotal: en toda línea convertida, `subtotal` = el neto de la línea (el mismo valor que `positionTotal`, con el resto del redondeo incluido) y `unitPrice` = subtotal / quantity redondeado a 2 decimales. Una línea exenta y una lectura sin conversión no cambian. Lo leído sigue en `extractedData` (los mismos valores convertidos) y en `ocrData` (crudo).
- 2 decimales: medido en la factura, con 4 decimales la base se separa 0,14 € de la impresa.
- Test: Vitest, `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/`.

4. Pasos (TDD)
1. Test que falla en reconcile: líneas al 10 % con IVA y líneas sin porcentaje exentas que suman el total → TAX_INCLUSIVE, exentas sin cambio, suma = subtotal. Implementar el intento exento antes del proporcional.
2. Test que falla en reconcile: el caso 20 y el 21 proporcional siguen igual (regresión).
3. Test que falla en el mapper: línea convertida con quantity 1 y 3 → `unitPrice`, `subtotal` y `positionTotal` netos; línea exenta sin cambio; lectura AS_READ sin cambio. Implementar.
4. Regla BR-BPP-SUPPLIER-DOCUMENT-033 con catalyst-business-rules-guard (casos de la factura Malpensa); 027 a derogated; `pnpm br:generate` y `pnpm br:validate` sin avisos; citas `@rule` a 033.
5. `node scripts/packager/publish.mjs` y commit del espejo.
6. Verificación: judgment-day (1 juez, veredicto doble) + /code-review medium.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (commit b78e7e320, rama task/T-418):
- AC #1: reconcile.function.ts convertWith(true) antes que convertWith(false); tests 'leaves them as read…', 'reproduces the Malpensa Gestioni invoice…' (5618,32 + 464 = 6082,32) y 'tries leaving them as read first…' (fija el orden); BR-BPP-SUPPLIER-DOCUMENT-033 casos 21 y 21b.
- AC #2: fallback convertWith(false) proporcional; tests 'falls back to the proportional conversion…' y 'converts proportionally when no line has a percentage'; 033 casos 20 y 21a.
- AC #3: map.function.ts: línea convertida → unitPrice = round(neto / cantidad), subtotal = positionTotal = neto; no convertida sin cambio; describe 'unit price and subtotal of the lines' (7 tests); 033 caso 21c y «Efecto en».
- AC #4: 027 en derogated con sección Derogación; @rule BR-BPP-SUPPLIER-DOCUMENT-033 en las dos funciones; br:validate 0 avisos.
- AC #5: procesos sin cambios (processes:validate OK, ningún paso cambia); reglas actualizadas: BR-BPP-SUPPLIER-DOCUMENT-033 (nueva), -027 (derogada).
- AC #6: manual sin cambios (purchase-invoice-header.md:139 «se convirtieron a importes sin impuestos» sigue cierto).
- DoD: 181 tests de purchase-invoice-extraction y 2438 del BC pasan; Prettier y hr:lint-barrels limpios; espejo del CLI regenerado.

Experimento T-351 (doc-14), hallazgos graves verificados por ronda:
- Ronda 1 (judgment-day 1 juez + /code-review medium): 5 verificados (orden de intentos sin test; aserciones debilitadas a toMatchObject; comentario falso sobre quantity x unitPrice; «Efecto en» incompleto; punteros de test rotos copiados de 027). 3 teóricos sin incidente (cantidad 0, porcentaje deducido en líneas exentas, margen de deriva amplio con muchas líneas) y 2 refutados.
- Ronda 2 (rejuicio acotado): 1 grave (el comentario infravaloraba la diferencia: medio céntimo por unidad) + 1 sugerencia (puntero del test de orden), corregidos en sesión.

Fuera de alcance, sin incidente: BR-BPP-SUPPLIER-DOCUMENT-032 dice «extiende 027», ahora derogada.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con el propietario (diagnóstico y diseño decididos en conversación)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #740
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-17T21:23:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
