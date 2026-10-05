---
id: T-146
title: Extraer y clasificar cada documento recibido con un job de cola
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-05 07:48'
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
- [ ] #4 Un documento bajo el umbral de descarte queda como descartado y no crea factura; uno dudoso crea factura en revisión
- [ ] #5 Los campos adicionales a capturar se leen de configuración y se pasan al puerto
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
created: 2026-10-03 12:01
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-146/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-05 07:48
---
Bloqueo resuelto 2026-10-05: la sesión anterior reservó la tarea sin producir trabajo (worktree limpio, sin commits ni PR). Se trabaja en una sesión interactiva sobre el worktree existente.
---
<!-- COMMENTS:END -->
