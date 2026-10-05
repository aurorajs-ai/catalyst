---
id: T-151
title: Ingerir las facturas del buzón de cada sociedad con un proceso programado
status: To Do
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
  - T-150
  - T-128
  - T-129
  - T-132
  - T-146
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 29001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F1) revisa de forma programada el buzón de cada sociedad, convierte cada adjunto en un documento recibido y salta la sociedad cuya configuración falla, avisando.
Evidencia: PRD IAG7 F1 y F13; LacremStockScheduler es el patrón de cron existente.
Hecho cuando: un correo nuevo con un PDF en el buzón de una sociedad produce un documento recibido con canal correo y el correo queda procesado.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- cliter/business-partner-portal/legal-entity.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El intervalo del proceso es configurable y cada sociedad se procesa en su propio job de cola
- [ ] #2 Solo los adjuntos PDF, JPG y PNG crean documento; el mismo fichero dos veces se detecta por fileHash
- [ ] #3 El correo se marca como procesado solo después de guardar todos sus adjuntos
- [ ] #4 Una sociedad con credenciales ausentes o inválidas se salta, queda con configuración incompleta y emite ese aviso, sin parar a las demás
- [ ] #5 La ficha de la sociedad prueba la conexión al buzón con una additionalApi declarada en el YAML
- [ ] #6 Cada adjunto crea su documento con el servicio de recepción de T-146, que encola la extracción
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
