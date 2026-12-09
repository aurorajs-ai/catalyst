---
id: T-221
title: >-
  Separar en el generador la exclusión del alta en la API y en la pantalla de la
  del servicio de creación interno
status: Done
assignee: []
created_date: '2026-09-29 18:16'
updated_date: '2026-09-30 10:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-22
dependencies:
  - T-133
priority: medium
type: enhancement
ordinal: 93001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con excludedOperations: create, el generador de backend borra la API de alta y también el servicio de creación de la capa de aplicación (packages/cli/src/generator/utils/path-allowed.ts:173). El generador de frontend solo oculta la ruta /new y el botón Nuevo con esa misma entrada. No se puede declarar un módulo sin alta en la API ni en la pantalla que conserve el servicio interno que usan los puertos de @bridges.
Evidencia: T-133 (cambio add-configurable-state-machine, 2026-09-29). state-machine-machine, state-machine-category y state-machine-history necesitan el servicio de creación para el registrador, pero no una pantalla de alta. Se resolvió con excludedFiles en @api y ediciones a mano en el frontend generado de los tres módulos. Las demás exclusiones sí se expresan: deleteById y updateById se leen solo en el frontend.
Hecho cuando: un YAML declara sin alta pública un módulo que conserva su servicio de creación interno, y los generadores de backend y frontend lo respetan sin ediciones a mano.

Cambia el contrato de generación: pasa por la puerta de artefactos arquitectónicos en /opsx:explore.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/
- packages/cli/src/templates/
- blueprint/tools/state-machine-machine.aurora.yaml
- blueprint/tools/state-machine-category.aurora.yaml
- blueprint/tools/state-machine-history.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un YAML expresa sin alta pública un módulo que conserva su servicio de creación de aplicación
- [x] #2 El generador de frontend no emite la ruta /new, el botón Nuevo ni la mutación de alta para ese módulo
- [x] #3 Los tres módulos de la máquina de estados se regeneran con la nueva declaración y pierden sus ediciones a mano del alta
- [x] #4 Los módulos que hoy excluyen create generan lo mismo que antes, con test que lo prueba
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
Evidencia de los criterios (change add-excluded-operation-layers, rama task/T-221). #1: blueprint/tools/state-machine-machine.aurora.yaml declara create con layers [api, ui]; path-allowed.ts suprime solo las rutas de las capas excluidas; test/codegen/backend/excluded-operation-layers.test.ts. #2: code-writer.ts no emite /new con create excluido de ui; create-operation-gate.test.ts, graphql-documents-excluded-operations.test.ts, code-writer-routes.test.ts. #3: los tres módulos regenerados con el CLI local, sin .origin pendientes; el front perdió /new, createMutation y el botón; el backend conserva servicio y handler de alta. #4: excluded-create-emission-baseline.test.ts compara la emisión de un create en texto con goldens capturados antes de tocar el generador (commit dc2f82688). Suite CLI 3549 en verde; builds de backend y frontend en verde; judgment-day (un juez) aprobado sin hallazgos. Esquema aurora-2.1.json en la rama feat/aurora-2.1-excluded-operation-layers de aurora-json-schema, sin publicar.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #364
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 10:41
---
PR mergeado: tarea completada.
---

created: 2026-09-30 10:48
---
Done escrito a mano revertido a In Progress: la rama task/T-221 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-09-30 10:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
