---
id: T-428
title: 'Paso 1: un depósito ya cobrado no se lee como línea de la factura'
status: In Progress
assignee: []
created_date: '2026-11-19T20:43:00Z'
updated_date: '2026-11-19T23:24:00Z'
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
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-partner-portal/CONTEXT.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El prompt de sistema del paso 1 decide si una entrada es línea por la base imponible: una deducción que la base imponible impresa descuenta es una línea negativa (BR-BPP-SUPPLIER-DOCUMENT-030); una entrada que no entra en la base (pago recibido, depósito cobrado, saldo pendiente) es informativa y no es línea; un «SUBTOTAL» impreso antes de la deducción no es la base
- [ ] #2 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube de versión (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #3 Test de la petición que fallaría si se quitara la instrucción nueva
- [ ] #4 Regla de negocio nueva que extiende BR-BPP-SUPPLIER-DOCUMENT-030, con @rule en el código, y CONTEXT.md con la versión nueva
- [ ] #5 Relectura con el paso 1: la factura 450349 guarda 46 posiciones (23 City Tax + 23 desayunos), sin línea de depósito ni de «Credito»; la factura 105/26 (EUROFORUM) guarda su línea «PAGO FACTURA DEPOSITO D24/26» de −16.625 al 10 %
- [ ] #6 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
