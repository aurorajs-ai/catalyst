---
id: T-277
title: >-
  Publicar en el motor de reglas las discrepancias por campo y los campos
  personalizados de línea
status: Done
assignee: []
created_date: '2026-10-15 11:00'
updated_date: '2026-10-20 12:16'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-276
  - T-288
  - T-293
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 146001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una discrepancia entre el paso 1 y el paso 2 solo debe mandar la factura a revisión en los campos que el cliente considera sensibles, y el localizador es un campo de línea que el motor de reglas hoy no ve.
Evidencia: el registro del motor solo publica los campos personalizados de cabecera (backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts); ya existe un campo calculado como precedente (SUPPLIER_EXISTS). PRD doc-12, decisión 4. Las decisiones de la exploración del 2026-10-19 están en las notas.
Hecho cuando: el motor ve un campo calculado de discrepancia por cada campo del diccionario y los campos personalizados de línea, una regla decide qué discrepancias mandan la factura a revisión, y el revisor puede aprobar y reprocesar una factura en revisión.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- blueprint/automation/rules-engine-field.aurora.yaml
- backend/src/@app/automation/rules-engine-field/
- frontend/src/app/domains/admin/apps/automation/rules-engine-field/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El registro del motor publica un campo calculado de discrepancia por cada campo del diccionario (por ejemplo DISCREPANCY_LINE_CF_locator), generado desde el diccionario sin escribirlo a mano, con tests
- [x] #2 Los campos personalizados de línea se publican en el motor en la forma «alguna línea…», igual que su discrepancia, con tests
- [x] #3 Un campo nuevo del diccionario aparece en el motor sin cambiar código
- [x] #4 La discrepancia es un dato sí/no (OPTIONS Yes=true / No=false); en un campo de línea, un valor por línea. Sin una regla para un campo, su discrepancia no cambia el estado de la factura; con la regla DISCREPANCY_<campo> EQUALS true → MOVE_TO_STATE IN_REVIEW, la factura pasa a revisión, con tests
- [x] #5 La discrepancia de un campo solo cuenta en la primera evaluación después del paso 2; en las re-evaluaciones posteriores (guardado manual, transición manual IN_REVIEW → EXTRACTED) vale false (en línea, false en cada línea), y un reproceso con un paso 2 nuevo la vuelve a levantar, con tests
- [x] #6 El detalle de una factura en IN_REVIEW muestra el botón «Aprobar y reprocesar», que ejecuta la transición manual IN_REVIEW → EXTRACTED; esa acción cuenta como revisión de todas las discrepancias
- [x] #7 El código de un campo del motor (rules-engine-field.code) admite 128 caracteres, con su migración, y los códigos de los campos personalizados usan la clave tal cual (CF_<clave>, LINE_CF_<clave>, DISCREPANCY_CF_<clave>, DISCREPANCY_LINE_CF_<clave>), sin normalizarla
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
## Decisiones de la exploración (2026-10-19, con el propietario)

- **Tabla de negocio.** Los campos nuevos se registran solo en el registro de negocio, no en `fieldsService.fields()`: la tabla de identificación se evalúa antes del paso 2 y ahí la discrepancia sería siempre nula.
- **Generación al arrancar.** Los campos salen del diccionario al arrancar; un campo nuevo necesita reiniciar la aplicación, igual que los campos personalizados de cabecera hoy (`registerEntity` es una vez por proceso). Cumple el criterio #3: sin cambiar código.
- **Códigos.** `rules-engine-field.code` sube de 64 a 128 (único índice `(entityId, code)`; ampliar un varchar en Postgres no reescribe tabla ni índice). Los campos personalizados usan la clave tal cual, sin mayúsculas, porque normalizarla fundiría `Locator` y `locator`. Los de cabecera pasan de `CF_<definitionId>` a `CF_<clave>`; producción no tiene datos. Los FIXED usan el código que ya tienen en el motor (`DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`).
- **Vida de la discrepancia.** Con la discrepancia leída siempre de la última traza del paso 2, la factura no saldría nunca de revisión: la única salida de IN_REVIEW es la transición manual a EXTRACTED, que vuelve a ejecutar el motor (`RE_IDENTIFICATION`). Decisión: la discrepancia solo cuenta en la primera evaluación después del paso 2. Lo que escribe un humano manda (`KEPT_HUMAN_CORRECTION`, BR-027), y la transición manual cuenta como revisión aunque el revisor no cambie el campo.
- **Botón «Aprobar y reprocesar».** La mutación `businessPartnerPortalTransitionPurchaseInvoiceHeader` existe en la API y en `purchase-invoice-header.graphql.ts:389`, pero ningún componente la llama. Entra en esta tarea.
- **Campos de línea y listas.** El motor no sabe evaluar un campo posición a posición ni comparar con una lista. Se saca a T-293, de la que esta tarea depende. Cada posición se evalúa aislada: basta una posición que no cumpla para mandar la factura a revisión.
- **Solape a vigilar.** T-280 y T-281 regeneran `purchase-invoice-header` (front incluido), y esta tarea añade el botón en ese módulo.

## Evidencia de los criterios (2026-10-20)
- #1, #3: dictionary-fields.service.ts discrepancyFields() deriva de la semilla FIXED y de listActiveDefinitions(HEADER|POSITION) al arrancar; registration.ts:103-111. Tests: dictionary-fields.service.spec (22 discrepancias), registration.spec.
- #2: LINE_CF_<clave> con isLine, un valor por posición (dictionary-fields.service.ts:120-153). La discrepancia de línea es escalar «alguna línea discrepante» (decisión del propietario tras judgment-day: NOT_EXISTS = ninguna línea discrepante).
- #4: discrepancy-rule.spec.ts con el motor real (automationRulesEngineRun): sin regla para el campo no hay movimiento; DISCREPANCY_* EXISTS → MOVE_TO_STATE IN_REVIEW mueve la factura; casos NOT_EXISTS.
- #5: worker.ts pasa reconciliation.entries a resume; solo esa evaluación recibe stepTwoFieldReads; guardado y RE_IDENTIFICATION reciben null. Tests: identification.spec, worker.spec, evaluation.spec, edition.spec.
- #6: purchase-invoice-header-detail.component.ts (botón approve-reprocess-button) + fetcher transitionPurchaseInvoice; component.spec, fetcher.spec, derive.spec (14 ficheros, 231 tests).
- #7: migración 20261020071802_widen-rules-engine-field-code (varchar(128)); field-code.function.ts usa la clave tal cual. Sonda AppModule (app.e2e-spec) verde.
- DoD: back BC 124 ficheros / 1846 tests; Prettier limpio salvo snapshot.json de drizzle (los anteriores tampoco); lint de barrels sin hallazgos en el diff. judgment-day: 2 jueces, 3 hallazgos verificados y corregidos (8368a56ab), re-juicio APROBADO.

## Evidencia actualizada de #4 y #5 (2026-10-20, commit 5b8a8daf7)
- #4: discrepancias OPTIONS Yes/No (dictionary-fields.service.ts, YES_NO_OPTIONS); en línea, isLine con un booleano por posición leído de las posiciones. discrepancy-rule.spec.ts con el motor real y EQUALS: regla en otro campo → sin movimiento; línea 2 de 3 discrepante con EQUALS true → IN_REVIEW; ninguna discrepante → sin movimiento; cabecera discrepante → IN_REVIEW; EQUALS false se cumple por las líneas limpias (semántica línea a línea aceptada).
- #5: sin lecturas del paso 2, cabecera false y línea [false, false, false]; casos (d) y (f) del mismo spec. Re-juicio de 5b8a8daf7 sin hallazgos de código.
- Los demás criterios mantienen la evidencia anterior.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con mode:supervised; SDD interactivo con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #486
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-19 10:35
---
Aparcada en To Do el 2026-10-19 tras la exploración: depende de T-293 (campos de línea posición a posición y operadores IN / NOT_IN en el motor). El alcance se amplió con el propietario: botón «Aprobar y reprocesar», vida de la discrepancia y códigos de 128. Decisiones en las notas.
---

created: 2026-10-20 06:57
---
Retomada el 2026-10-20: T-293 está en Done (PR #484).
---

created: 2026-10-20 09:49
---
Criterios #4 y #5 reescritos con el propietario el 2026-10-20: la discrepancia pasa a ser un dato sí/no honesto (OPTIONS Yes/No, regla EQUALS true) y, en línea, un valor por línea evaluado de forma aislada; fuera de la primera evaluación vale false. Motivo: EXISTS sobre true/null era un truco. El tipo BOOLEAN del motor y la marca «parar aquí» por regla van en T-298 y T-299.
---

created: 2026-10-20 11:50
---
Alcance ampliado con el propietario el 2026-10-20: esta tarea depende ahora de T-298 (tipo BOOLEAN del motor) y hace su propia conversión a BOOLEAN (criterio #8). Antes de seguir, actualizar la rama desde main con T-298. Dos efectos del rebase: (1) T-298 deroga BR-BPP-PURCHASE-INVOICE-HEADER-025 (caso 23: BOOLEAN ya no se compara como TEXT), así que esta tarea deroga la sucesora que crea T-298, no la 025; (2) conflicto esperado en el registro de la cabecera (business-partner-portal-purchase-invoice-header-rules-engine.registration.ts y su spec), donde T-298 mapea BOOLEAN a BOOLEAN en customField.
---

created: 2026-10-20 12:09
---
Corrección del 2026-10-20: T-277 se fusionó (PR #486) antes de que llegara T-298, así que la conversión a BOOLEAN de las discrepancias y de los campos personalizados de línea vuelve a T-298. Se quita el criterio #8 y la dependencia de T-298 que se añadieron hoy.
---

created: 2026-10-20 12:10
---
2026-10-20: quitada la dependencia de T-298, que estaba invertida. T-298 (criterio #4) migra al tipo BOOLEAN las discrepancias que publica esta tarea, así que es T-298 quien necesita a T-277, no al revés. T-277 ya está fusionada (PR #486).
---

created: 2026-10-20 12:16
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
