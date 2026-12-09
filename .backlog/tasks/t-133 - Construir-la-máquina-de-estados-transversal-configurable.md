---
id: T-133
title: Construir la máquina de estados transversal configurable
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-09-29 20:26'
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
Evidencia: purchase-invoice-header.status y supplier-document.status son enums con guardas VALIDATABLE_STATUSES y RECOVERABLE_STATUSES; ningún contexto de blueprint/ tiene una máquina configurable.
Hecho cuando: un módulo declara su entidad y sus categorías, el cliente edita estados y transiciones sin deploy, y la máquina valida cada transición y guarda su historial.

Artefactos nuevos permitidos: ninguno decidido. El lugar de la máquina (contexto nuevo u otro) se decide en /opsx:explore con el propietario, por la puerta de artefactos arquitectónicos.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El núcleo no conoce ninguna categoría concreta: las declara el contexto consumidor por entidad
- [x] #2 Estados (nombre, categoría, color, inicial) y transiciones (origen, destino, automática o manual, rol autorizado) viven en tablas editables
- [x] #3 El conjunto mínimo de estados que declara el consumidor no se puede eliminar, con test que lo prueba
- [x] #4 Un estado reservado existe sin que ninguna transición lo active
- [x] #5 El consumidor pide una transición por un puerto en @bridges y una transición inexistente o sin rol se rechaza
- [x] #6 Cada transición deja una fila de historial: entidad, elemento, origen, destino, quién, cuándo, manual o automática
- [x] #7 El diseño resuelve el filtro por categoría desde el listado del consumidor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios de aceptación (cambio OpenSpec add-configurable-state-machine, rama task/T-133):

1. Núcleo sin categorías concretas: las categorías solo las crea el registrador a partir de la declaración del consumidor (backend/src/@bridges/tools/state-machine/adapters/tools-state-machine-registrar.adapter.ts); declaración en backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts; test e2e «holds exactly the categories the consumer declared» (backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts).
2. Tablas editables: tools_state_machine_state, tools_state_machine_transition y el pivote tools_state_machine_transition_role (migración 20260929175039_add-state-machine-tables); CRUD generado en backend y frontend; el e2e edita un estado y asigna un rol por la API.
3. Estados mínimos no eliminables: guarda en tools-delete-state-machine-state-by-id.handler.ts; tests «rejects deleting a minimum state and leaves it in place» (spec unitario) y «rejects deleting a minimum state with a translated error and keeps the row» (e2e).
4. Estado reservado sin transición de entrada: PENDING_APPROVAL en la declaración de la fixture; test e2e «is unreachable in both modes but stays in the configuration». Sin indicador isReserved (decisión del propietario).
5. Puerto en @bridges: backend/src/@bridges/tools/state-machine/ports/tools-state-machine-transitioner.port.ts y su bridge; rechazos en tools-state-machine-transitioner.adapter.ts; tests del adaptador (transición inexistente por modo, sin rol, sin roles) y e2e (rol equivocado, arista sin roles, reintento obsoleto). Por la API la transición es siempre manual.
6. Historial por transición: escritura en tools-state-machine-transitioner.adapter.ts (máquina, elemento, origen, destino, cuenta, modo, created_at); tests e2e de alta, transición automática y manual.
7. Filtro por categoría: where: { state: { category: { code } } } mediante crossBcRelations.fixtureStatefulItem.state; test e2e «returns only the items whose state is in the category, with a matching count».

Puertas: conformidad con la spec (0 ausentes tras corregir F1 bypass de rol por REST y F2 createOnly), /security-review sin hallazgos altos ni medios, judgment-day APPROVED (1 corrección: mensaje traducido por modo con nombres de estado). Suite unitaria 2616 verdes + 1 fallo preexistente en main (masked aggregates); e2e 14/14 contra la BD de desarrollo. Hueco del generador registrado como T-221.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/356 (task/T-133 -> main). DoD #1 sin marcar: el comando declarado sale en rojo solo por el fallo preexistente en main «exactly five aggregates declare a masked property».

## Registro de ejecución

- **Modo:** supervisada — tier:complex con decisiones de arquitectura del propietario (lugar de la máquina, modelo de datos) en /opsx:explore
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 13h 14m (2026-09-29 07:10 In Progress → 2026-09-29 20:24 merge)
- **Fuente:** PR #356
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 20:26
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
