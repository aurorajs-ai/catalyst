---
id: T-133
title: Construir la máquina de estados transversal configurable
status: To Do
assignee: []
created_date: '2026-09-18 20:32'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:state-machine'
milestone: m-22
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 11001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada cliente quiere un número distinto de estados y hoy cada módulo fija los suyos en un enum con guardas a mano. El PRD IAG7 (F9) pide estados y transiciones en tablas; el propietario decidió el 2026-09-18 que la máquina sea transversal a cualquier módulo, no propia del portal.
Evidencia: purchase-invoice-header.status y supplier-document.status son enums con guardas VALIDATABLE_STATUSES y RECOVERABLE_STATUSES; ningún contexto de cliter/ tiene una máquina configurable.
Hecho cuando: un módulo declara su entidad y sus categorías, el cliente edita estados y transiciones sin deploy, y la máquina valida cada transición y guarda su historial.

Artefactos nuevos permitidos: ninguno decidido. El lugar de la máquina (contexto nuevo u otro) se decide en /opsx:explore con el propietario, por la puerta de artefactos arquitectónicos.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El núcleo no conoce ninguna categoría concreta: las declara el contexto consumidor por entidad
- [ ] #2 Estados (nombre, categoría, color, inicial) y transiciones (origen, destino, automática o manual, rol autorizado) viven en tablas editables
- [ ] #3 El conjunto mínimo de estados que declara el consumidor no se puede eliminar, con test que lo prueba
- [ ] #4 Un estado reservado existe sin que ninguna transición lo active
- [ ] #5 El consumidor pide una transición por un puerto en @bridges y una transición inexistente o sin rol se rechaza
- [ ] #6 Cada transición deja una fila de historial: entidad, elemento, origen, destino, quién, cuándo, manual o automática
- [ ] #7 El diseño decide qué pasa con el historial cuando el elemento se borra de la base operativa
- [ ] #8 El diseño resuelve el filtro por categoría desde el listado del consumidor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
