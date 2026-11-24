---
id: T-314
title: >-
  Pasar a listo para envío la factura que supera todos los controles de la
  identificación
status: Done
assignee: []
created_date: '2026-10-22 22:42'
updated_date: '2026-10-24 21:21'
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
Problema: ninguna factura llega a SAP de forma segura y una factura atascada no tiene salida. La tabla de negocio del motor (APPROVE, HOLD, MOVE_TO_STATE) se evalúa antes del veredicto, del control de duplicados y de la validación de impuestos, así que una regla APPROVE o HOLD se los salta. Los estados mezclan dónde está la factura con por qué está ahí: IN_REVIEW recibe al menos 8 motivos distintos y la factura no guarda ninguno; el resultado de la identificación y las discrepancias del paso 2 solo llegan al paso siguiente leyendo la traza o en memoria. La identificación da por cierto un dato que puede ser un error: asigna el proveedor del canal aunque el CIF leído no coincida y sobrescribe el CIF leído con el del maestro. Guardar una factura evalúa las reglas y puede moverla, borrarla o reenviarla.
Evidencia: orden de runSecondHalf en backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:159-187; readRecordedRequest lee la traza para decidir (misma fichero, l.197); asignación por canal y sobrescritura del CIF en ...identification-resolve.service.ts:144-163 y 253-266 (BR-BPP-PURCHASE-INVOICE-HEADER-004 casos 1 y 10); estados actuales en ...header-state-machine.registration.ts:38-50; el guardado evalúa las dos tablas (...edition.service.ts:245-259).
Diseño decidido con el propietario (2026-10-23): dos columnas en la factura. El estado (motor de estados) dice dónde está la factura; los issues (lista propia del portal) dicen qué le pasa. 10 estados: RECEIVED, EXTENDING, EXTRACTED, PROCESSING, IN_REVIEW, BLOCKED, APPROVED, SENT, ARCHIVED, ERROR. 15 issues repartidos entre IN_REVIEW, BLOCKED, SENT y ERROR (tabla en las notas). La traza solo registra; ningún paso la lee para decidir. Un dato leído que discrepa del maestro nunca se sobrescribe: va a revisión.
Hecho cuando: una factura correcta llega a APPROVED por la regla final; ninguna llega a APPROVED ni a BLOCKED por HELD sin pasar todos los controles; cada factura en IN_REVIEW, BLOCKED o ERROR tiene al menos un issue que dice por qué; toda factura atascada acaba en ERROR con TIMEOUT y se puede reprocesar; guardar nunca ejecuta el flujo.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- blueprint/business-partner-portal/
- blueprint/iag7/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La máquina de la factura tiene 10 estados: RECEIVED, EXTENDING, EXTRACTED y PROCESSING (entrada), IN_REVIEW (revisión), BLOCKED (espera), APPROVED (listo para envío), SENT (enviado), ARCHIVED (archivado) y ERROR (error); la configuración inicial declara sus transiciones y se retiran los 13 estados anteriores
- [x] #2 La factura tiene una columna issues, declarada en su YAML, con los 15 códigos de la tabla de las notas, validados en la aplicación; cada issue pertenece a uno de los estados IN_REVIEW, BLOCKED (solo HELD), SENT o ERROR
- [x] #3 La identificación no asigna el proveedor del canal si el CIF leído no coincide: busca los proveedores con el CIF leído, asigna el único que lo tiene, pone SUPPLIER_TIN_MISMATCH si no hay ninguno y SUPPLIER_TIN_MISMATCH y SEVERAL_SUPPLIERS si hay varios; nunca sobrescribe un CIF leído de proveedor o de cliente que discrepa del maestro; repetida sobre los mismos datos, da el mismo resultado y no escribe nada. Al dar de alta o modificar un proveedor, las facturas en IN_REVIEW con WITHOUT_SUPPLIER o SUPPLIER_TIN_MISMATCH y su CIF (salvo las que tienen SEVERAL_SUPPLIERS) pierden esos dos issues y vuelven al flujo por EXTENDING o EXTRACTED
- [x] #4 El final de la extracción, en RECEIVED: documento dudoso o fallo de guardado o de manejador pasa a IN_REVIEW con DOUBTFUL_DOCUMENT o EXTRACTION_FAILED; si no, identifica solo para el perfil del paso 2 y pasa a EXTENDING o a EXTRACTED; nunca mueve la factura por el resultado de la identificación
- [x] #5 El paso 2, en EXTENDING, termina en EXTRACTED y guarda en la factura la lista de campos discrepantes con el OCR, que leen los campos DISCREPANCY_* de la tabla de negocio; si falla, pasa a IN_REVIEW con EXTENDING_FAILED; ningún paso lee la traza para decidir y se retiran readRecordedRequest y resume
- [x] #6 Entrar en EXTRACTED encola el trabajo de proceso; el trabajo lee la factura con SELECT ... FOR UPDATE en una transacción y solo la pasa a PROCESSING si sigue en EXTRACTED; un test con dos tomas simultáneas demuestra que solo una la procesa
- [x] #7 PROCESSING ejecuta identificación, campos obligatorios, veredicto, duplicados e impuestos con los datos actuales, y cada control pone o quita su issue; si la factura tiene algún issue, pasa a IN_REVIEW y la tabla de negocio no se evalúa
- [x] #8 Sin issues, PROCESSING evalúa la tabla de negocio: la acción REVIEW del portal pone RULE_REVIEW y pasa a IN_REVIEW; HOLD pone HELD y pasa a BLOCKED; APPROVE solo mueve desde PROCESSING a APPROVED y desde otro estado falla y queda en la traza
- [x] #9 La tabla de negocio de la factura no ofrece MOVE_TO_STATE (el registro no declara la máquina de estados) ni el campo de condición STATE; una migración purga los dos de la tabla de negocio, como se hizo con ASSOCIATE_TO_SUPPLIER
- [x] #10 Hay tests que demuestran que una factura con un duplicado, con un error de impuestos o sin proveedor no llega a APPROVED ni a BLOCKED por HELD aunque una regla la apruebe o la retenga, y que APPROVE no deshace una retención de la misma evaluación
- [x] #11 DOUBTFUL_DOCUMENT, EXTRACTION_FAILED y EXTENDING_FAILED solo los quita una persona con Reprocesar: con EXTENDING_FAILED, la transición manual IN_REVIEW -> EXTENDING (permitida solo con ese issue) repite el paso 2 y quita solo ese issue; en otro caso, la factura vuelve al flujo por EXTENDING o EXTRACTED, pierde esos tres issues y TIMEOUT y SEND_ERP_ERROR, y se vacía la lista de campos discrepantes; los demás issues los pone y los quita su propio paso
- [x] #12 Un cron horario con advisory lock de PostgreSQL pasa a ERROR con TIMEOUT toda factura en RECEIVED, EXTENDING o PROCESSING más tiempo que businessPartnerPortal.processing.timeoutMinutes (tools key-value, 60 por defecto, leída en cada pasada) y vuelve a encolar las que esperan en EXTRACTED; no vigila SENT
- [x] #13 APPROVED encola el envío al ERP; si falla, ERROR con SEND_ERP_ERROR. ERROR tiene dos salidas manuales, a EXTRACTED y a EXTENDING, que quitan TIMEOUT y SEND_ERP_ERROR; Reprocesar elige una según el paso 2 y la factura se procesa entera. SENT encola la subida al FTP; si falla, la factura sigue en SENT con ARCHIVE_FAILED, que se quita cuando un reintento termina bien
- [x] #14 Guardar una factura solo guarda sus datos: no cambia el estado, no evalúa ninguna tabla de reglas y no reprocesa; en RECEIVED, EXTENDING, EXTRACTED, PROCESSING, BLOCKED, APPROVED, SENT y ARCHIVED el backend responde 409 y la pantalla muestra los campos en solo lectura
- [x] #15 La ficha muestra los issues y ofrece, además de Guardar: Reprocesar (IN_REVIEW o ERROR; una operación del backend que, con EXTENDING_FAILED, repite el paso 2 y, en otro caso, identifica, decide el paso 2 y pasa a EXTENDING o a EXTRACTED), Aceptar duplicada (IN_REVIEW con DUPLICATED) y Liberar retención (BLOCKED); el backend protege cada acción con su rol y la transición genérica ya no rechaza DUPLICATED
- [x] #16 blueprint/iag7/CONTEXT.md, el PRD de IAG7 (doc-8) y las reglas de negocio afectadas de purchase-invoice-header (como mínimo BR-004, BR-005 y BR-033, y las que nombran estados) describen los estados, los issues, el orden y la norma de guardado nuevos
- [x] #17 Las transiciones nuevas se aplican a la máquina de la base de desarrollo con un ajuste puntual tras el merge, sin migración de datos en el código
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
Tabla de estados e issues acordada con el propietario (2026-10-23). Hoja de trabajo: https://claude.ai/artifact/Waevbr7LYfgUP1d1bkHrvM

| Estado | Issue | Descripción |
| --- | --- | --- |
| RECEIVED | | La factura se acaba de crear con los datos del OCR y se ejecuta el final de la extracción. |
| EXTENDING | | El modelo de IA lee los campos que faltan o tienen poca confianza (paso 2). |
| EXTRACTED | | Extracción terminada de un documento verificado como factura. Espera al trabajo de proceso. |
| PROCESSING | | El sistema ejecuta los controles: identificación, campos obligatorios, veredicto, duplicados, impuestos y tabla de negocio. |
| IN_REVIEW | | Una persona debe revisar la factura. Los issues dicen por qué. |
| | SUPPLIER_TIN_MISMATCH | El CIF leído no coincide con el del proveedor del canal del portal. |
| | CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY | El CIF de cliente no coincide con ninguna sociedad. |
| | SEVERAL_SUPPLIERS | Varios proveedores tienen el CIF leído. |
| | REQUIRED_FIELDS_MISSING | Faltan campos obligatorios del perfil de extracción. |
| | TAX_ERROR | La validación de impuestos encontró un problema (sin impuesto, ambiguo, cuota o total que no cuadra). |
| | DOUBTFUL_DOCUMENT | La clasificación duda de que el documento sea una factura. |
| | EXTRACTION_FAILED | Falló el guardado de los campos personalizados o un manejador del final de la extracción. |
| | EXTENDING_FAILED | Falló el paso del modelo de IA: el modelo, la cola o los valores personalizados rechazados. |
| | RULE_REVIEW | Una regla de la tabla de negocio mandó la factura a revisión. |
| | WITHOUT_SUPPLIER | No hay ningún proveedor con el CIF leído. |
| | DUPLICATED | Ya existe una factura del mismo proveedor con el mismo número. |
| BLOCKED | | El sistema retiene la factura hasta que pase un plazo. No se puede editar. |
| | HELD | Una regla de negocio retiene la factura N días. |
| APPROVED | | La factura superó todos los controles. Espera el envío al ERP. |
| SENT | | Enviada al ERP. Espera la subida al FTP. |
| | ARCHIVE_FAILED | La subida al FTP falló. Hay que revisar la configuración del FTP. |
| ARCHIVED | | Subida al FTP. Es el estado final. |
| ERROR | | Fallo técnico del sistema. Los issues dicen cuál. |
| | TIMEOUT | La factura estuvo en un estado del sistema más tiempo del permitido. |
| | SEND_ERP_ERROR | Falló el envío al ERP. |

Reglas que acompañan a la tabla:
1. Cada control es dueño de sus issues. En cada proceso, el control pone su issue si encuentra el problema y lo quita si ya no lo encuentra. Así, un reprocesado limpia lo que una persona ya corrigió.
2. Los issues que pone un hecho puntual los quita una persona: DOUBTFUL_DOCUMENT, EXTRACTION_FAILED y EXTENDING_FAILED. El sistema no puede volver a comprobarlos.

Decisiones del propietario (2026-10-23):
- La traza de la factura es solo de lectura y nunca decide el flujo. Se retiran readRecordedRequest y la reanudación del paso 2 (resume).
- Un dato leído que discrepa del maestro va a revisión: la identificación no asigna el proveedor del canal si el CIF leído no coincide y nunca sobrescribe un CIF leído que discrepa. Cambia BR-BPP-PURCHASE-INVOICE-HEADER-004 (casos 1 y 10) y BR-BPP-PURCHASE-INVOICE-HEADER-005.
- La identificación se ejecuta en RECEIVED (solo para que el paso 2 use el perfil del proveedor) y otra vez en PROCESSING. Con la regla anterior, la segunda vez da el mismo resultado y no cambia nada. Se retira la decisión anterior de identificar una sola vez por recorrido.
- Solo PROCESSING mueve la factura por el resultado de los controles. Prevalecen la simplicidad y la consistencia del flujo sobre el coste de una llamada al modelo que después no se usa.
- WITHOUT_SUPPLIER y DUPLICATED van en IN_REVIEW: los resuelve una persona. BLOCKED solo contiene HELD, así que IN_REVIEW significa «una persona actúa, editable» y BLOCKED «el sistema espera un plazo, no editable», y el bloqueo de edición depende solo del estado. El listener de alta de proveedor en SAP reprocesa las facturas en IN_REVIEW con WITHOUT_SUPPLIER. Nunca hay issues de dos estados a la vez, porque HELD solo aparece sin issues.
- Las fases del sistema son estados, nunca issues. Un issue es siempre un motivo.
- EXTRACTION_FAILED no es un fallo del OCR: el OCR termina antes de que exista la factura, y su fallo queda en el documento del proveedor (status ERROR, OCR_FAILED).
- ARCHIVE_FAILED va en SENT y no en ERROR: desde ERROR, la salida dependería del issue, y un reprocesado podría enviar otra vez al ERP una factura que ya está en él. El cron de atascos no vigila SENT.
- Se mantienen de las decisiones anteriores: toma atómica de PROCESSING con SELECT ... FOR UPDATE; cron horario con advisory lock y clave businessPartnerPortal.processing.timeoutMinutes (60 por defecto, leída en cada pasada); guardar solo guarda; APPROVE solo desde PROCESSING; HOLD para la evaluación; la regla final APPROVE sin condiciones es configuración; sin migración de datos (producción sin datos, IAG7 instalación nueva).
- Un solo change con tres etapas: modelo (estados, columna de issues, transiciones), flujo (extracción, paso 2, PROCESSING, controles, aprobación, retención, cron) y guardado y pantalla.
- Una regla manda a revisión con la acción propia del portal REVIEW, que pone RULE_REVIEW y mueve a IN_REVIEW en la transacción de la evaluación. El registro de la tabla de negocio deja de declarar la máquina de estados, así que el motor no ofrece MOVE_TO_STATE para la factura: con MOVE_TO_STATE una regla podía llevar la factura a cualquier estado y saltarse el flujo. Se retira también el campo de condición STATE, porque la tabla de negocio solo se evalúa en PROCESSING. Una migración purga los dos (como 20261018171544_remove-associate-to-supplier-from-invoice-business-rules) y la regla de IAG7 de blueprint/iag7/CONTEXT.md pasa a usar REVIEW.
- Columna issues: array de enum con los 15 códigos, nullable: false, readOnly: true, defaultValue: [], índice GIN. Solo la escribe el código del portal con constantes tipadas; sin validación en tiempo de ejecución (no hay entrada externa). Se filtra con { issues: { contains: [...] } }.
- Los tipos de aviso (BLOCKED_WITHOUT_SUPPLIER, DUPLICATE_INVOICE…) no cambian: nombran avisos, no estados.
- La discrepancia del paso 2 es un dato de la factura, no un issue: el paso 2 guarda en una columna nueva la lista de campos discrepantes ({scope, origin, code, positionId}; los valores quedan en la traza EXTRACTION_STEP_TWO_FIELDS_READ). Los campos DISCREPANCY_* de la tabla de negocio leen esa columna y el cliente decide con sus reglas (REVIEW, HOLD o nada); sin regla, la discrepancia se ignora. La transición manual de vuelta al flujo vacía la columna (la persona revisó) y un paso 2 nuevo escribe la suya. Motivo del propietario: si el OCR falla mucho y el modelo acierta, las discrepancias se disparan; con reglas campo a campo se pueden ignorar (el paso 2 ya escribe el valor del modelo, BR-027), con un issue no habría plan B. Para IAG7, las reglas de discrepancia de los campos críticos se documentan en blueprint/iag7/CONTEXT.md.
- ERROR tiene una sola salida manual, a EXTRACTED; esa transición quita TIMEOUT y SEND_ERP_ERROR, porque la persona que la ejecuta los atiende. Un reintento del envío repite los controles (no llaman al OCR ni al modelo) y vuelve a APPROVED. Se descarta una segunda salida ERROR -> APPROVED condicionada al issue: los issues sí pueden decidir el flujo (son datos de la factura, a diferencia de la traza; precedente en el manejador de transiciones), pero esa salida no aporta nada medible y repetir los controles es más seguro. Si un caso real lo pide, se añade usando el issue.
- Una factura con EXTENDING_FAILED (en IN_REVIEW) se puede reintentar con la transición manual IN_REVIEW -> EXTENDING, permitida solo si tiene ese issue: repite el paso 2 y quita el issue. Motivo: un fallo pasajero del modelo no debe obligar a rellenar a mano los campos que iba a leer. El issue decide aquí la transición porque sí aporta: sin la condición, se podría relanzar el modelo sobre cualquier factura en revisión.
- Botones de la ficha (decisión del propietario): Guardar; Reprocesar en IN_REVIEW y ERROR, una sola operación del backend que mira los issues (EXTENDING_FAILED -> EXTENDING; en otro caso -> EXTRACTED), así el usuario no necesita conocer el flujo; Aceptar duplicada en IN_REVIEW con DUPLICATED (la operación forzar duplicada de hoy: isDuplicateForced = true); Liberar retención en BLOCKED. Con DUPLICATED la persona elige: Reprocesar si corrigió el número o el proveedor (el control se repite con los datos actuales) o Aceptar duplicada si es correcta así. La transición genérica deja de rechazar DUPLICATED con 409. Motivo: SAP actualiza una factura duplicada en lugar de rechazarla, así que forzar sin querer es grave; dos botones muestran el error y las opciones de forma honesta, sin columnas nuevas. Se descartó guardar la clave detectada (duplicateKey): demasiado mecanismo. Cada botón llama a una operación que el backend protege con su rol.

Decisiones del propietario (2026-10-24), que sustituyen a las de las notas anteriores donde chocan:
- Con un CIF de proveedor que no coincide con el del canal, la identificación busca los proveedores con el CIF leído: si hay uno, lo asigna; si no hay ninguno, SUPPLIER_TIN_MISMATCH; si hay varios, SUPPLIER_TIN_MISMATCH y SEVERAL_SUPPLIERS. Motivo: al dar de alta el proveedor que falta, la factura debe procesarse sola.
- El listener de alta o modificación de proveedor toma las facturas en IN_REVIEW con WITHOUT_SUPPLIER o SUPPLIER_TIN_MISMATCH y el CIF del proveedor, salta las que tienen SEVERAL_SUPPLIERS (una persona elige), quita esos dos issues y las devuelve al flujo con la misma rutina del final de la extracción (identificar, decidir el paso 2, pasar a EXTENDING o EXTRACTED). Para eso existe la transición automática IN_REVIEW -> EXTENDING.
- ERROR tiene dos salidas manuales, a EXTRACTED y a EXTENDING. Sustituye a «ERROR tiene una sola salida manual»: tras un TIMEOUT el proveedor puede haber cambiado y el paso 2 se decide otra vez. La transición genérica no puede ir de ERROR a EXTENDING (solo permite EXTENDING con EXTENDING_FAILED); solo llega Reprocesar.
- Si Reprocesar se rechaza (sin rol o 409), la factura conserva su estado y sus issues, pero la identificación que se ejecutó antes puede haber actualizado el proveedor y la sociedad. Aceptado: la identificación es idempotente y el siguiente PROCESSING la repite.

Evidencia de los criterios (2026-10-24). Rutas de backend relativas a backend/src/@app/business-partner-portal/ y prefijo business-partner-portal- omitido. Tests: pnpm --filter aurora-back test src/@app/business-partner-portal/ src/@api/business-partner-portal/ (154 ficheros, 2135 tests en verde); frontend del módulo 14 ficheros, 258 tests en verde; e2e de la factura y app.e2e contra una copia _e2e de la base con la máquina nueva: 50/50.
- #1: purchase-invoice-header/shared/services/…-state-machine.registration.ts y su spec; e2e purchase-invoice-header-state-machine (siete categorías, diez estados, transiciones exactas, ERROR con dos salidas manuales).
- #2: blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml (issues), …-issue.types.ts y su spec; migración 20261023202952_add-issues-and-step-two-discrepancies-to-purchase-invoice-header.
- #3: shared/purchase-invoice-identification/…-identification-resolve.service.spec.ts (búsqueda por CIF: uno, ninguno, varios; sin sobrescritura), …-identification.service.spec.ts, …-business-partner-released.listener.spec.ts.
- #4: shared/purchase-invoice-extraction/…-extraction-completion.service.spec.ts y …-extraction-routing.service.spec.ts.
- #5: shared/extraction-step-two/…-step-two.worker.spec.ts; …-discrepancy-fact.function.spec.ts y …-discrepancy-rule.spec.ts; readRecordedRequest y resume ya no existen (0 apariciones).
- #6: shared/purchase-invoice-processing/…-processing.service.spec.ts («the claim») y …-processing.worker.spec.ts; e2e purchase-invoice-processing-claim (dos tomas simultáneas, una sola procesa).
- #7: …-processing.service.spec.ts («the checks», «an invoice with an issue»).
- #8: …-rules-engine.registration.spec.ts (APPROVE solo desde PROCESSING, HOLD, REVIEW) y …-rules-evaluation.service.spec.ts.
- #9: …-rules-engine.registration.spec.ts («declares no STATE field», «no stateMachine binding, so the engine offers no MOVE_TO_STATE»); migración 20261023203110_remove-move-to-state-and-state-field-from-invoice-business-rules.
- #10: …-processing.service.spec.ts («a duplicate / a tax error / a missing supplier never reaches the business table»); …-rules-engine.registration.spec.ts («HOLD then APPROVE: the invoice ends BLOCKED holding HELD and the APPROVE fails»).
- #11: purchase-invoice-header/application/reprocess/…handler.spec.ts, …-reprocess-changes.function.spec.ts, application/transition/…handler.spec.ts (IN_REVIEW -> EXTENDING solo con EXTENDING_FAILED).
- #12: shared/purchase-invoice-processing/…-timeout.scheduler.spec.ts (advisory lock, TIMEOUT como único issue, reencola EXTRACTED, no vigila SENT).
- #13: shared/purchase-invoice-sending/…-send.worker.spec.ts, shared/purchase-invoice-archiving/…-archive.worker.spec.ts; e2e de la máquina (ERROR -> EXTRACTED y ERROR -> EXTENDING manuales).
- #14: …-edition.service.spec.ts, application/save/…handler.spec.ts, …-assert-purchase-invoice-header-is-editable.function.spec.ts; e2e purchase-invoice-review (guarda en IN_REVIEW sin evaluar reglas, 409 en SENT); frontend purchase-invoice-review.derive.spec.ts.
- #15: frontend purchase-invoice-header-detail.component.spec.ts y purchase-invoice-review.fetcher.spec.ts; @api reprocess controller y resolver spec; application/force-duplicate y transition spec; business-partner-portal.seed.spec.ts (permiso reprocess).
- #16: blueprint/iag7/CONTEXT.md, .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md, blueprint/business-partner-portal/CONTEXT.md y business-rules/purchase-invoice-header.md (18 reglas derogadas con sucesora, nuevas -038 a -058; pnpm br:validate exit 0).
- #17 queda abierto: se hace tras el merge. Método medido en la copia _e2e: borrar la máquina de la factura para que el arranque la cree desde la configuración inicial; después, roles de las cuatro transiciones manuales de Reprocesar y permiso purchaseInvoiceHeader.reprocess.

DoD (2026-10-24): Prettier sin avisos en los ficheros escritos a mano (los snapshot.json de drizzle y src/@api/graphql.ts son generados y tampoco pasan en main); hr:lint-barrels sin violaciones bloqueantes, los 5 avisos nuevos son HR-BARRELS-005 informativos en el módulo generado. PR: https://github.com/avvale/aurora-catalyst/pull/527

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #527

#17 hecho (2026-10-24, tras el merge de la PR #527) en la base de desarrollo, con scripts puntuales y sin migración en el código: se borró la máquina antigua (13 estados, 22 transiciones), el arranque creó la nueva (10 estados, 23 transiciones) y aplicó las dos migraciones; la única factura pasó a IN_REVIEW; Administrator tiene las transiciones manuales IN_REVIEW -> EXTRACTED, IN_REVIEW -> EXTENDING, ERROR -> EXTRACTED, ERROR -> EXTENDING y BLOCKED -> APPROVED (Liberar retención) y el permiso purchaseInvoiceHeader.reprocess. Ninguna transición automática tiene roles.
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

created: 2026-10-23 15:26
---
2026-10-23, rediseño por decisión del propietario (tarea editada pasando por To Do): la factura separa estado e issues. Descripción, criterios y notas reescritos con la tabla acordada de 10 estados y 17 issues y sus tres reglas. Motivo: el diseño anterior usaba la traza para decidir el flujo y daba por cierto un CIF que podía ser un error. El change openspec/changes/run-invoice-business-rules-after-checks/ (sin commit) se reescribe desde cero sobre la máquina nueva. Pendiente de decidir en el diseño: si una factura en BLOCKED con HELD se puede guardar (hoy la liberación va directa al envío sin repetir los controles).
---

created: 2026-10-23 15:32
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): WITHOUT_SUPPLIER y DUPLICATED pasan a IN_REVIEW, porque los resuelve una persona. BLOCKED solo contiene HELD: el sistema espera un plazo y la factura no se edita. Se retira la regla «gana BLOCKED» y se resuelve la duda de guardar en BLOCKED: el bloqueo de edición depende solo del estado. Criterios #2, #7 y #13 ajustados.
---

created: 2026-10-23 15:35
---
2026-10-23: corregido el número de issues de la tabla, 16 y no 17 (descripción y criterio #2; tarea editada pasando por To Do). Hoja de trabajo actualizada con la tabla acordada: https://claude.ai/artifact/Waevbr7LYfgUP1d1bkHrvM
---

created: 2026-10-23 16:34
---
2026-10-23, decisiones del propietario tras medir el diseño (tarea editada pasando por To Do): acción propia REVIEW y retirada de MOVE_TO_STATE y del campo STATE de la tabla de negocio de la factura (criterios #8 y #9 nuevo); tipo de la columna issues; los tipos de aviso no cambian. Detalle en las notas.
---

created: 2026-10-23 17:41
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): la discrepancia del paso 2 deja de ser issue y pasa a ser un dato de la factura que leen los campos DISCREPANCY_* de la tabla de negocio. Motivo: un plan B si el OCR falla mucho y las discrepancias se disparan; con reglas campo a campo se pueden ignorar. Quedan 15 issues; criterios #5 y #11 ajustados.
---

created: 2026-10-23 18:07
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): ERROR tiene una sola salida manual, a EXTRACTED, que quita TIMEOUT y SEND_ERP_ERROR. Corrección mía: había presentado «un issue nunca decide una transición» como regla; no lo es, los issues son datos de la factura y pueden decidir el flujo. Se elige una sola salida porque la segunda no aporta nada medible. Criterio #13 ajustado.
---

created: 2026-10-23 18:21
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): se recupera el reintento del paso 2 con la transición manual IN_REVIEW -> EXTENDING, permitida solo con el issue EXTENDING_FAILED. Criterio #11 ajustado.
---

created: 2026-10-23 18:59
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): la ficha ofrece los botones Reprocesar, Guardar y reprocesar, Repetir paso 2, Forzar duplicada y Liberar retención. Resuelve el pendiente de los botones del comentario de las 11:05. Criterio #15 ajustado.
---

created: 2026-10-23 19:00
---
2026-10-23, corrección del propietario (tarea editada pasando por To Do): no hay botón «Guardar y reprocesar»; Reprocesar y Guardar son dos botones separados. Criterio #15 ajustado.
---

created: 2026-10-23 20:20
---
2026-10-23, decisión del propietario (tarea editada pasando por To Do): botones de la ficha Guardar, Reprocesar (una operación del backend que elige EXTENDING o EXTRACTED según los issues), Aceptar duplicada y Liberar retención. Con DUPLICATED la persona elige entre Reprocesar (corrigió los datos) y Aceptar duplicada. Motivo: SAP actualiza una factura duplicada, forzar sin querer es grave. Criterio #15 ajustado.
---

created: 2026-10-24 10:27
---
2026-10-24, criterios #3, #11, #13 y #15 reescritos con las decisiones del propietario de hoy (tarea editada pasando por To Do): búsqueda del proveedor por el CIF leído y liberación automática al dar de alta el proveedor; ERROR con dos salidas manuales, a EXTRACTED y a EXTENDING; Reprocesar decide el paso 2 y lo que limpia. Detalle en las notas.
---

created: 2026-10-24 20:37
---
2026-10-24, criterios #1 a #16 marcados con su evidencia en las notas (tarea editada pasando por To Do). El #17 se hace tras el merge.
---

created: 2026-10-24 20:42
---
2026-10-24: PR #527 abierta a main (tarea editada pasando por To Do). Pendiente tras el merge: criterio #17.
---

created: 2026-10-24 21:08
---
PR mergeado: tarea completada.
---

created: 2026-10-24 21:21
---
2026-10-24: criterio #17 hecho en la base de desarrollo; todos los criterios marcados.
---
<!-- COMMENTS:END -->
