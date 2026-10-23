---
id: T-314
title: >-
  Pasar a listo para envío la factura que supera todos los controles de la
  identificación
status: In Progress
assignee: []
created_date: '2026-10-22 22:42'
updated_date: '2026-10-23 09:24'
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
Problema: ninguna factura llega a SAP de forma segura y una factura atascada no tiene salida. La tabla de negocio del motor (APPROVE, HOLD, MOVE_TO_STATE) se evalúa antes del veredicto, del control de duplicados y de la validación de impuestos, así que una regla APPROVE o HOLD se los salta. Además EXTRACTED mezcla tres situaciones (en espera, procesándose, atascada) y no hay forma segura de reprocesar una factura atascada sin riesgo de pisar un proceso en curso.
Evidencia: orden de runSecondHalf en backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:165-184; APPROVE mueve desde cualquier estado con transición automática (...header-rules-engine.registration.ts:146-173); la liberación de una retención va directa a READY_TO_SEND (...hold-releaser.service.ts:82-97); desde EXTRACTED no sale ninguna transición manual; entrar en EXTRACTED no dispara nada (...state-entered.service.ts), cada punto de entrada llama a la identificación por su cuenta.
Diseño decidido con el propietario (2026-10-23): EXTRACTED pasa a ser «en espera» y PROCESSING «en curso». Al entrar en EXTRACTED se encola un job que mueve la factura a PROCESSING y ejecuta el proceso; el orden de la segunda mitad pasa a ser campos obligatorios -> veredicto -> duplicados -> impuestos -> tabla de negocio, que solo se evalúa si la factura sigue en PROCESSING; APPROVE solo aprueba desde PROCESSING; la aprobación es una regla final configurada como dato. Un cron horario pasa a PROCESSING_TIMEOUT las facturas que llevan más de N minutos en PROCESSING (clave de tools key-value, 60 por defecto) y desde ahí se reprocesan con una transición manual. Guardar nunca cambia el estado.
Hecho cuando: una factura correcta llega a READY_TO_SEND con la regla final, ninguna llega a READY_TO_SEND ni a HELD sin los tres controles, y toda factura atascada acaba en PROCESSING_TIMEOUT y se puede reprocesar.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- cliter/business-partner-portal/
- cliter/iag7/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La segunda mitad ejecuta campos obligatorios -> veredicto -> duplicados -> impuestos -> tabla de negocio; cada control y la tabla de negocio solo actúan si la factura sigue en PROCESSING; la tabla de identificación mantiene su sitio
- [ ] #2 APPROVE solo mueve a READY_TO_SEND una factura en PROCESSING; desde cualquier otro estado falla, y el fallo queda en la traza de la factura
- [ ] #3 Hay tests que demuestran que una factura con un duplicado, con un error de impuestos o sin proveedor no llega a READY_TO_SEND ni a HELD aunque una regla la apruebe o la retenga, y que APPROVE no deshace una retención de la misma evaluación
- [ ] #4 PROCESSING (categoría entrada) y PROCESSING_TIMEOUT (categoría error) son estados mínimos de la máquina de la factura, y la configuración inicial declara sus transiciones; las salidas automáticas que partían de EXTRACTED parten de PROCESSING
- [ ] #5 Entrar en EXTRACTED encola el job de proceso; el job mueve la factura de EXTRACTED a PROCESSING y ejecuta la identificación; si la factura ya no está en EXTRACTED, el job no hace nada, de modo que dos procesos nunca trabajan a la vez sobre la misma factura
- [ ] #6 Ningún punto de entrada (fin del OCR, fin del paso 2, transiciones manuales, forzar duplicado, liberación por SAP) llama a la identificación por su cuenta salvo lo que el diseño justifique; una factura dudosa o con un manejador fallido no llega a PROCESSING
- [ ] #7 Un cron horario, coordinado con advisory lock de PostgreSQL, pasa a PROCESSING_TIMEOUT toda factura cuya última entrada en PROCESSING es más antigua que la clave businessPartnerPortal.processing.timeoutMinutes (60 por defecto, leída en cada pasada) y vuelve a encolar las facturas que esperan en EXTRACTED más de ese tiempo
- [ ] #8 La transición manual PROCESSING_TIMEOUT -> EXTRACTED reprocesa la factura entera y exige un rol autorizado
- [ ] #9 Guardar una factura nunca cambia su estado ni la reprocesa: se retira la excepción de la factura BLOCKED_WITHOUT_SUPPLIER con proveedor asignado (edition.service.ts:245-254); la liberación por sincronización de SAP no cambia
- [ ] #10 cliter/iag7/CONTEXT.md añade la regla final APPROVE, la última de la tabla de negocio, la retención con parar la evaluación, y cómo reprocesar una factura en PROCESSING_TIMEOUT
- [ ] #11 El PRD de IAG7 (doc-8) y las reglas de negocio afectadas de purchase-invoice-header describen los estados y el orden nuevos
- [ ] #12 Las transiciones nuevas se añaden a la máquina de la base de desarrollo con un ajuste puntual tras el merge, sin migración de datos en el código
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
<!-- COMMENTS:END -->
