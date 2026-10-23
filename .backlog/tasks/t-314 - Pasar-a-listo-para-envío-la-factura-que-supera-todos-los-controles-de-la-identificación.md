---
id: T-314
title: >-
  Pasar a listo para envío la factura que supera todos los controles de la
  identificación
status: In Progress
assignee: []
created_date: '2026-10-22 22:42'
updated_date: '2026-10-23 11:05'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-20
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: bug
ordinal: 189001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ninguna factura llega a SAP de forma segura y una factura atascada no tiene salida. La tabla de negocio del motor (APPROVE, HOLD, MOVE_TO_STATE) se evalúa antes del veredicto, del control de duplicados y de la validación de impuestos, así que una regla APPROVE o HOLD se los salta. EXTRACTED mezcla tres situaciones (en espera, procesándose, atascada) y no hay forma segura de reprocesar una factura atascada. Guardar una factura evalúa las reglas y puede moverla, borrarla o reenviarla.
Evidencia: orden de runSecondHalf en backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:165-184; APPROVE mueve desde cualquier estado con transición automática (...header-rules-engine.registration.ts:146-173); la liberación de una retención va directa a READY_TO_SEND (...hold-releaser.service.ts:82-97); la transición no bloquea la fila (...transitioner.adapter.ts:75-95); el guardado evalúa las dos tablas (...edition.service.ts:256-258).
Diseño decidido con el propietario (2026-10-23, decisiones a-f en las notas): la fase de extracción (en RECEIVED) identifica al proveedor y decide el paso 2; EXTRACTED es la extracción terminada de un documento verificado como factura y espera al job; el job toma la factura de forma atómica y la pasa a PROCESSING, que ejecuta siempre identificación, campos obligatorios, veredicto, duplicados, impuestos y tabla de negocio; la aprobación es una regla final APPROVE configurada como dato; un cron horario pasa a PROCESSING_TIMEOUT lo atascado; guardar solo guarda los datos y reprocesar es siempre una acción explícita.
Hecho cuando: una factura correcta llega a READY_TO_SEND con la regla final, ninguna llega a READY_TO_SEND ni a HELD sin los tres controles, toda factura atascada acaba en PROCESSING_TIMEOUT y se puede reprocesar, y guardar nunca ejecuta el flujo.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- cliter/business-partner-portal/
- cliter/iag7/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La fase de extracción, con la factura en RECEIVED, hace OCR, comprueba documento dudoso o manejador fallido (si lo es, pasa directa a IN_REVIEW con la transición automática nueva RECEIVED -> IN_REVIEW), identifica al proveedor (CIF + tabla de identificación), anota el resultado en la traza y decide el paso 2; solo un documento verificado como factura entra en EXTRACTED; si la reanudación del paso 2 falla, pasa directa a IN_REVIEW (EXTENSION_IN_PROGRESS -> IN_REVIEW)
- [ ] #2 PROCESSING ejecuta, en este orden, identificación de proveedor, campos obligatorios, veredicto, duplicados, impuestos y tabla de negocio; si hay un resultado de identificación anotado y sin usar (primer recorrido), no identifica: usa lo anotado, con las lecturas del paso 2 si las hubo, y lo marca como usado; si no lo hay (reprocesado), identifica con los datos actuales; cada paso tras la identificación solo actúa si la factura sigue en PROCESSING; PROCESSING nunca decide el paso 2
- [ ] #3 APPROVE solo mueve a READY_TO_SEND una factura en PROCESSING; desde cualquier otro estado falla, y el fallo queda en la traza de la factura
- [ ] #4 Hay tests que demuestran que una factura con un duplicado, con un error de impuestos o sin proveedor no llega a READY_TO_SEND ni a HELD aunque una regla la apruebe o la retenga, y que APPROVE no deshace una retención de la misma evaluación
- [ ] #5 PROCESSING (categoría entrada) y PROCESSING_TIMEOUT (categoría error) son estados mínimos; la configuración inicial declara las transiciones nuevas (EXTRACTED -> PROCESSING, salidas desde PROCESSING, PROCESSING -> PROCESSING_TIMEOUT, PROCESSING_TIMEOUT -> EXTRACTED manual, HELD -> IN_REVIEW manual, RECEIVED -> IN_REVIEW, EXTENSION_IN_PROGRESS -> IN_REVIEW), y el manejador de transiciones permite HELD -> IN_REVIEW
- [ ] #6 Entrar en EXTRACTED encola el job de proceso; el job lee la factura con SELECT ... FOR UPDATE dentro de una transacción y solo la pasa a PROCESSING si sigue en EXTRACTED; un test con dos tomas simultáneas demuestra que solo una procesa la factura
- [ ] #7 Ningún punto de entrada (fin de la extracción, fin del paso 2, transiciones manuales, forzar duplicado, liberación por SAP) ejecuta el proceso por su cuenta: solo mueve la factura a EXTRACTED
- [ ] #8 Un cron horario, con advisory lock de PostgreSQL, pasa a PROCESSING_TIMEOUT toda factura cuya última entrada en PROCESSING es más antigua que businessPartnerPortal.processing.timeoutMinutes (tools key-value, 60 por defecto, leída en cada pasada) y vuelve a encolar las facturas que esperan en EXTRACTED más de ese tiempo
- [ ] #9 La transición manual PROCESSING_TIMEOUT -> EXTRACTED reprocesa la factura entera y exige un rol autorizado
- [ ] #10 Guardar una factura solo guarda sus datos: no cambia el estado, no evalúa ninguna tabla de reglas y no reprocesa; se retira la excepción de la factura BLOCKED_WITHOUT_SUPPLIER con proveedor asignado; el flujo solo se ejecuta al reprocesar (transición manual a EXTRACTED)
- [ ] #11 Una factura en las categorías entrada, espera, listo para envío, enviado o archivado no se puede guardar: el backend responde 409 y la pantalla muestra los campos en solo lectura con el botón de guardar desactivado
- [ ] #12 cliter/iag7/CONTEXT.md añade la regla final APPROVE sin condiciones, la última de la tabla de negocio, la retención con parar la evaluación, y cómo reprocesar una factura atascada o en revisión
- [ ] #13 El PRD de IAG7 (doc-8) y las reglas de negocio afectadas de purchase-invoice-header describen los estados, el orden y la norma de guardado nuevos
- [ ] #14 Las transiciones nuevas se añaden a la máquina de la base de desarrollo con un ajuste puntual tras el merge, sin migración de datos en el código
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión (a) del propietario, 2026-10-23: la identificación de proveedor (identificación por CIF + tabla de identificación) y la decisión del paso 2 se ejecutan en la fase de extracción, antes de EXTRACTED. EXTRACTED significa «extracción terminada del todo» (con o sin paso 2) y PROCESSING ejecuta siempre lo mismo: identificación de proveedor otra vez, campos obligatorios, veredicto, duplicados, impuestos y tabla de negocio. PROCESSING nunca decide el paso 2, así que no necesita distinguir primer recorrido de reprocesado. La identificación de proveedor se ejecuta dos veces en el primer recorrido; el diseño debe comprobar que la segunda no duplica trazas (copia de datos fiscales y ASSOCIATE_TO_SUPPLIER). Límite aceptado (igual que hoy): si el proveedor solo aparece tras el paso 2, la IA leyó los campos del perfil global.

Decisión (b) del propietario, 2026-10-23: una factura dudosa, o con un manejador del evento «factura extraída» fallido, se decide antes de moverla y pasa directa a IN_REVIEW con transiciones automáticas nuevas RECEIVED -> IN_REVIEW y EXTENSION_IN_PROGRESS -> IN_REVIEW (fallo de la reanudación del paso 2). Nunca entra en EXTRACTED, así que el job de proceso no puede tomarla. Definición del propietario: EXTRACTED es la extracción terminada de un documento verificado como factura. EXTRACTED tiene una sola salida, PROCESSING. Al devolverla al flujo desde IN_REVIEW entra en el proceso sin paso 2.

Decisión (c) del propietario, 2026-10-23: la toma de una factura por el job de proceso es atómica. Dentro de una transacción, el job lee la factura con SELECT ... FOR UPDATE, comprueba que sigue en EXTRACTED y la pasa a PROCESSING; un segundo job espera, lee PROCESSING y no hace nada. Motivo medido: la transición valida el estado de origen con un valor leído antes y no bloquea la fila (automation-state-machine-transitioner.adapter.ts:75-95). Solo en el BC del portal; la máquina de automation no cambia. Test: dos tomas simultáneas, solo una pasa a PROCESSING.

Decisión (d) del propietario, 2026-10-23: la factura no se puede editar en las categorías entrada (RECEIVED, EXTENSION_IN_PROGRESS, EXTRACTED, PROCESSING) y listo para envío (READY_TO_SEND), además de enviado y archivado, que ya estaban bloqueadas. Backend: guardar devuelve 409 (se añaden las dos categorías a LOCKED_CATEGORIES de business-partner-portal-assert-purchase-invoice-header-is-editable.function.ts, con un mensaje propio para «se está procesando»). Pantalla: campos en solo lectura y botón de guardar desactivado (LOCKED_STATE_CATEGORIES de purchase-invoice-review.derive.ts:509-515, canModify). Motivo: en esas categorías trabaja el sistema; un guardado escribiría a la vez que la extracción o el proceso, podría aprobar una factura en PROCESSING antes de sus controles, o cambiar una factura ya encolada para el envío. Revisión, espera y error siguen editables.

Decisión (e) del propietario, 2026-10-23: también se bloquea la categoría espera (HELD y el reservado PENDING_APPROVAL), porque la liberación lleva la factura directa a READY_TO_SEND sin repetir los controles. Para poder corregir una factura retenida se añade la transición manual HELD -> IN_REVIEW, con rol, en la configuración inicial, y el manejador de transiciones la permite (hoy solo deja salir de HELD por release-hold). El trabajo de liberación pendiente no se cancela: si la factura ya no está en HELD, el worker no hace nada (hold-releaser.service.ts:70-71). Efecto aceptado: al devolverla al flujo y reprocesarla, la regla de retención vuelve a cumplirse y la retiene otros N días desde cero; lo decide la configuración de la regla, no el código.

Decisión (g) del propietario, 2026-10-23, que corrige la (a): una sola identificación de proveedor por recorrido. En el primer recorrido, la fase de extracción identifica una vez y anota en la traza el resultado (y, si hubo paso 2, sus lecturas), como ya hace hoy la pausa del paso 2 (readRecordedRequest; identification.service.ts:107-110: «no second resolve [...] would lose the mismatch the first resolve saw»). PROCESSING comprueba si hay un resultado anotado sin usar: si lo hay, no identifica, usa lo anotado y lo marca como usado; si no lo hay (reprocesado), identifica con los datos actuales. Resuelve las dos escaladas del diseño: E1 (la discrepancia de canal de sociedad y SUPPLIER_TIN_MISMATCH no se pierden) y E2 (las lecturas del paso 2 llegan a los campos DISCREPANCY_*). En un reprocesado, la identificación valida lo que corrigió una persona o resuelve lo que cambió (equivalencia nueva, proveedor traído por SAP). Corrección mía: había justificado la doble identificación con que el paso 2 puede leer un CIF nuevo; el código no re-identifica tras el paso 2 a propósito, y ese CIF se usa al reprocesar.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-22 22:45
---
2026-10-23: el PRD de IAG7 (doc-8) ya está corregido por decisión del propietario: F7 y la sección 3 describen el orden identificación -> campos obligatorios -> motor de reglas -> veredicto -> duplicados -> impuestos -> lista para envío, y por qué los duplicados van después del motor. Del criterio #4 queda solo la parte de las reglas de negocio de purchase-invoice-header.
---

created: 2026-10-22 23:01
---
2026-10-23, criterios y descripción reescritos tras /opsx:explore con el propietario (tarea editada pasando por To Do). Corrección: el criterio anterior #3 (duplicados después del motor) partía de un dato falso mío: ASSOCIATE_TO_SUPPLIER ya no está en la tabla de negocio desde T-288 (commit a9ccc2fec, migración 20261018171544_remove-associate-to-supplier-from-invoice-business-rules). Diseño elegido: tabla de negocio al final + regla final APPROVE sin condiciones + dos guardas en código. Descartadas: aplazar las acciones de estado (cambia la semántica del motor de automation) y solo añadir un paso final a READY_TO_SEND (no corrige HOLD ni APPROVE).
---

created: 2026-10-23 07:11
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): se retira la excepción del guardado de una factura bloqueada con proveedor asignado. Norma única: guardar nunca cambia el estado; reprocesar es siempre una acción explícita (transición manual con rol). Revierte la decisión anterior que se saltaba la comprobación de rol (comentario de edition.service.ts:225-227). Consecuencia para T-170 #9: la transición BLOCKED_WITHOUT_SUPPLIER -> EXTRACTED necesita un rol asignado.
---

created: 2026-10-23 08:05
---
2026-10-23, alcance ampliado por decisión del propietario (tarea editada pasando por To Do): estado PROCESSING, job de proceso al entrar en EXTRACTED, cron horario de time-out a PROCESSING_TIMEOUT (clave key-value, 60 min por defecto, leída en cada pasada) y reprocesado manual. Decisiones: PROCESSING en categoría entrada y PROCESSING_TIMEOUT en categoría error, ambos mínimos, sin avisos por correo; disparo por evento (como el paso 2) y no por sondeo; cron con advisory lock y no job diferido, porque el time-out no debe depender de Redis, que es una causa probable del atasco; la base de desarrollo se ajusta a mano tras el merge (sin migración: producción no tiene datos e IAG7 es instalación nueva). Los casos 1-3 (configuración del motor o de la máquina) no llevan red de seguridad: el time-out los hace visibles y reprocesables.
---

created: 2026-10-23 09:33
---
2026-10-23, criterios reescritos con las decisiones (a)-(f) del propietario (tarea editada pasando por To Do). Decisión (f): guardar solo guarda los datos y no evalúa ninguna tabla de reglas; el flujo solo se ejecuta al reprocesar. Corrección mía: al acordar «guardar nunca cambia el estado» mantuve por error la evaluación de reglas en el guardado, que podía mover, borrar o reenviar la factura. Con (f), la regla final APPROVE no necesita condición. Ya no quedan decisiones abiertas.
---

created: 2026-10-23 10:41
---
2026-10-23: criterios #1 y #2 ajustados a la decisión (g), una sola identificación por recorrido con el resultado anotado de la extracción (tarea editada pasando por To Do).
---

created: 2026-10-23 11:05
---
Revisión del diseño (2026-10-23), pendiente antes de `/opsx:apply`.

**Error detectado por el dueño:** D1b, D1c (E3) y la reanudación del paso 2 deciden el flujo leyendo la traza (`IDENTIFICATION_OUTCOME_RECORDED` / `…_USED`, comparación de `rowId`). La traza solo registra; nunca tiene valor transaccional ni se lee para decidir. El código actual ya tiene este defecto en `resume`: `readRecordedRequest` (`backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:197`) lee `EXTRACTION_STEP_TWO_REQUESTED` para recuperar la identificación. El diseño lo copió y lo amplió.

**Se mantiene (no usa la traza):** orden de PROCESSING, toma atómica con `FOR UPDATE`, estados PROCESSING y PROCESSING_TIMEOUT, cron con advisory lock y clave `businessPartnerPortal.processing.timeoutMinutes`, «guardar solo guarda», categorías no editables, APPROVE solo desde PROCESSING, HOLD con «para aquí».

**Se rehace:** D1b, D1c y la reanudación del paso 2, sin leer la traza. Retirar también `readRecordedRequest`.

**Primera medida:** qué necesita la decisión del paso 2 (en RECEIVED) del resultado de la identificación, y qué discrepancias (`SUPPLIER_TIN_MISMATCH`, CIF de cliente sin sociedad) solo existen en la primera lectura. Si no necesita nada, PROCESSING identifica siempre con los datos actuales. Si necesita algo, ese dato va en la factura como columna, nunca en la traza.

**Pendiente también:** botones «Guardar y reprocesar» en la ficha (confirmar con el dueño: un botón además de «Guardar» en cada estado con salida manual; buscar el estado EXTRACTED por código, no con `extractedStateIdOf` del historial, `purchase-invoice-review.derive.ts:528`). Actualizar la página https://claude.ai/artifact/HUyXzsQPGiyWFxGtetXi4R al final.

Change sin commit en el worktree `.claude/worktrees/T-314`: `openspec/changes/run-invoice-business-rules-after-checks/`.
---
<!-- COMMENTS:END -->
