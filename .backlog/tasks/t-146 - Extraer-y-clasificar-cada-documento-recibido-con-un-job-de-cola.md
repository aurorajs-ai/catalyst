---
id: T-146
title: Extraer y clasificar cada documento recibido con un job de cola
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-05 09:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-145
  - T-128
  - T-141
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 24001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada documento recibido debe pasar por el OCR sin bloquear la ingesta y con reintentos. Lo que no es factura se descarta y lo dudoso va a revisión (PRD IAG7 F4).
Evidencia: PRD IAG7 F4, clasificación previa con umbral de confianza; el Queue Manager ya ofrece el patrón Processor de BullMQ.
Hecho cuando: un documento nuevo encola un job que llama al puerto de OCR, guarda la extracción original y clasifica el documento.

Test command: pnpm --filter aurora-back test business-partner-portal/supplier-document

Files to touch:
- backend/src/@app/business-partner-portal/supplier-document/
- backend/src/@app/business-partner-portal/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Crear un documento recibido encola su job de extracción, y un fallo del OCR reintenta con backoff y deja errorCode y retryCount
- [x] #2 La respuesta original del OCR se guarda en ocrData una sola vez, junto con ocrConfidenceScore
- [x] #3 Los umbrales de descarte y de duda son configuración key-value, no constantes
- [x] #4 Un documento con isInvoice false o bajo el umbral de descarte queda DISCARDED y no sigue; uno bajo el umbral de duda queda clasificado DOUBTFUL; T-146 no crea facturas (T-147 las crea)
- [x] #5 Los campos adicionales a capturar se leen de configuración y se pasan al puerto
- [x] #6 Todo canal de creación (handler de creación, subida admin, subida proveedor) usa un único servicio de recepción en shared/ que crea el documento y encola la extracción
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
Diseño aprobado por el propietario el 2026-10-05:
1. Servicio de recepción único en shared/: crea el documento y encola el job (jobId = id del documento). Lo usan el handler de creación y las dos subidas; T-151 (correo) lo usará.
2. Cola nueva de BPP con el patrón de SAP en @config/bullmq (reintentos y backoff por env) y registrada en el Queue Manager.
3. Job: lee el fichero con un readFile nuevo en el puerto de storage; pide al OCR los campos adicionales leídos de key-value en cada job; guarda rawResponse en ocrData y confidence x100 en ocrConfidenceScore en una sola escritura; si ocrData ya existe, no llama al OCR (BR-005). Fallo: errorCode, errorMessage, retryCount, lastRetryAt; ERROR al agotar reintentos.
4. Clasificación: isInvoice false o confianza < umbral de descarte -> estado DISCARDED; < umbral de duda -> classification DOUBTFUL; resto -> INVOICE. Estado DISCARDED y campo classification nuevos en el YAML (regen + migración).
5. Tres claves key-value (umbral de descarte, umbral de duda, campos adicionales). Una clave sin valor hace fallar el job con errorCode visible; sin valor por defecto en código.
6. El modelo de IA para campos no estándar es T-167, no T-146.
Ficheros fuera de la lista declarada: YAML de supplier-document + migración, @config/bullmq, registro del Queue Manager, puerto de storage y adaptador, módulo del BC, reglas de negocio de supplier-document.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-146):
#1 reception.service.ts encola con jobId = id del documento; cola con reintentos y backoff exponencial en @config/bullmq/business-partner-portal-queue.module.ts; onWorkerFailed deja errorCode, errorMessage, retryCount y lastRetryAt (tests del worker spec, describe onWorkerFailed).
#2 Una sola escritura con ocrData = rawResponse y ocrConfidenceScore = confidence x100; si ocrData ya existe, no llama al OCR (BR-005; tests 'stores ocrData...' y 'does not call the OCR...').
#3 Umbrales leídos de key-value en cada job, sin valores por defecto; CONFIG_MISSING / CONFIG_INVALID irrecuperables (BR-008).
#4 isInvoice false o bajo el umbral de descarte -> DISCARDED; bajo el de duda -> DOUBTFUL; ninguna factura (BR-006; tabla de límites en el spec).
#5 extraFieldNames leído de key-value y pasado al puerto; el límite del proveedor llega como CONFIG_INVALID por un error agnóstico del puerto.
#6 Los tres canales usan el servicio de recepción, que solo encola desde UPLOADED (BR-009).
Verificación: 419 tests de business-partner-portal en verde; tsc backend y frontend exit 0; br:validate 0 errores 0 avisos; test:packager 289/289; /security-review sin hallazgos; judgment-day con dos jueces APROBADO tras una ronda de correcciones (estado del worker, encolado solo desde UPLOADED, errores de configuración).

PR: https://github.com/avvale/aurora-catalyst/pull/396

Compensación del encolado (2026-10-05, aprobada por el propietario): si el encolado falla, la recepción borra el documento y relanza el error (b5ed06a98, f92ee3242). El job atascado ya lo cubre BullMQ 5.79 con su fallo diferido.

## Registro de ejecución

- **Modo:** supervisada — In Progress huérfana desbloqueada y trabajada en sesión interactiva con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #396
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-03 12:01
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-146/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-05 07:48
---
Bloqueo resuelto 2026-10-05: la sesión anterior reservó la tarea sin producir trabajo (worktree limpio, sin commits ni PR). Se trabaja en una sesión interactiva sobre el worktree existente.
---

created: 2026-10-05 09:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
