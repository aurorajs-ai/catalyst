---
id: T-232
title: >-
  Crear la skill catalyst-automation para adoptar la máquina de estados y el
  motor de reglas
status: In Progress
assignee: []
created_date: '2026-10-01 11:13'
updated_date: '2026-10-01 11:13'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies: []
references:
  - T-134
priority: medium
type: docs
ordinal: 104001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la guía para adoptar la máquina de estados vive provisionalmente en catalyst-tools (líneas 431-541, «until a dedicated skill exists»), y el motor de reglas no tiene ninguna guía para el consumidor. T-135, T-136, T-137, T-138 y T-141 van a adoptar estos motores.
Evidencia: backend/.claude/skills/catalyst-tools/SKILL.md:11; openspec/changes/archive/2026-10-01-move-state-machine-to-automation/design.md D8; design D15 de add-rules-engine (T-134).
Hecho cuando: un consumidor encuentra en una sola skill cómo adoptar cada motor, y catalyst-tools solo apunta a ella.

Artefactos nuevos permitidos: la skill backend/.claude/skills/catalyst-automation/, con el consentimiento del propietario del 2026-10-01 tras la puerta de artefactos arquitectónicos.

Test command: pnpm test:packager
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La skill backend/.claude/skills/catalyst-automation/SKILL.md explica cómo adopta un contexto la máquina de estados y el motor de reglas: puertos, inscripción, evaluación y trampas medidas
- [ ] #2 catalyst-tools ya no contiene la sección de la máquina de estados y apunta a la skill nueva
- [ ] #3 REGISTRY.md y la tabla de skills de backend/CLAUDE.md incluyen la skill nueva
- [ ] #4 El espejo del packager está regenerado y test:packager pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
