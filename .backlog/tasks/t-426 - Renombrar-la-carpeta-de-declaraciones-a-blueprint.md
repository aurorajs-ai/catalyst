---
id: T-426
title: Renombrar la carpeta de declaraciones a blueprint/
status: Done
assignee: []
created_date: '2026-11-19T20:10:00Z'
updated_date: '2026-11-24T22:08:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
priority: low
type: chore
ordinal: 298001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la carpeta de declaraciones tenía un nombre que decía «entrada del CLI», pero guarda todo lo que el proyecto declara: los `*.module.yaml`, CONTEXT.md, processes.yaml, actions.yaml, manual/, business-rules/, harness-rules/ y packages/. Era la única carpeta del repo sin nombre semántico. Nombre nuevo decidido por el propietario el 2026-11-19: `blueprint/`.
Evidencia: medido 2026-11-19 — 16.793 apariciones del nombre anterior en 11.929 ficheros de catalyst (casi todas en la cabecera `@source` de los generados); 35 literales fijos en packages/cli/src; iag7 tenía 5.871 apariciones y tradichem 3.416.
Hecho cuando: el CLI lee y genera desde `blueprint/` con una sola constante, sin compatibilidad hacia atrás; catalyst, iag7 y tradichem están migrados con un script desechable; y solo el historial de git conserva el nombre anterior.

Cambio OpenSpec: `adopt-blueprint-folder`. La reescritura entró tras el corte al repositorio de aurorajs-ai.

Test command: pnpm cli:test

Files to touch:
- blueprint/
- packages/cli/
- backend/src/
- frontend/src/
- scripts/
- .claude/
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El CLI resuelve la carpeta de declaraciones desde una única constante con el valor blueprint; packages/cli no contiene el nombre anterior; si blueprint/ no existe, falla con «no se encuentra blueprint/»
- [x] #2 Los ficheros generados llevan la cabecera @source blueprint/... tras regenerar
- [x] #3 rg -i con el nombre anterior devuelve cero coincidencias en contenido y en nombres de fichero del árbol de catalyst, incluidos los cambios OpenSpec archivados, todo .backlog y esta tarea; solo el historial de git conserva el nombre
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
Tarea 0.1 (2026-11-24): única PR abierta #611 (task/T-351, experimento, borrador); worktrees T-351 y dispatch-a/b/c sin rama. #611 se reconcilia con el script tras la fusión si sigue abierta.

Momento de la fusión (2026-11-24): el plan era fusionar tras la medición final de T-351. El propietario decidió fusionar ya, porque doc-14 mide commits `fix` por fichero, no `git blame`: el commit de la reescritura es `refactor` y no cuenta, y la cabecera `@source` no cambia rutas. Solo los ficheros movidos a `blueprint/` cambian de ruta; T-351 lleva una nota para medirlos con las dos rutas (o `git log --follow`).

Verificación (grupo 4 de adopt-blueprint-folder): conformidad con la spec sin requisitos parciales ni ausentes; judgment-day ronda 1 APROBADO (dos jueces, una sugerencia sobre entradas pasadas del CHANGELOG, aceptada como efecto de reescribir el historial); /code-review high sin errores de corrección, dos comentarios corregidos (2cbd839e3).

Evidencia de los criterios: #1 — BLUEPRINT_FOLDER en packages/cli/src/generator/domain/config.ts:18; tests blueprint-folder.test.ts («fails naming the blueprint folder when it is missing») y generate/index.test.ts («fails naming blueprint/ and writes nothing»); pnpm cli:test 5221 correctos. #2 — cabecera regenerada @source blueprint/lacrem/shipment.module.yaml (tarea 3.4) y test blueprint-source-header.test.ts. #4 — git grep -I -i y git ls-files sin coincidencias, y rg -i --hidden -uu sin coincidencias (fuera de .git y node_modules), tras reescribir .backlog el 2026-11-24.

Criterios de migración de iag7 y tradichem, SchemaStore, procesos y reglas, y docs movidos a T-450 (2026-11-24): el mantenimiento del tablero mueve T-426 a Done al fusionar su PR.

PR: https://github.com/aurorajs-ai/catalyst/pull/780

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #780
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T22:08:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
