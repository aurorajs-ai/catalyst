---
id: T-364
title: >-
  Pasar por el modelo la factura dudosa con proveedor concluido y mandarla a
  revisión solo si el modelo no confirma la duda
status: Done
assignee: []
created_date: '2026-11-04T12:28:00Z'
updated_date: '2026-11-04T13:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-341
  - T-362
  - T-363
priority: medium
type: enhancement
ordinal: 235001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura clasificada `DOUBTFUL` pasa a `IN_REVIEW` al terminar la extracción sin identificar al proveedor ni pasar por el modelo. El revisor la recibe sin proveedor y tiene que reprocesarla, aunque el OCR haya leído bien los datos y el paso 2 pudiera confirmarlos. La duda la decide la confianza mínima de `InvoiceId`, `InvoiceTotal` e `InvoiceDate`, no si el valor es correcto.

Evidencia: factura IAG7 `d8455f52-f32e-409a-aff3-069a3cfd1065` (2026-11-04 12:01). Confianzas: número 0,957, fecha 0,966, total 0,658; el total leído (261) es correcto y cuadra con las líneas (145 − 14,50 + 145 − 14,50) y con el desglose (237,27 + 23,73). El CIF B82597345 se leyó del texto (T-363), pero `businessPartnerId` queda nulo porque `extraction-completion.service.ts` mueve a `IN_REVIEW` antes del enrutado. El paso 2 ya relee los campos del diccionario con confianza baja (`decide-extraction-step-two.function.ts`) y guarda las discrepancias en `stepTwoDiscrepancies`.

Hecho cuando: una factura dudosa con proveedor concluido pasa por el paso 2 y solo termina en revisión por la duda si el modelo no confirma los campos que la causaron; sin proveedor concluido va a revisión sin modelo, como ahora.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.types.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.ts
- blueprint/business-partner-portal/business-rules/purchase-invoice-header.md
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-partner-portal/processes.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al terminar la extracción, una factura DOUBTFUL pasa por el enrutado: se identifica al proveedor (CIF del texto y desempate por nombre) antes de decidir nada
- [x] #2 Con el proveedor sin concluir (SEVERAL, NOT_FOUND o TIN_MISMATCH), la factura dudosa pasa a IN_REVIEW con DOUBTFUL_DOCUMENT sin pasar por el modelo
- [x] #3 Con el proveedor concluido (ASSIGNED_BY_CHANNEL, ASSIGNED_BY_TIN, ASSIGNED_BY_RULE o KEPT), la factura dudosa pasa a EXTENDING
- [x] #4 El paso 2 de una factura dudosa pide siempre los campos que causaron la duda (los de confianza bajo doubtThreshold), aunque superen el umbral del paso 2
- [x] #5 Al final del paso 2 (enfoque B del plan), la duda se da por resuelta solo si cada campo que la causó salió EQUAL, REPLACED sin discrepancia o KEPT_HUMAN_CORRECTION; con NOT_FOUND o discrepancia en alguno, la factura pasa a IN_REVIEW con DOUBTFUL_DOCUMENT en la misma transacción que las escrituras del paso 2. Documentado en BR-046
- [x] #6 Reprocesar una factura dudosa desde IN_REVIEW (sin EXTENDING_FAILED) vuelve a pedir al modelo los campos que causaron la duda: la marca es supplier-document.classification = DOUBTFUL. Documentado en BR-046
- [x] #7 Una factura no dudosa sigue el flujo actual sin cambios
- [x] #8 Tests: dudosa sin proveedor, dudosa con proveedor y modelo que confirma, dudosa con proveedor y discrepancia en un campo causante, dudosa con NOT_FOUND en un campo causante, campo causante sobre el umbral del paso 2, y no dudosa sin cambios
- [x] #9 BR-044, BR-046 y la regla de clasificación de supplier-document actualizadas, con @rule en el código que cambia
- [x] #10 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Experimento T-351: sigue doc-14.

## 1. Catálogos consultados

- Reglas de negocio (business-partner-portal):
  - BR-BPP-PURCHASE-INVOICE-HEADER-044 (final de la extracción), -046 (paso 2), -051 (estado e issues: cada issue pertenece a un estado), -052 (quién quita `DOUBTFUL_DOCUMENT`).
  - BR-BPP-SUPPLIER-DOCUMENT-006 (clasificación INVOICE / DOUBTFUL / NOT_INVOICE con umbrales de key-value).
  - Sin contradicción con el enfoque elegido (B). El enfoque A contradice BR-051 (blocking).
- Reglas del harness por `byPath` (`backend/src/@app/**`): HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001. Ningún VIOLATE previsto.

## 2. Declaraciones

- Procesos afectados: None. `business-partner-portal.review-supplier-invoice` no cambia de pantallas ni de pasos; se revisa con /processes:check.
- Reglas de negocio:
  - extiende BR-BPP-PURCHASE-INVOICE-HEADER-044: la factura dudosa pasa por el enrutado; sin proveedor concluido va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`; con proveedor concluido va a `EXTENDING`.
  - extiende BR-BPP-PURCHASE-INVOICE-HEADER-046: el paso 2 de una factura dudosa pide siempre los campos causantes, y termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` si no confirma alguno.
  - extiende BR-BPP-SUPPLIER-DOCUMENT-006: DOUBTFUL ya no implica revisión directa.
  - mantiene BR-051 y BR-052.
- Reglas del harness: COMPLY en todas; HR-PERSISTENCE-001 no aplica (no hay update con delta nuevo).

## 3. Diseño

Hechos medidos que condicionan el diseño:

- La reconciliación del paso 2 solo pone la confianza a null con `REPLACED`. Con `EQUAL` (el modelo confirma) y `NOT_FOUND` la confianza queda baja, así que los datos guardados no dicen qué leyó el paso 2.
- La única fuente persistida de lo que leyó el paso 2 es la traza, y ningún paso lee la traza (BR-046).
- `DOUBTFUL_DOCUMENT` pertenece a `IN_REVIEW` (BR-051, `ISSUE_HOME_STATE`).
- La clasificación DOUBTFUL vive en `supplier-document.classification`, enlazado 1:1 con la factura.
- El worker del paso 2 tiene la reconciliación en memoria justo antes de mover a `EXTRACTED`.

Enfoque A — marca en la factura y decisión en PROCESSING (criterio #5 literal):
- `DOUBTFUL_DOCUMENT` viaja por `EXTENDING`, `EXTRACTED` y `PROCESSING`; la reconciliación pone la confianza a null también con `EQUAL`; PROCESSING recalcula los campos causantes sobre el snapshot.
- Pro: la decisión queda en PROCESSING, como dice el criterio #5.
- Contra: enmienda BR-051 (blocking) y el mover de estados; cambia el significado de la confianza del snapshot para todas las facturas, no solo las dudosas; toca la lista de issues del front.

Enfoque B — decisión al final del paso 2 (ELEGIDO):
- La marca es `supplier-document.classification = DOUBTFUL`, que ya existe y no cambia.
- Los campos causantes se recalculan sin columna nueva: `supplierInvoiceNumber`, `invoiceDate` y `totalAmount` con confianza del snapshot bajo `documentExtraction.doubtThreshold`.
- La decisión del paso 2 añade siempre los campos causantes a los pedidos.
- El worker, con la reconciliación en memoria, mira las entradas de los campos causantes. Si alguna es `NOT_FOUND` o discrepante, mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, con las escrituras y `stepTwoDiscrepancies` en la misma transacción. Si no, mueve a `EXTRACTED` como hoy.
- `KEPT_HUMAN_CORRECTION` cuenta como confirmado: una persona ya decidió el valor.
- Pro: no hay columna nueva, no se enmienda BR-051 y la traza no decide nada. La aceptación manual a `EXTRACTED` no entra en bucle, porque PROCESSING no vuelve a decidir la duda.
- Contra: el criterio #5 cambia de sitio (de PROCESSING al final del paso 2); `processing.service.ts` no se toca.

Motivo de la elección: B usa solo mecanismos que ya existen y no relaja una regla blocking.

Estrategia de test: Vitest unitario sobre la función de decisión (pura) y sobre el worker y el servicio de fin de extracción con dobles de los puertos. Runner: `pnpm --filter aurora-back test src/@app/business-partner-portal/`.

## 4. Pasos (TDD: test que falla antes de cada implementación)

1. Función pura de campos causantes (snapshot + umbral → lista de campos): test de los tres campos, de un valor vacío y de confianza null.
2. Decisión del paso 2: test de un campo causante sobre el umbral del paso 2 que se pide igual (criterio #7.4); luego la implementación en `decide-extraction-step-two.function.ts` y en el servicio y los tipos de decisión.
3. Fin de extracción: tests de dudosa sin proveedor (`IN_REVIEW` + `DOUBTFUL_DOCUMENT`, sin modelo) y dudosa con proveedor (`EXTENDING`); luego `extraction-completion.service.ts` y el enrutado.
4. Worker del paso 2: tests de modelo que confirma (`EXTRACTED`) y de discrepancia o `NOT_FOUND` en un campo causante (`IN_REVIEW` + `DOUBTFUL_DOCUMENT`); luego la implementación.
5. Factura no dudosa: test de regresión del flujo actual.
6. Reglas BR-044, BR-046 y BR-BPP-SUPPLIER-DOCUMENT-006 con `business-rules-guard`, `@rule` en cada función cambiada, `pnpm br:validate`, /processes:check y /business-rules:check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de criterios (rama task/T-364, commit 310aa3496):
- #1 completion.service.ts pasa isDoubtful al enrutado; routing.service.ts identifica antes de decidir.
- #2 routing.service.ts: SEVERAL/NOT_FOUND/TIN_MISMATCH -> IN_REVIEW + DOUBTFUL_DOCUMENT sin decisión; routing.service.spec.ts.
- #3 routing.service.ts: proveedor concluido -> EXTENDING (los 4 estados en el spec).
- #4 decide-extraction-step-two.function.ts (DOUBT_CAUSE); spec 'causing field above the step-two threshold still requested'.
- #5 is-doubt-unresolved.function.ts + worker.ts (mismo moveTo que el writer); BR-061 casos 18-20.
- #6 Reprocesar -> routing -> decision.service.ts; BR-061 casos 22-23 (IN_REVIEW y ERROR).
- #7 decision.service.ts devuelve [] si no es DOUBTFUL; tests de no dudosa en worker, routing y decide.
- #8 tests en routing, worker (confirma, discrepancia, NOT_FOUND, no dudosa), decide (sobre umbral).
- #9 BR-044 -> -060, BR-046 -> -061, SUPPLIER-DOCUMENT-023 -> -024 (derogación + sucesora); @rule en las funciones cambiadas.
- #10 /processes:check: business-partner-portal sin cambios. /business-rules:check: actualizados BR-BPP-PURCHASE-INVOICE-HEADER-060, -061, BR-BPP-SUPPLIER-DOCUMENT-024 (derogadas -044, -046, SUPPLIER-DOCUMENT-023).
- Tests: pnpm --filter aurora-back test src/@app/business-partner-portal/ -> 151 files, 2195 tests passed. br:validate 0/0. hr:lint-barrels sin violaciones.

Experimento T-351 (doc-14) — rondas de judgment-day (1 juez, Medium directa):
- Ronda 1: 1 hallazgo grave verificado (CRITICAL: confianza null en el snapshot vs ?? 0 del clasificador -> factura dudosa sin campos causantes llegaba a EXTRACTED) + 3 WARNING reales (BR-023 seguía activa, BR-024 remitía a -044, Reprocesar desde ERROR sin documentar). /code-review medium coincidió en el CRITICAL.
- Ronda 2 (re-juicio acotado): 0 graves; 1 WARNING teórico (valor sustituido por el paso 2 vuelve a contar como causante al reprocesar) -> documentado en BR-061, sin código.
- Corrección del orquestador antes del juicio: EQUAL/KEPT_HUMAN_CORRECTION con discrepancia contaban como no resueltos (contra el criterio #5).

PR: https://github.com/avvale/aurora-catalyst/pull/645 (rama task/T-364). El reconciliador cierra la tarea al fusionar.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised en la tarea; diseño abierto (marca de duda) decidido con el usuario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #645
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-04T13:55:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
