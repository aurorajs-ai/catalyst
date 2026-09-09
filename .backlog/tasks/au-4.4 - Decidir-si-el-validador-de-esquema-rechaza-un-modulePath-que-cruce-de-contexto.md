---
id: AU-4.4
title: Decidir si el validador de esquema rechaza un modulePath que cruce de contexto
status: To Do
assignee: []
created_date: '2026-09-08 12:58'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
milestone: m-1
dependencies:
  - AU-4.2
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
parent_task_id: AU-4
priority: low
type: spike
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AU-4.2 hace que el generador ignore en silencio una relacion cruzada. Ignorar en silencio tiene un coste: quien escribe el YAML declara una relacion, no ve ningun error, y descubre semanas despues que la columna nunca aparecio. La alternativa es la opcion C del PRD: que el validador de esquema rechace el `modulePath` cruzado al escribirlo.

La decision NO es obvia y por eso es una subtarea propia, no una linea de AU-4.2:

- Rechazar mueve el error al momento de escribir, que es donde cuesta menos arreglarlo.
- Rechazar tambien cierra la puerta a un caso legitimo futuro: una relacion cruzada servida por un puerto entre contextos (`backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`), que el generador podria aprender a emitir.

El entregable minimo es la decision escrita con su motivo. La implementacion solo entra si la decision es rechazar.

NO ES DESPACHABLE si se implementa: `packages/cli/` esta en `FORBIDDEN_PATHS`. Sesion interactiva, modo framework.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/domain/property-validators.ts
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La decision esta escrita con su motivo, y dice explicitamente que pasa con el caso del puerto entre contextos
- [ ] #2 Si la decision es rechazar, el validador falla ante un modulePath que cruza de contexto y una prueba lo cubre
- [ ] #3 Si la decision es no rechazar, queda escrito donde ve el error quien escribe el YAML
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
