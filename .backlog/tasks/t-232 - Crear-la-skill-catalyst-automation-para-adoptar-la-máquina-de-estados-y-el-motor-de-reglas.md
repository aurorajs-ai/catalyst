---
id: T-232
title: >-
  Crear la skill catalyst-automation para adoptar la máquina de estados y el
  motor de reglas
status: Done
assignee: []
created_date: '2026-10-01 11:13'
updated_date: '2026-10-01 11:37'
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
- [x] #1 La skill backend/.claude/skills/catalyst-automation/SKILL.md explica cómo adopta un contexto la máquina de estados y el motor de reglas: puertos, inscripción, evaluación y trampas medidas
- [x] #2 catalyst-tools ya no contiene la sección de la máquina de estados y apunta a la skill nueva
- [x] #3 REGISTRY.md y la tabla de skills de backend/CLAUDE.md incluyen la skill nueva
- [x] #4 El espejo del packager está regenerado y test:packager pasa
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
## Evidencia de los criterios (2026-10-01)

- #1 backend/.claude/skills/catalyst-automation/SKILL.md: adopción de la máquina de estados (puertos, contrato de 5 pasos, modo automático nunca desde el payload) y del motor de reglas (registerEntity/registerOperator, evaluate, contexto de acción, semántica regla a regla, MOVE_TO_STATE, parameters jsonb), 4 trampas medidas y el fixture como ejemplo. Cada afirmación verificada contra el código por un juez.
- #2 catalyst-tools ya no tiene la sección de la máquina de estados; su descripción y una fila de su tabla apuntan a catalyst-automation.
- #3 REGISTRY.md, la tabla y el índice de backend/CLAUDE.md, y la regla .claude/rules/scope-backend.md (11 skills, ruta a catalyst-automation) incluyen la skill.
- #4 Espejo del packager regenerado (copias idénticas a sus fuentes); pnpm test:packager 264/264.

Verificación: un juez ciego con veredicto doble (4 criterios presentes; 4 hallazgos reales verificados y corregidos) y una segunda ronda limpia (APPROVED) más una sugerencia aplicada (fragmento YAML válido).

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/` (skills y reglas) y crea un artefacto nuevo con consentimiento del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #379
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 11:37
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
