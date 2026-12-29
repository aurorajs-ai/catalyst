---
id: T-539
title: Los restos de compatibilidad de catalyst nacen con fecha de retirada
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-28T11:59:00Z'
updated_date: '2026-12-29T14:26:35Z'
field_updated_at:
  status: '2026-12-29T14:26:35.441Z'
  assignee: '2026-12-29T14:26:35.441Z'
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
- [ ] #1 La regla está escrita en un documento existente que se lee al cambiar el CLI, con la forma exacta de anotar la condición de retirada
- [ ] #2 Hay un inventario de los restos actuales en código, README y guías, cada uno con su condición de retirada
- [ ] #3 Comprobada la versión de cada proyecto existente en su aurora.lock.yaml, se borran los restos que ninguno necesita, con las pruebas en verde
- [ ] #4 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
