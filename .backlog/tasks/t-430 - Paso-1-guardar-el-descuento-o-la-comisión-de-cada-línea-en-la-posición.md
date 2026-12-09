---
id: T-430
title: 'Paso 1: guardar el descuento o la comisión de cada línea en la posición'
status: Done
assignee: []
created_date: '2026-11-20T01:19:00Z'
updated_date: '2026-11-21T07:54:00Z'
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
  - /Users/carlos/Downloads/117db088-6c39-4782-94b6-ba871b140057.pdf
priority: medium
type: feature
ordinal: 302001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando una factura aplica el descuento o la comisión en cada línea (columna propia por línea), el paso 1 guarda solo el importe neto de la posición y deja `discountPercent` y `discountAmount` a 0, como ordena el caso 4 de BR-BPP-SUPPLIER-DOCUMENT-030. El descuento de cada línea se pierde: la factura no dice cuánto se descontó ni dónde.
Evidencia: factura Fred. Olsen LIN-405152/26 (INTEGRAIAV, 135 billetes): columnas «Importe», «Base C.», «Desc./Comisión» y «Total» por billete; p. ej. 77,35 − 5,41 = 71,94. Subtotal impreso 8.993,09 − 1.315,98 de comisiones = 7.677,11 (total de la factura; IGIC 0 %). Caso distinto de T-428 (anticipo o depósito) y del descuento global (línea negativa, BR-030), que no cambian.
Decisiones abiertas para el propietario (por eso va supervisada): qué guarda cada campo de la posición con un descuento por línea (`unitPrice` y `subtotal` bruto o neto, `positionTotal` neto), y si `discountPercent` se calcula o queda vacío cuando la factura solo imprime el importe.
Hecho cuando: la comisión o el descuento de cada línea queda en `discountAmount` (y `discountPercent` según la decisión) de su posición, una regla nueva deroga el caso 4 de BR-030, y la relectura de LIN-405152/26 cuadra.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
- blueprint/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El paso 1 lee el descuento o la comisión impresos en cada línea y la posición lo guarda en discountAmount (y discountPercent según la decisión del propietario), con el significado de unitPrice, subtotal y positionTotal documentado en la regla nueva
- [x] #2 Regla nueva que deroga el caso 4 de BR-BPP-SUPPLIER-DOCUMENT-030, con @rule en el código y CONTEXT.md actualizado; el descuento global (línea negativa) y el anticipo o depósito (BR-BPP-SUPPLIER-DOCUMENT-038) no cambian
- [x] #3 BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION sube de versión (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [x] #4 Tests de la petición y de los mapeadores que fallarían si se quitara la lectura del descuento por línea
- [x] #5 Relectura de LIN-405152/26 con el paso 1: cada billete guarda su comisión; la suma de comisiones es 1.315,98 y las líneas cuadran con el total 7.677,11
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
## 1. Catálogos consultados
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-030 (caso 4 y frase «Un descuento de una línea queda en su importe neto…»), BR-BPP-SUPPLIER-DOCUMENT-033 (columnas de una línea convertida), BR-BPP-SUPPLIER-DOCUMENT-036 (`printedCount`, «línea idéntica»), BR-BPP-SUPPLIER-DOCUMENT-038 (anticipo), BR-BPP-PURCHASE-INVOICE-HEADER-069 (versión del prompt), -074 y -018 (sumas por `positionTotal`, no cambian).
- Contradicción: el caso 4 de BR-030 contradice el contrato del YAML de la posición (`unitPrice`/`subtotal` antes del descuento, `discountAmount` restado). El propietario decidió (2026-11-20) seguir el YAML: se deroga.
- Reglas del harness (`byPath` `backend/src/@app/**`): HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001 — sin ficheros nuevos ni imports entre BC: COMPLY.

## 2. Declaraciones
- Procesos afectados: ninguno (el paso de extracción no cambia de forma; se comprueba con `/processes:check`).
- Reglas de negocio: deroga BR-BPP-SUPPLIER-DOCUMENT-030 (sustituida por la nueva BR-BPP-SUPPLIER-DOCUMENT-039, que copia todo salvo el descuento de línea); la nueva regla extiende BR-BPP-SUPPLIER-DOCUMENT-033 para la línea convertida con descuento; mantiene -036 (con los campos nuevos en «línea idéntica»), -038, HEADER-069, -074, -018. Comprobar el id libre contra origin/main antes de la PR.
- Reglas del harness: COMPLY (ver 1).

## 3. Diseño
Decisiones del propietario (2026-11-20):
- `unitPrice` y `subtotal` brutos: sin descuento y sin impuestos. `positionTotal` neto, como hoy. `discountAmount` = descuento o comisión impresos en la línea.
- `discountPercent` solo si la factura imprime un porcentaje; si no, 0.

Petición del paso 1: cada línea gana `discountAmount` y `discountPercent`, `number` NO anulable (0 cuando no hay): no consumen unión (límite de 16, hoy 11). `amount` sigue siendo el importe NETO de la línea (columna «Total»), porque la conciliación BR-027/033 suma `amount` contra el subtotal; `unitPrice` es el precio antes del descuento. Cada factura imprime el descuento a su manera, así que el prompt no nombra columnas de un proveedor: ordena al modelo cuadrar primero UNA línea con sus columnas (precio × cantidad − descuento = importe de la línea) para deducir qué columna es el precio, cuál el descuento y cuál una base de cálculo que no entra en el importe (p. ej. «Base C.» en LIN-405152/26, base de la comisión), y leer las demás líneas igual (propietario, 2026-11-20). El descuento global (línea negativa) y el anticipo no cambian. «Línea idéntica» incluye los dos campos. Versión `step-one-v12`.

Línea convertida (impuesto incluido) con descuento. Opciones:
- A) Escalar el bruto con el mismo factor que el neto: `subtotal` = bruto impreso × (neto convertido / `amount` impreso), `discountAmount` = `subtotal` − `positionTotal`, `unitPrice` = `subtotal` / cantidad. Sin descuento da exactamente lo de hoy (BR-033). Mantiene `subtotal − discountAmount = positionTotal`.
- B) Dejar la línea convertida como hoy (neto en todo, descuento 0). Pierde el descuento en ese caso.
- Elegida A (confirmada por el propietario, 2026-11-20): mandan el total y los impuestos de la factura; una línea impresa con IVA se registra sin IVA, y `unitPrice` y `subtotal` se calculan para encajar con el neto convertido. Es la misma fórmula, sin rama nueva, y no pierde el dato.

Revisión de dudas (`validate-line-tax-corrections`) y lector de cifras impresas (`read-printed-invoice-figures`): repiten la conversión con la misma función de columnas, así que reciben el descuento de la línea. Un `ocrData` de `step-one-v11` no trae los campos: el lector los toma como 0.

Estrategia de test: Vitest, `pnpm --filter aurora-back test src/@app/business-partner-portal/`. Tests que fallarían si se quitara la lectura del descuento.

## 4. Pasos (TDD: test en rojo antes de cada implementación)
1. Esquema y prompt del paso 1: test de los campos en `lines` (no anulables), del texto del prompt y de `step-one-v12`; después el cambio.
2. Mapeador de la respuesta y tipo `BusinessPartnerPortalInvoiceOcrLine`: test de que pasa `discountAmount`/`discountPercent` y de que agrupa por ellos en `printedCount`; después el cambio.
3. Función de columnas: tests de línea neta con descuento (82,24 / 15,00 / 67,24), con porcentaje impreso, y de línea convertida con descuento (opción A); después el cambio.
4. Mapeador a la factura: test de la posición con `discountAmount`/`discountPercent` y del descuento global que sigue a 0; después el cambio. `@rule` nuevo.
5. Lector de cifras impresas y revisión de dudas: test de que conservan el descuento al repetir la conversión, y de `ocrData` v11 sin los campos; después el cambio.
6. Regla BR-BPP-SUPPLIER-DOCUMENT-039 con `catalyst-business-rules-guard`, derogación de -030, índice, CONTEXT.md.
7. `node scripts/packager/publish.mjs` (espejo de plantillas) y verificación del espejo.
8. Relectura en vivo de LIN-405152/26 con el paso 1 (el propietario lanza la llamada con su clave): 135 billetes, suma de comisiones 1.315,98, líneas = 7.677,11. Medir también que la gramática estricta no da 400.
9. `/processes:check`, `/business-rules:check`, revisión del manual.
10. Puerta Medium: judgment-day (un juez, veredicto doble) + `/code-review medium`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios (2026-11-21)
- #1: paso 1 con `discountAmount`/`discountPercent` no anulables (`step-one-answer.types.ts`); columnas brutas/netas en `line-amount-columns.function.ts`; significado en BR-BPP-SUPPLIER-DOCUMENT-039.
- #2: BR-BPP-SUPPLIER-DOCUMENT-039 sustituye a -030 (derogada); `@rule` 039 en las funciones tocadas; CONTEXT.md actualizado; descuento global y anticipo (038) sin cambios (casos 1-3 y 5-7 de 039).
- #3: `step-one-v12` (y `step-two-v7` por el arreglo del paso 2, BR-BPP-PURCHASE-INVOICE-HEADER-083).
- #4: tests de petición, mapeadores, columnas, lector de cifras y revisión de dudas; cada uno vio el rojo antes del verde.
- #5: relectura en vivo de LIN-405152/26 con `claude-haiku-5-5`: 135 posiciones, `discountAmount` 1.315,98, `subtotal` 8.993,09, `positionTotal` 7.677,11 = total; 0 líneas con `subtotal − discountAmount ≠ positionTotal`; 0 líneas con «Base C.» como precio.
- #6: procesos sin cambios (`processes:validate` OK); reglas actualizadas BR-BPP-SUPPLIER-DOCUMENT-039 (nueva, sustituye a -030), BR-BPP-PURCHASE-INVOICE-HEADER-083 (nueva, extiende -080).
- #7: manual actualizado: `purchase-invoice-header` (es, en), párrafo del descuento de línea.

## Experimento T-351 (doc-14): rondas de verificación
- judgment-day R1 (1 juez): 0 críticos, 3 WARNING reales verificados (prompt con cifras de la factura; porcentaje sin importe; caso 4d de la regla) + 1 sugerencia → arreglados.
- Re-juicio R2 (1 juez): ledger resuelto; 2 WARNING reales de texto (caso 4d en línea convertida, CONTEXT.md) + 1 teórico (descripción del esquema) → arreglados.
- `/code-review medium`: 4 importantes; verificados 2 (redondeo del descuento al decimal de la columna; paso 2 sin descuento → incluido en la tarea por decisión del propietario); 2 sin incidente (signo, línea que no cuadra).
- Juez del cambio del paso 2: 0 reales; 1 teórico, 1 sugerencia (título del test) → aplicada.

## Decisiones del propietario
- `unitPrice`/`subtotal` brutos sin descuento ni impuestos; `positionTotal` neto.
- `discountPercent` con porcentaje impreso (importe calculado si no se imprime); si no, 0 (no anulable, sin unión).
- El prompt no nombra columnas de proveedor: el modelo cuadra una línea para deducirlas.
- Impuesto incluido: mandan total e impuestos; opción A (escalar bruto y descuento con el factor del neto).
- El arreglo del paso 2 entra en T-430.

PR #751 abierta contra main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #751
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-21T07:54:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
