---
id: T-536
title: >-
  Las tareas sin supervisión se ejecutan siempre con Opus 5.6 y desaparece el
  carril local
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-28T00:28:15Z'
updated_date: '2026-12-28T12:18:59Z'
field_updated_at:
  status: '2026-12-28T12:18:59.087Z'
  assignee: '2026-12-28T11:09:05.460Z'
  content: '2026-12-28T12:18:59.087Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
priority: medium
type: enhancement
ordinal: 408001
workflow_history:
  - at: '2026-12-28T11:09:05Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T11:14:00Z'
    from: In Progress
    status: To Do
  - at: '2026-12-28T11:14:00Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T11:41:15Z'
    checked: {ac: [1, 2, 3, 4, 5, 6, 7, 8, 9]}
  - at: '2026-12-28T11:46:34Z'
    checked: {dod: [1, 2, 3]}
  - at: '2026-12-28T11:59:36Z'
    checked: {dod: [4]}
  - at: '2026-12-28T12:18:59Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el despachador reparte las tareas entre un modelo local (Qwen en LM Studio), Sonnet y Opus. El carril local solo admite tareas `tier:minor`, depende de un servidor encendido a mano y casi no se usa.
Evidencia: T-292 y T-335 se bloquearon con el modelo sin cargar; T-294 existe porque el carril se quedaba sin contexto (`.backlog/.dispatch/T-292/intento-2`). De unas 540 tareas del historial, 14 llevan `lane:local`; ninguna está abierta.
Hecho cuando: toda tarea lanzada sin supervisión usa `claude-opus-5-6`, sea `path:direct` o `path:sdd`, y no queda rastro del carril local ni de la etiqueta `lane:`.

Decidido por el propietario (2026-12-28): retirar el carril local en lugar de cambiarle el modelo, y usar Opus 5.6 también donde hoy va Sonnet, aunque gaste más cuota. Se fija el nombre exacto del modelo, no el alias `opus`, para que no cambie solo.
Decidido por el propietario (2026-12-28), al empezar: Opus 5.6 es el worker principal; los subagentes que no declaran modelo usan Sonnet; se miden las 10 primeras tareas `path:direct` en una tarea propia.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/skills/catalyst-backlog/
- .claude/commands/polish.md
- .backlog/config.yml
- CLAUDE.md
- openspec/changes/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una tarea path:direct y una path:sdd se lanzan con el modelo claude-opus-5-6, declarado en un solo sitio de la configuración
- [x] #2 No quedan el carril local, su configuración, la comprobación de LM Studio ni las guardas que solo servían para él
- [x] #3 La etiqueta lane: deja de ser obligatoria y de ofrecerse; una tarea antigua que aún la lleve se lanza igual, también con lane:local
- [x] #4 Decidido y escrito en el diseño qué revisión recibe una tarea tier:minor sin supervisión, porque el revisor automático del cierre solo existía en el carril local
- [x] #5 Las protecciones del carril frontier siguen iguales: rutas prohibidas, rutas de seguridad y permisos del worker, con sus pruebas en verde
- [x] #6 Un worker real lanzado en un tablero de prueba usa Opus 5.6, comprobado en su registro
- [x] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 Un subagente sin modelo declarado se ejecuta con Sonnet, y uno que lo declara conserva el suyo; lo que no sigue esa regla queda escrito en las instrucciones del worker
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-12-28):

- #1, #3 y #6: un worker real, lanzado por el despachador en un clon aislado con una tarea `tier:minor` + `path:direct` que aún llevaba `lane:local`, arrancó con `claude-opus-5-6` (evento `init` del registro). El modelo se declara solo en `scripts/backlog/dispatcher.json`; `path:sdd` está cubierto por `launch.test.ts`. El cierre pasó el alcance, las pruebas, la plantilla y los criterios; la PR no se abrió porque GitHub estaba sustituido por un programa de prueba.
- #2: retirados `lanes.json`, `lanes/`, `reviewer.ts`, `worker-system-prompt.md`, la comprobación de LM Studio y las guardas 2 y 4.
- #4: decisión 4 del diseño. Una tarea `tier:minor` despachada lleva un juez ciego dentro de la ejecución; en la prueba se ejecutó.
- #5: los permisos del worker son idénticos byte a byte a los anteriores; las listas de rutas no cambian. Dos jueces ciegos y una revisión de seguridad sin hallazgos graves.
- #7: `harness` sin cambios en procesos ni en reglas de negocio (validadores en verde).
- #8: documentación sin cambios; ninguna página describe los carriles, el modelo ni las etiquetas.
- #9: medido con seis ejecuciones reales; la tabla está en la decisión 3 del diseño. `Explore` y `Plan` no siguen el valor por defecto y las instrucciones del worker piden indicar el modelo.

Revisión final: dos jueces ciegos, conformidad con la especificación, seguridad y `/code-review high`. Los dos hallazgos importantes de esta última (el juez no veía el intento anterior en un reintento; `oxlint` no está permitido al worker) están corregidos en `worker-addendum.md`, con pruebas.

## Registro de ejecución

- **Modo:** supervisada — toca `scripts/backlog/` y `.claude/`, que el despachador no puede escribir
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #47
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T11:14:00Z

---

El alcance cambió antes de escribir código, por decisión del propietario: el modelo por defecto de los subagentes entra en esta tarea (criterio 9). El diseño está en openspec/changes/run-dispatched-work-on-opus.

---

created: 2026-12-28T12:18:59Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
