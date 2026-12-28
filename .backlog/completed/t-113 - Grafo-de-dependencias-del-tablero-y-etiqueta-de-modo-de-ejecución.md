---
id: T-113
title: Grafo de dependencias del tablero y etiqueta de modo de ejecución
status: Done
assignee: []
created_date: '2026-09-17 11:12'
updated_date: '2026-09-17 21:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
  - 'mode:supervised'
dependencies: []
references:
  - T-112
  - T-110
priority: medium
type: feature
ordinal: 102500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el tablero no muestra en la consola qué tareas dependen de cuáles, nada detecta una dependencia que falta al crear una tarea, y ninguna etiqueta dice si una tarea puede ejecutarse sin persona. Una IA que mueva estados no tiene de dónde leerlo.

Evidencia: el 2026-09-16 y 17 se crearon T-106, T-108 y T-109 sobre las mismas dos plantillas del generador con dependencies vacío, y T-110 sobre la carpeta que las contiene. Se descubrió en una auditoría manual. El tablero de terminal no pinta dependencias ni en la tarjeta ni en el detalle, y Backlog.md 1.51.0 no tiene callback de creación. T-112 es la sonda que validó el pintado en texto plano.

Hecho cuando: existe una consulta siempre actual del orden, T-112 se regenera sola, una tarea supervisada no puede despacharse, y la skill enseña a detectar dependencias al crear una tarea.

Cambio OpenSpec: openspec/changes/add-backlog-dependency-graph-and-execution-mode

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- package.json
- .claude/skills/catalyst-backlog/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm backlog:graph imprime la lista plana de tareas abiertas: las listas y las que esperan, cada una con las tareas a las que espera
- [x] #2 La pasada de mantenimiento regenera la descripcion de T-112 solo cuando el texto cambia, y un fallo en esa escritura no detiene el resto de la pasada
- [x] #3 La cabecera de T-112 declara que la vista muestra solo enlaces declarados y que informa del orden sin autorizar a encolar
- [x] #4 Una tarea mode:supervised que llega a Queued pasa a Blocked con un comentario que explica el motivo, y un test lo cubre
- [x] #5 La skill catalyst-backlog documenta el paso de deteccion de dependencias al crear una tarea, la etiqueta mode y que una IA consulta el comando y no edita ni mueve T-112
- [x] #6 El registro de skills esta regenerado tras editar la skill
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
## Evidencia de los criterios de aceptación

- **AC1** — `scripts/backlog/graph.ts` (`renderDependencyGraph`) y el ejecutable `scripts/backlog/graph-cli.ts`; script `backlog:graph` en `package.json`. Cubierto por `graph.test.ts`. Ejecutado contra el tablero real desde el worktree: imprime LISTAS y EN ESPERA, con salida 0.
- **AC2** — paso 5b de `scripts/backlog/maintenance.ts`, entre el recálculo de padres y el commit del tablero. `maintenance.test.ts` comprueba que sin cambios NO se llama a la escritura, que va antes del commit y después del recálculo, y que un fallo de lectura o de escritura no detiene la pasada.
- **AC3** — `GRAPH_HOLDER_HEADER` en `graph.ts`: abre con el límite de la vista (solo enlaces declarados; informa del orden, no autoriza a encolar). Un test fija ese orden. Verificado en T-112 con `--write` real.
- **AC4** — guarda 0 en `scripts/backlog/guards.ts` (`checkSupervisedMode`), la primera de la cadena. `guards.test.ts` cubre el bloqueo, que gana a cualquier otra guarda, y que el comentario da el comando exacto de reetiquetado.
- **AC5** — `.claude/skills/catalyst-backlog/SKILL.md`: secciones 2.1 (etiqueta mode), 2.3 (suelo y señales), 4.1 (detección de dependencias), 10 (liberar un bloqueo por modo) y 13 (la vista y la tarea que la contiene).
- **AC6** — `.claude/skills/REGISTRY.md` y `.claude/skills-triggers-index.json` regenerados; 40 entradas para 40 skills; `pnpm test:skills-index` 21 de 21.

Suite final: `pnpm test:backlog` 1558 de 1558. `pnpm test:packager` 230 de 230. Espejo regenerado tras el último cambio.

## Alcance añadido sobre lo pedido

Decidido por el propietario durante la sesión: `scripts/backlog/` pasa a ruta solo supervisada (guarda 1e, antes sin documentar en la spec); el suelo de `mode:supervised` al crear una tarea, con sus señales; la skill y el README dejan de copiar las listas de rutas y apuntan a las constantes de `guards.ts`; el lector de dependencias cuenta solo las directas (leía como directa una transitiva colgada de la última rama); un padre espera a sus subtareas abiertas en la vista; dos tareas con `board:graph` reciben un aviso visible; el comando devuelve códigos de salida fiables y rechaza argumentos desconocidos.

Riesgos aceptados, anotados en `scripts/backlog/README.md`: el padre Complex de harness o supervisado lo cierra una persona; el refresco sustituye la descripción entera de lo que lleve `board:graph`; `main()` de `graph-cli.ts` sin test propio; una tarea con estado ilegible se omite de la vista.

## Registro de ejecución

- **Modo:** supervisada — toca `scripts/backlog/`, `package.json` y `.claude/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 14 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #248
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 21:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
