---
id: T-314
title: >-
  Pasar a listo para envío la factura que supera todos los controles de la
  identificación
status: In Progress
assignee: []
created_date: '2026-10-22 22:42'
updated_date: '2026-10-23 07:11'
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
Problema: ninguna factura llega a SAP de forma segura. La tabla de negocio del motor (APPROVE, HOLD, MOVE_TO_STATE) se evalúa antes del veredicto, del control de duplicados y de la validación de impuestos, que solo actúan sobre una factura que sigue en EXTRACTED. Una regla APPROVE envía la factura sin esos controles; una regla HOLD la retiene antes de ellos y, al liberarse, pasa directa a READY_TO_SEND sin haberlos pasado nunca. Sin regla APPROVE, una factura correcta se queda en EXTRACTED.
Evidencia: orden de runSecondHalf en backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:165-184; guarda EXTRACTED en ...duplicate.service.ts:82; APPROVE mueve desde cualquier estado con transición automática (...header-rules-engine.registration.ts:146-173), y HELD -> READY_TO_SEND lo es; la liberación va directa a READY_TO_SEND (...hold-releaser.service.ts:82-97). ASSOCIATE_TO_SUPPLIER solo está en la tabla de identificación desde T-288, que se evalúa antes de la segunda mitad: los duplicados ya se buscan después de cualquier cambio de proveedor.
Diseño decidido con el propietario (2026-10-23): la tabla de negocio pasa al final de la segunda mitad (campos obligatorios -> veredicto -> duplicados -> impuestos -> tabla de negocio), y solo se evalúa si la factura sigue en EXTRACTED (guarda 1); APPROVE solo aprueba desde EXTRACTED y falla de forma visible desde otro estado (guarda 2); la aprobación de una factura correcta es una regla final APPROVE sin condiciones, configurada como dato, y la fila de retención lleva parar la evaluación.
Hecho cuando: una factura correcta llega a READY_TO_SEND con la regla final, y ninguna factura llega a READY_TO_SEND ni a HELD sin haber pasado el veredicto, los duplicados y los impuestos.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/iag7/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La tabla de negocio se evalúa después del veredicto, del control de duplicados y de la validación de impuestos, y solo si la factura sigue en EXTRACTED; la tabla de identificación mantiene su sitio, antes de la segunda mitad
- [ ] #2 APPROVE solo mueve a READY_TO_SEND una factura en EXTRACTED; desde cualquier otro estado falla, y el fallo queda en la traza de la factura
- [ ] #3 Hay tests que demuestran que una factura con un duplicado, con un error de impuestos o sin proveedor no llega a READY_TO_SEND ni a HELD aunque una regla la apruebe o la retenga
- [ ] #4 Hay un test que demuestra que APPROVE no deshace una retención de la misma evaluación
- [ ] #5 cliter/iag7/CONTEXT.md añade la regla final APPROVE sin condiciones, la última de la tabla de negocio, y la retención con parar la evaluación
- [ ] #6 El PRD de IAG7 (doc-8) y las reglas de negocio de purchase-invoice-header (BR-034, BR-014) describen el orden nuevo y cómo llega una factura correcta a lista para envío
- [ ] #7 Guardar una factura nunca cambia su estado ni la reprocesa: se retira la excepción que pasaba a EXTRACTED y reprocesaba una factura BLOCKED_WITHOUT_SUPPLIER al asignarle proveedor (edition.service.ts:245-254). Para reprocesarla, la persona usa la transición manual BLOCKED_WITHOUT_SUPPLIER -> EXTRACTED, que exige un rol autorizado; BR-007 se actualiza. La liberación automática por sincronización de SAP no cambia
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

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
<!-- COMMENTS:END -->
