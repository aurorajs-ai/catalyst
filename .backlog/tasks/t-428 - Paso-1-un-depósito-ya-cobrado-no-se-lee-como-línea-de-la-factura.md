---
id: T-428
title: 'Paso 1: un depósito ya cobrado no se lee como línea de la factura'
status: Done
assignee: []
created_date: '2026-11-19T20:43:00Z'
updated_date: '2026-11-20T01:19:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-21
dependencies:
  - T-425
references:
  - /Users/carlos/Desktop/ocr-eval/bulk/results/t425-450349.json
  - >-
    /Users/carlos/Desktop/IAG7/facturas/02 - A84523505 - FACTURA CON ADELANTO
    FACTURADO.pdf
  - >-
    /Users/carlos/Desktop/IAG7/facturas/06 - B85837524 - FACTURA CON ADELANTE Y
    CON LINEAS DE IMPUESTOS INCLUIDOS.pdf
priority: medium
type: bug
ordinal: 300001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso 1 lee un depósito o pago ya cobrado (p. ej. «Depósito Recibo» −1.632 con «TOTAL PAGOS 1.632») como una línea negativa de la factura. La suma de líneas no casa con base ni total, la conversión de líneas con IVA incluido no se activa y la factura va a revisión con TAX_ERROR por LINES_VS_SUBTOTAL. El prompt aplica BR-BPP-SUPPLIER-DOCUMENT-030 («an advance or deposit … deducted is one more entry of lines») a toda entrada negativa.
Contexto (usuario, 2026-11-20): muchos proveedores usan la factura como un folio en blanco y añaden conceptos informativos (pagos recibidos, depósitos cobrados, «Credito» = lo que queda por pagar) que juegan con las cantidades para encajar con subtotal, impuestos y total. «Ya cobrado» frente a «ya facturado» es una intención que el modelo no puede ver; lo que sí ve es de dónde salen los impuestos.
Criterio: una entrada es línea de la factura solo si forma parte de la base imponible sobre la que se calcula el impuesto. Si la base imponible impresa es la suma de líneas MENOS la deducción, la deducción es una línea negativa (BR-BPP-SUPPLIER-DOCUMENT-030). Si la base imponible no la descuenta, la entrada es informativa y no es una línea. Un «SUBTOTAL» impreso antes de la deducción no es la base imponible.
Evidencia del lado «línea»: factura 105/26 (EUROFORUM ESCORIAL, ESA84523505, «02 - A84523505 - FACTURA CON ADELANTO FACTURADO.pdf»): «PAGO FACTURA DEPOSITO D24/26» −16.625 al 10 %; base 10 % = 30.670 + 1.320 − 16.625 = 15.365 (impresa), IVA 1.536,50 + 73,50 = 1.610, total 17.325. El «SUBTOTAL… 32.340» impreso va antes de la deducción.
Evidencia del lado «informativa»: factura 450349 (ASTORIA HOSTAL, B85837524, «06 - B85837524 - FACTURA CON ADELANTE Y CON LINEAS DE IMPUESTOS INCLUIDOS.pdf»; registros 2026/000019, 2026/000021, 2026/000024): 23 City Tax × 5,50 + 23 desayunos × 89,10 = 2.175,80 = total (IVA incluido), base 1.978 = 2.175,80 / 1,10; ni «Depósito Recibo» −1.632 ni «Credito» 543,80 entran en la base. El depósito sale como línea en todas las lecturas guardadas. Banco v9 (results/repeat-450349): Sonnet lo mete como línea en 3/5 lecturas. Relectura step-one-v10 (2026-11-19, T-425, results/t425-450349.json): 46 líneas repetidas correctas + el depósito = 47 posiciones, suma 543,80 frente a subtotal 1.978 y total 2.175,80; sin el depósito la suma es 2.175,80.
Hecho cuando: el paso 1 decide si una entrada es línea por la base imponible; la factura 450349 releída guarda 46 posiciones y la 105/26 releída guarda su línea de −16.625 al 10 %.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-partner-portal/CONTEXT.md
- blueprint/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El prompt de sistema del paso 1 decide si una entrada es línea por la base imponible: una deducción que la base imponible impresa descuenta es una línea negativa (BR-BPP-SUPPLIER-DOCUMENT-030); una entrada que no entra en la base (pago recibido, depósito cobrado, saldo pendiente) es informativa y no es línea; un «SUBTOTAL» impreso antes de la deducción no es la base
- [x] #2 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube de versión (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #3 Test de la petición que fallaría si se quitara la instrucción nueva
- [x] #4 Regla de negocio nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-030, con @rule en el código, y CONTEXT.md con la versión nueva
- [x] #5 Relectura con el paso 1: la factura 450349 guarda 46 posiciones (23 City Tax + 23 desayunos), sin línea de depósito ni de «Credito»; la factura 105/26 (EUROFORUM) guarda su línea «PAGO FACTURA DEPOSITO D24/26» de −16.625 al 10 %
- [x] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
- Reglas de negocio (bpp/supplier-document): BR-BPP-SUPPLIER-DOCUMENT-030 (descuento, comisión o anticipo deducido = línea negativa; su enunciado ya dice que el `subtotal` es la base imponible tras el anticipo), -034 (líneas con impuesto incluido), -036 (printedCount; anticipo o depósito con printedCount 1), BR-BPP-PURCHASE-INVOICE-HEADER-069 (versión del prompt). Sin contradicción: la regla nueva acota cuándo una entrada negativa es «anticipo deducido» (030) y cuándo es informativa.
- Reglas del harness (byPath backend/src/@app/**): HR-BARRELS-*, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001. Sin VIOLATE: solo cambia el texto del prompt y su versión en un fichero existente, no generado.

2. Declaraciones
- Procesos afectados: None (review-supplier-invoice no cambia de pasos; solo llegan menos facturas a revisión por un falso TAX_ERROR).
- Reglas de negocio: mantiene 030, 034, 036, HEADER-069; Nueva BR-BPP-SUPPLIER-DOCUMENT-037, extiende 030: una entrada es línea solo si forma parte de la base imponible impresa; una deducción que la base descuenta es línea negativa; una entrada que la base no descuenta (pago recibido, depósito cobrado, saldo pendiente como «Credito») es informativa y no es línea; un «SUBTOTAL» impreso antes de la deducción no es la base. Casos: Euroforum 105/26 (línea) y Astoria 450349 (informativa). step-one-v11.
- Reglas del harness: COMPLY en todas (sin ficheros, exports ni barrels nuevos).

3. Diseño
- A (elegida): instrucción en el prompt de sistema del paso 1 con el criterio de la base imponible, en lugar de la frase actual (línea 41) que lee como línea todo anticipo o depósito deducido. El modelo ve el resumen de impuestos; «ya cobrado» frente a «ya facturado» no se ve, la base sí.
- B (descartada): el mapeador quita una línea negativa cuando sin ella la suma cuadra con la base. El código adivina la intención sobre la salida del modelo y tapa una lectura mala (regla de oro 2); además, un dato dudoso va a revisión, no se corrige en silencio.
- C (descartada): campo nuevo en el esquema para devolver aparte las entradas informativas. Nadie lo necesita hoy (YAGNI) y cambia el esquema de la respuesta.
- Test: Vitest, pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

4. Pasos (TDD)
4.1 Test rojo de la petición: el prompt de sistema dice que una entrada es línea solo si forma parte de la base imponible, que una entrada que la base no descuenta (pago recibido, depósito cobrado, saldo pendiente) no es línea, que una deducción que la base descuenta es línea negativa y que un SUBTOTAL impreso antes de la deducción no es la base; la versión es step-one-v11. El test falla si se quita la instrucción. Implementar prompt y versión; @rule BR-BPP-SUPPLIER-DOCUMENT-037 en el JSDoc.
4.2 Regla BR-BPP-SUPPLIER-DOCUMENT-037 en supplier-document.md (catalyst-business-rules-guard), índice regenerado, CONTEXT.md a step-one-v11.
4.3 /processes:check y /business-rules:check; manual revisado con catalyst-user-manual.
4.4 Relectura real con el paso 1, ejecutada por el usuario en una terminal aparte (node --env-file, sin la clave en el prompt): 450349 = 46 posiciones sin depósito ni «Credito»; 105/26 = línea «PAGO FACTURA DEPOSITO D24/26» −16.625 al 10 %.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios (2026-11-20)

#1 Prompt step-one-v11 (`business-partner-portal-anthropic-build-step-one-request.function.ts`, línea 46): un anticipo, depósito o pago es línea solo si una fila de base impresa del resumen de impuestos ya lo refleja (cualquier fila, también 0 %, exenta o no sujeta, con líneas con o sin impuesto); si no la refleja y solo reduce el importe a pagar es informativo y no es línea; un SUBTOTAL impreso antes de la deducción no es la base; un descuento o una comisión global siguen siendo siempre línea (BR-030, también su caso 7). Las descripciones del esquema de `subtotal` y `amount` dicen lo mismo.
#2 `BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION` = `step-one-v11`; test 'pins the prompt version recorded in every reading'.
#3 Spec del builder: describe 'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' (6 tests) + test del esquema; cada aserción busca una frase propia de la instrucción nueva (rojo 7 → verde). 249/249 en `src/@app/business-partner-portal/anthropic/`; 2.614/2.614 en `src/@app/business-partner-portal/` tras fusionar main.
#4 Regla nueva **BR-BPP-SUPPLIER-DOCUMENT-038** (extiende BR-030 sin tocar su enunciado; 8 casos: Euroforum 105/26, Astoria 450349 depósito y «Credito», SUBTOTAL previo a la deducción, líneas con IVA incluido en los dos sentidos, comisión global, base 0 %/exenta). Nació como 037, pero main publicó su propia BR-037 (tope de 2.000 líneas, PR #749) y se renumeró al fusionar. `@rule BR-BPP-SUPPLIER-DOCUMENT-038` en el JSDoc; CONTEXT.md con step-one-v11 y el criterio (BR-038). br:validate 0 errores 0 avisos; citas exit 0.
#5 Relectura real (claude-haiku-5-5, step-one-v11, 2026-11-20, `~/Desktop/ocr-eval/bulk/results/t428-*-claude-haiku-5-5.json`, runner `t428.t428-run.mts`): 450349 → positions=46, negatives=[], credito=[], subtotal 1978, total 2175.8. 105/26 → positions=5, negatives=[PAGO FACTURA DEPOSITO D24/26 -16625 @10], subtotal 15715, total 17325.
#6 /processes:check: business-partner-portal sin cambios (validadores OK). /business-rules:check: actualizados BR-BPP-SUPPLIER-DOCUMENT-038 (nueva) y BR-BPP-SUPPLIER-DOCUMENT-030 (solo el puntero de Tests); se mantienen 030, 034, 035, 036 y BR-BPP-PURCHASE-INVOICE-HEADER-069.
#7 Manual: actualizado el capítulo purchase-invoice-header (es/en): el pago o depósito informativo no aparece como línea. manual:compile OK.

## Experimento T-351 (doc-14): hallazgos graves verificados por ronda

- Ronda 1 (juez A + /code-review medium): 5 verificados (contradicción con la comisión global de BR-030 caso 7; comprobación inválida con líneas con IVA incluido; frase de printedCount que presentaba el depósito como línea; base exenta excluida; puntero de Tests de BR-030 obsoleto). Refutado por YAGNI: factura sin resumen de impuestos. Decisión del propietario: el criterio se limita a anticipos, depósitos y pagos.
- Ronda 2 (juez B, skills cargadas): 1 verificado (la alternativa «o el total impreso» contradecía el criterio) + 1 del orquestador (descripciones del esquema con el alcance antiguo).
- Ronda 3 (juez A, acotada): 0 graves; 1 aviso teórico de redacción en la regla, corregido.
- Auditoría de la fusión con main (colisión de id 037 → 038): 0 hallazgos; espejo del packager sin diferencias.

## Fuera de alcance (tarea aparte, a proponer)

Descuento o comisión por línea guardado en `discountPercent`/`discountAmount` de la posición (BR-030 caso 4 los fija a 0). Evidencia: factura Fred. Olsen LIN-405152/26 (`/Users/carlos/Downloads/117db088-6c39-4782-94b6-ba871b140057.pdf`), columna «Desc./Comisión» por billete.

PR #750 abierta a main (rama task/T-428).

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión con el propietario; el criterio (base imponible) y su alcance se decidieron en la sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #750
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-20T01:19:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
