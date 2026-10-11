---
id: T-257
title: Reenviar el PDF a los buzones asociados al código de reparto de IAG7
status: To Do
assignee: []
created_date: '2026-10-11 08:13'
updated_date: '2026-10-11 08:16'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-138
  - T-167
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 127001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IAG7 reparte el PDF de la factura según su código de reparto. Cada código se asocia a uno o varios buzones. FORWARD_PDF (T-138) solo admite buzones fijos de la regla.
Evidencia: PRD IAG7 sección 4 (plantillas de reparto por código) y F8; criterios #4 y #5 de T-138, separados aquí; T-167 declara el código de reparto como código de cliente en @app/iag7, y el portal no importa nada de iag7; T-246 retiró los códigos de destino del motor genérico por la misma razón.
Hecho cuando: una regla reenvía el PDF a los buzones asociados al código de reparto de la factura, y un código sin buzones queda en la traza sin envío.
Exploración pendiente: cómo inscribe iag7 su acción en la declaración de la factura sin que el portal lo importe, y si el mapa código → buzones necesita una tabla o cabe en key-value de tools (T-167 prohíbe YAML en cliter/ para iag7).

Test command: pnpm --filter aurora-back test iag7

Files to touch:
- backend/src/@app/iag7/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El PDF se reenvía sin transformación y un código sin buzones asociados no produce envío y queda en la traza
- [ ] #2 Los destinos se resuelven de dos formas: buzones fijos de la regla (FORWARD_PDF), o los buzones asociados al código de reparto de la factura
- [ ] #3 Si el diseño necesita un artefacto nuevo (tabla, puerto o vía de inscripción), pasa por la Architectural Artifact Gate y tiene el consentimiento explícito del responsable antes de crearlo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
