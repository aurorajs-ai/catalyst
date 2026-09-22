---
id: T-181
title: El formulario generado respeta el defaultValue de los campos booleanos
status: In Progress
assignee: []
created_date: '2026-09-22 11:52'
updated_date: '2026-09-22 12:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:cli'
dependencies: []
references:
  - T-123
  - T-129
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario que genera el CLI inicia todo campo booleano en false aunque el YAML declare defaultValue: true. Un registro creado desde la pantalla se guarda con el valor contrario al declarado si el usuario no toca el interruptor; con isActive, la entidad nace inactiva.
Evidencia: packages/cli/src/generator/domain/property-pick-model.ts:37, getPickModelDefault devuelve 'false' para todo boolean sin leer defaultValue. Medido en T-123 (operation-type) y T-129 (legal-entity), que tuvieron que corregirlo a mano con ?? true; cinco formularios llevan hoy ese arreglo a mano y 11 YAML de cliter declaran un booleano con defaultValue: true (2026-09-22).
Hecho cuando: el formulario generado inicia cada booleano con el defaultValue que declara el YAML, y en false solo cuando no declara ninguno. Regenerar los formularios existentes queda fuera: cada uno recibe el cambio en su próxima regeneración.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-pick-model.ts
- packages/cli/test/generator/domain/property-pick-model.test.ts
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un booleano con defaultValue true genera en el formulario la semilla ?? true, y uno con defaultValue false o sin defaultValue genera ?? false
- [ ] #2 Un test del generador falla si getPickModelDefault vuelve a ignorar defaultValue en los booleanos
- [ ] #3 pnpm cli:test pasa y el espejo del packager queda regenerado sin cambios pendientes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
