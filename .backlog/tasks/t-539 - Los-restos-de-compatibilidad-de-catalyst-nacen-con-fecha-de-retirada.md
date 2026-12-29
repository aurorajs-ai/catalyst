---
id: T-539
title: Los restos de compatibilidad de catalyst nacen con fecha de retirada
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-28T11:59:00Z'
updated_date: '2026-12-29T15:08:22Z'
field_updated_at:
  status: '2026-12-29T15:07:20.938Z'
  assignee: '2026-12-29T14:26:35.441Z'
  content: '2026-12-29T15:08:22.144Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:harness
dependencies:
  - T-534
  - T-535
  - T-536
references:
  - T-536
priority: low
type: chore
ordinal: 410001
workflow_history:
  - at: '2026-12-28T11:59:02Z'
    status: To Do
  - at: '2026-12-29T14:26:35Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T14:53:15Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-29T14:53:23Z'
    checked: {dod: [1, 2, 4]}
  - at: '2026-12-29T15:07:20Z'
    from: In Progress
    status: Done
  - at: '2026-12-29T15:08:22Z'
    checked: {ac: [5], dod: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el código, las notas y las guías que solo sirven a proyectos creados con una versión anterior de catalyst no tienen fecha de retirada, así que se quedan para siempre.
Evidencia: revisión del 2026-12-28. El generador aún corrige el `import` antiguo de los resolvers (`packages/cli/src/generator/engine/code-writer/code-writer.ts`) y mantiene un error propio para la clave antigua `hasAuditing` (`packages/cli/src/generator/domain/schema-loader.ts`); `scripts/backlog/README.md` guarda el paso desde Backlog.md 1.x y el de `lanes.json` (T-536).
Hecho cuando: cada resto de compatibilidad declara cuándo se borra, y los que ya no necesita ningún proyecto están borrados.

Regla propuesta y aceptada por el propietario (2026-12-28): un resto de compatibilidad nace con su condición de retirada, por ejemplo «borrar cuando todos los proyectos estén en la versión X o posterior». La versión de cada proyecto está en su `aurora.lock.yaml`. La limpieza se hace al terminar cada ronda de actualizaciones.
Se empieza después de actualizar los proyectos existentes con T-534, T-535 y T-536.
Artefactos nuevos permitidos: ninguno; la regla se escribe en un documento que ya existe.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/
- packages/cli/CLAUDE.md
- packages/cli/test/
- scripts/backlog/README.md
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La regla está escrita en un documento existente que se lee al cambiar el CLI, con la forma exacta de anotar la condición de retirada
- [x] #2 Hay un inventario de los restos actuales en código, README y guías, cada uno con su condición de retirada
- [x] #3 Comprobada la versión de cada proyecto existente en su aurora.lock.yaml, se borran los restos que ninguno necesita, con las pruebas en verde
- [x] #4 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (2026-12-29):
- #1: regla y forma exacta en `packages/cli/CLAUDE.md`, sección «Compatibility leftovers» (`COMPAT: remove when <condición>. <a qué sirve>`), con la tabla de cómo comprobar cada condición.
- #2: el inventario es el comando de esa sección. Restos fechados: guía «Upgrade to the browser session» del README del CLI y limpieza de credenciales antiguas en `session-store.service.ts` (todos los entornos por encima de 7.0.0); columnas antiguas de las hojas en `packages/cli/src/sheets/` (ninguna hoja con esos nombres en la fila 1); ficheros `doc-N` del tablero en `dispatch.ts`; campo `lane` de `slots.json` y etiqueta `lane:` de las tareas.
- #3: los dos proyectos instalados tienen `cliVersion: 10.0.0` en `main`; un entorno desplegado sigue en 6.3.2, por eso se conserva la guía de la sesión de navegador. Borrado: reescritura del import de los resolvers, error de `hasAuditing`, alias `readonly`, guías de adopción, migración de tombstones, script snake_case, barrel antiguo de composables, pasos de Backlog.md 1.x y de `lanes.json`, limpieza heredada de `worktree-link.sh`. Pruebas en verde: CLI 5879, tablero 1491, empaquetador 437, reglas de negocio 31, specs 244.
- #4: sin cambios. `pnpm br:check --branch task/T-539`: 0 reglas impactadas; `pnpm processes:validate`: 9 ficheros válidos; no existe un BC `harness` en `blueprint/`.
- #5: pendiente; se cierra después de fusionar la PR.
Riesgo aceptado a la vista: el esquema publicado `aurora-3.0.json` aún admite `readonly`, y el generador ya no avisa de esa clave. Ningún YAML la usa. Se corrige en el repositorio del esquema.

## Registro de ejecución

- **Modo:** supervisada — la etiqueta de la tarea; decide qué guías se borran según el estado de cada proyecto
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #52

- #5 cerrado tras la fusión de la PR #52: documentación actualizada en https://github.com/aurorajs-ai/docs/pull/75 (abierta). Compilación, enlaces y pruebas del sitio correctos.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-29T15:07:20Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
