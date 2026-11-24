---
id: T-449
title: La revisión de dudas quita una fila del desglose que no es un impuesto
status: Done
assignee: []
created_date: '2026-11-24T12:43:00Z'
updated_date: '2026-11-24T15:26:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
priority: medium
type: bug
ordinal: 323001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento T-351: sigue doc-14.

Problema: la revisión de dudas (paso 2) detecta que una fila del desglose leída en la primera lectura no es un impuesto, pero BR-BPP-PURCHASE-INVOICE-HEADER-081 y el prompt («Never add or remove a position or a row») no le dejan quitarla. La pone a base 0 y la pantalla de revisión muestra «Impuesto sin identificar 0,00 0,00».

Evidencia: factura ade28b78-d250-4ce9-b85b-0b409aa2eed7. La primera lectura leyó «Non Hotel Sup -626.80 -626.80» como fila 3 del desglose; la revisión hizo `correct` de `taxBreakdowns[3].base` de -626.8 a 0. La fila quedó en `business_partner_portal_purchase_invoice_tax_breakdown` con tax_id, label y percentage nulos, base 0.00 y cuota 0.00.

Hecho cuando: la revisión de dudas puede proponer quitar filas del desglose, el código lo valida (subtotal + filas restantes = total dentro de la tolerancia) y lo aplica todo o nada, en la base de datos y en `extractedData.taxBreakdowns`.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-rules-index.json
- blueprint/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La respuesta de la revisión de dudas admite una lista de filas del desglose a quitar, cada una con su evidencia impresa; el prompt pasa a step-two-v8 (BR-BPP-PURCHASE-INVOICE-HEADER-086)
- [x] #2 El código aplica la lista solo si, sin esas filas, subtotal + filas restantes = total dentro de la tolerancia; si no, no quita ninguna y deja un motivo de rechazo (BR-BPP-PURCHASE-INVOICE-HEADER-086)
- [x] #3 Una fila quitada se borra de la tabla del desglose y de extractedData.taxBreakdowns en la misma escritura, y la traza del paso 2 la registra (BR-BPP-PURCHASE-INVOICE-HEADER-086)
- [x] #4 BR-BPP-PURCHASE-INVOICE-HEADER-086 sustituye a -081 y extiende -080 y -083; CONTEXT.md cita step-two-v8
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
## 1. Consulta de catálogos
- Reglas de negocio: BR-BPP-PURCHASE-INVOICE-HEADER-081 (título: «el paso 2 nunca crea ni borra posiciones ni filas del desglose») CONTRADICE el cambio. Decisión del usuario (2026-11-24): sustituirla con una regla nueva. Relacionadas: -080 (paso 2 y correcciones del IVA de línea, todo o nada), -082 (previsualización DOUBT_ACTION), -083 (prompt step-two-v7), -074 (subtotal + desglose = total), -069 (extractedData.doubt / readings).
- Reglas del harness por byPath (backend/src/@app/**): HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001. Ningún VIOLATE previsto.

## 2. Declaraciones
- Procesos afectados: None (review-supplier-invoice no describe el paso 2; se confirma con /processes:check).
- Reglas de negocio: Nueva BR-BPP-PURCHASE-INVOICE-HEADER-086, sustituye a -081 y extiende -080 y -083. -082, -074, -069: mantiene.
- Reglas del harness: HR-BARRELS-* COMPLY (el servicio de borrado del desglose se importa por barrel); resto COMPLY.

## 3. Diseño
- (a) ELEGIDA. Lista nueva `removedTaxBreakdowns` en la revisión ({ breakdownNumber, evidence }), con el patrón de `lineTaxCorrections`: propone el modelo, valida el código, se aplica todo o nada. Validación: sin esas filas, subtotal + cuotas de las filas restantes = total dentro de la tolerancia de la sociedad; un número de fila inexistente o una fila con corrección humana rechaza todo el conjunto con un motivo propio. Se aplica en el writer con el servicio de borrado por id del desglose y se quita la fila de la snapshot (extractedData.taxBreakdowns) después de reconciliar, para que la numeración 1..N siga estable durante la validación y la reconciliación.
- (b) Descartada. Dejar que un `correct` ponga la fila a null: borrado implícito sin validación de totales; el modelo podría quitar filas reales.
- No se reutiliza `droppedTaxBreakdowns`: significa «respuesta para una fila que la factura no tiene».
- Prompt: quitar «or a row» de la prohibición, añadir la instrucción de removedTaxBreakdowns; versión step-two-v8.
- Estrategia de test: Vitest unitario por función (esquema/mapper, validador nuevo, worker, writer, record, build-request). Runner: pnpm --filter aurora-back test src/@app/business-partner-portal/

## 4. Pasos (TDD: test rojo antes de cada implementación)
1. Esquema de la respuesta y mapper: test de map-step-two-answer con removedTaxBreakdowns -> tipo DoubtReview.removedTaxBreakdowns.
2. Validador nuevo (todo o nada) con sus causas de rechazo y motivo de duda: tests de aceptación (caso ade28b78: filas 10 % y 21 % cuadran con 6697,20 sin la fila 3) y de rechazo (no cuadra, fila inexistente, corrección humana).
3. Worker: aplica el validador, pasa las filas aceptadas al writer, registra el rechazo.
4. Writer: borra las filas por id en la misma transacción y la snapshot ya no las lleva; traza del paso 2 las registra.
5. Record / extractedData.doubt.review: guarda removedTaxBreakdowns.
6. Prompt step-two-v8: test del texto en build-step-two-request.
7. BR-086 con catalyst-business-rules-guard; -081 pasa a superseded; CONTEXT.md cita step-two-v8; índice regenerado.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios

- #1: `removedTaxBreakdowns` (`{ breakdownNumber, evidence }`) en el esquema y el mapper (`anthropic/shared/types/business-partner-portal-anthropic-step-two-answer.types.ts`, `map-step-two-answer.function.ts`); prompt `step-two-v8` (`build-step-two-request.function.ts:30`). Un lote v7 sin el campo se lee como lista vacía. Esquema v8 aceptado por la API en vivo (2026-11-24: `OK chars=6481 types=64`); techo del test fijado a v8 (3175/64/3/2).
- #2: `business-partner-portal-validate-tax-breakdown-removals.function.ts` (todo o nada: bases restantes = subtotal y subtotal + cuotas restantes = total con `totalAmountTolerance`); rechazo `TAX_BREAKDOWN_REMOVAL_REJECTED` con causa `UNKNOWN_BREAKDOWN | HUMAN_CORRECTION | TOTALS_MISMATCH`; `HUMAN_CORRECTION` también si una fila no tiene lectura del paso 1 o el número de filas difiere de la primera lectura (worker `validateTaxBreakdownRemoval`).
- #3: writer borra por id en la transacción del paso 2 y la traza `EXTRACTION_STEP_TWO_FIELDS_READ` lleva `removedTaxBreakdowns`; `record-extraction-step-two.function.ts` quita las filas de `extractedData.taxBreakdowns`.
- #4: BR-086 activa; -081 derogada con sección «Derogación»; -080 y -082 citan -081 como derogada en reglas relacionadas; `CONTEXT.md` cita `step-two-v8`. `br:validate` 0 errores, 0 avisos.
- #5: procesos — sin cambios (`processes:validate` y `manual:compile` limpios; el diff no cambia pantallas ni caminos). Reglas — actualizados BR-BPP-PURCHASE-INVOICE-HEADER-086 (nueva), -081 (derogada).
- #6: actualizado `purchase-invoice-header` (es, en): la segunda lectura puede quitar una fila que no es un impuesto, y el motivo nuevo con sus tres causas.
- Arreglo adyacente aprobado por el usuario: frontend traduce `TAX_BREAKDOWN_REMOVAL_REJECTED` por causa (`purchase-invoice-header-form.component.ts`, `public/i18n/business-partner-portal/{es,en}.json`).

## Verificación

- Tests: backend `src/@app/business-partner-portal/` 171 ficheros / 2779 tests en verde; frontend `purchase-invoice-header` 454 en verde; `tsc` limpio; packager sin cambios.
- judgment-day (doc-14, un juez + conformidad): ronda 1 — 1 hallazgo grave verificado (validador con aritmética distinta de BR-074; el usuario eligió A: la regla enuncia la condición real). `/code-review medium`: 2 graves verificados (guarda de corrección humana que fallaba abierta; lote v7 en vuelo) + 1 test tautológico. Ronda 2 (re-juicio acotado): 0 graves, ledger resuelto.
- Hallazgos graves verificados por ronda: ronda 1 = 3, ronda 2 = 0.

## Registro de ejecución

- **Modo:** supervisada — se trabajó en sesión: el cambio contradecía BR-081 y necesitaba una medición en vivo de la API
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 7 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #777
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T15:26:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
