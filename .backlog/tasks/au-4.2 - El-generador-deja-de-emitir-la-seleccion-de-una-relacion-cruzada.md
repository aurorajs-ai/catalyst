---
id: AU-4.2
title: El generador deja de emitir la seleccion de una relacion cruzada
status: To Do
assignee: []
created_date: '2026-09-08 12:57'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
  - 'kind:bug'
dependencies: []
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
  - packages/cli/src/generator/domain/relations-builder.ts
parent_task_id: AU-4
priority: high
type: bug
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La regla que decide si una relacion es servible existe en UN solo sitio y no viaja. `relations-builder.ts:146` la aplica (`if (!isSameBoundedContext(schema, property)) return null;`) y hace bien: el esquema que recibe `defineRelations` solo contiene tablas del propio contexto. Los demas puntos de emision no la consultan, asi que el YAML, el field schema, el fragmento GraphQL y las columnas del listado siguen prometiendo una relacion que nadie puede resolver.

Esta subtarea corta la emision en origen. El escalar de clave ajena se sigue emitiendo SIEMPRE: quitar la relacion no puede quitar el dato, o el listado pierde informacion que si existe.

NO ES DESPACHABLE. `packages/cli/` esta en `FORBIDDEN_PATHS` (`scripts/backlog/close.ts:77`) en los dos carriles. Sesion interactiva, modo framework.

PUERTA DE ARTEFACTO ARQUITECTONICO. Llevar `isSameBoundedContext` a un sitio que las plantillas puedan consultar cambia el contrato de generacion. El campo de artefactos nuevos permitidos esta VACIO a proposito: la autorizacion la da una persona en la sesion, despues de ver el alcance, no esta tarea.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/
- packages/cli/src/templates/
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ninguna plantilla emite una seleccion de relacion cuando el modulePath de destino apunta a otro bounded context
- [ ] #2 Ninguna plantilla emite una entrada type: 'relation' cuando el destino cruza de contexto
- [ ] #3 El escalar de clave ajena se emite siempre, tambien cuando la relacion se omite
- [ ] #4 La regla vive en un solo sitio que todos los puntos de emision consultan; no esta duplicada por plantilla
- [ ] #5 Existe una prueba en packages/cli que falla si una plantilla vuelve a emitir una seleccion de relacion cruzada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
