---
id: T-246
title: Declarar el vocabulario del motor de reglas con tipos y retirar los destinos
status: In Progress
assignee: []
created_date: '2026-10-07 11:01'
updated_date: '2026-10-07 11:50'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:rules-engine'
milestone: m-17
dependencies: []
references:
  - openspec/changes/add-rules-engine-decision-tables
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 117001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el vocabulario del motor (campos y acciones) no declara tipos, así que el panel solo podría pedir JSON a un usuario de negocio. Además, los buzones y códigos de destino son un concepto de IAG7 metido en el núcleo genérico.
Evidencia: automation-rules-engine-declaration.dto.ts (sin tipos; destinations en el contexto de la acción); BR-AUTOMATION-RULES-ENGINE-010; exploración de T-139 (cambio add-rules-engine-decision-tables).
Hecho cuando: cada campo declara su tipo de valor, cada acción declara sus parámetros tipados con opciones resueltas por el backend, y los destinos ya no existen en el motor.

Test command: pnpm --filter aurora-back test src/@app/automation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un campo declara su tipo de valor y una acción declara sus parámetros tipados en la declaración del registro
- [ ] #2 Una consulta genérica devuelve las opciones de un parámetro de tipo referencia, con búsqueda, resueltas por el contexto que lo declara
- [ ] #3 Los buzones, los códigos de destino y destinations del contexto de la acción ya no existen, y BR-010 queda derogada
- [ ] #4 El fixture declara un vocabulario de prueba que imita las acciones del PRD (reenviar, retener N días, asociar a un socio, pasar a estado)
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
Consentimiento del propietario (2026-10-07, sesión de T-139): a la pregunta «¿Das tu consentimiento explícito a estos seis artefactos (A1–A6 de openspec/changes/add-rules-engine-decision-tables/proposal.md) para pasar a /opsx:apply con T-246?» respondió «si».

Tarea 1.3 (medido 2026-10-07 con pnpm db:query en la BD de desarrollo): 18 permisos automation.rulesEngineMailbox% / automation.rulesEngineDestinationCode% (incluye DestinationCodeMailbox); 0 vínculos en iam_permission_role.
<!-- SECTION:NOTES:END -->
