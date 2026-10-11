---
id: T-152
title: Configurar campos personalizados de extracción desde el portal
status: To Do
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-11 16:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-146
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 30001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la Fase 2 del PRD IAG7 (F4+) pide configurar desde el portal qué campos personalizados se intentan capturar en la extracción. En la Fase 1 esa lista es configuración key-value.
Evidencia: PRD IAG7 sección 4 y 5.3, pieza de 16 h.
Hecho cuando: un administrador añade un campo personalizado y la siguiente extracción lo pide al OCR.

Test command: pnpm --filter aurora-back test business-partner-portal/shared
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El alcance exacto está acordado con IAG7 y escrito en esta tarea antes de empezar
- [ ] #2 Añadir un campo no requiere deploy y la extracción siguiente lo solicita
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
Cubierta por T-165 (PR #437): los campos adicionales que se piden al OCR salen de las definiciones activas de campos personalizados, que un administrador crea desde el portal sin deploy. Se archiva sin implementación propia.
<!-- SECTION:NOTES:END -->
