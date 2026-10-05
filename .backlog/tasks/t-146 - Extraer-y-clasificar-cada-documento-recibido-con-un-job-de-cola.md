---
id: T-146
title: Extraer y clasificar cada documento recibido con un job de cola
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-05 08:27'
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
- [ ] #1 Crear un documento recibido encola su job de extracción, y un fallo del OCR reintenta con backoff y deja errorCode y retryCount
- [ ] #2 La respuesta original del OCR se guarda en ocrData una sola vez, junto con ocrConfidenceScore
- [ ] #3 Los umbrales de descarte y de duda son configuración key-value, no constantes
- [ ] #4 Un documento con isInvoice false o bajo el umbral de descarte queda DISCARDED y no sigue; uno bajo el umbral de duda queda clasificado DOUBTFUL; T-146 no crea facturas (T-147 las crea)
- [ ] #5 Los campos adicionales a capturar se leen de configuración y se pasan al puerto
- [ ] #6 Todo canal de creación (handler de creación, subida admin, subida proveedor) usa un único servicio de recepción en shared/ que crea el documento y encola la extracción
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
Diseño aprobado por el propietario el 2026-10-05:
1. Servicio de recepción único en shared/: crea el documento y encola el job (jobId = id del documento). Lo usan el handler de creación y las dos subidas; T-151 (correo) lo usará.
2. Cola nueva de BPP con el patrón de SAP en @config/bullmq (reintentos y backoff por env) y registrada en el Queue Manager.
3. Job: lee el fichero con un readFile nuevo en el puerto de storage; pide al OCR los campos adicionales leídos de key-value en cada job; guarda rawResponse en ocrData y confidence x100 en ocrConfidenceScore en una sola escritura; si ocrData ya existe, no llama al OCR (BR-005). Fallo: errorCode, errorMessage, retryCount, lastRetryAt; ERROR al agotar reintentos.
4. Clasificación: isInvoice false o confianza < umbral de descarte -> estado DISCARDED; < umbral de duda -> classification DOUBTFUL; resto -> INVOICE. Estado DISCARDED y campo classification nuevos en el YAML (regen + migración).
5. Tres claves key-value (umbral de descarte, umbral de duda, campos adicionales). Una clave sin valor hace fallar el job con errorCode visible; sin valor por defecto en código.
6. El modelo de IA para campos no estándar es T-167, no T-146.
Ficheros fuera de la lista declarada: YAML de supplier-document + migración, @config/bullmq, registro del Queue Manager, puerto de storage y adaptador, módulo del BC, reglas de negocio de supplier-document.
<!-- SECTION:PLAN:END -->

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
<!-- COMMENTS:END -->
