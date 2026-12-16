---
id: T-499
title: Crear proyectos con o sin aplicación móvil desde el CLI
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-16T10:39:33Z'
updated_date: '2026-12-16T11:26:20Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-39
dependencies: []
references:
  - T-497
  - openspec/changes/archive/2026-12-16-add-mobile-application-base
priority: medium
type: feature
ordinal: 372001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto creado con `catalyst new` no puede incluir la aplicación móvil. Quien la necesita (la primera, la migración de Orion) tendría que copiar `mobile/` a mano y `catalyst upgrade` no la actualizaría.
Evidencia: `renderScaffold` (packages/cli/src/generator/handlers/monorepo.handler.ts) copia siempre la raíz, backend y frontend; `new` solo tiene la opción `--force`; scripts/packager/monorepo.mjs elimina a propósito el workspace, los scripts y la skill de móvil.
Alcance: opción en `catalyst new` para incluir la aplicación móvil; plantilla de `mobile/` generada por el packager, con sus scripts y la skill catalyst-mobile; la elección queda guardada en el proyecto y `catalyst upgrade` la respeta; aplicación inicial sin el proceso de ejemplo, que depende de fixture; nombre e identificador de aplicación propios de cada proyecto.
Fuera de alcance: generar pantallas móviles desde el YAML y añadir la parte móvil a un proyecto que ya existe.
Hecho cuando: el CLI crea y actualiza proyectos con y sin aplicación móvil, y la CI comprueba las dos variantes.

Test command: pnpm cli:test

Files to touch:
- packages/cli/
- scripts/packager/
- mobile/
- .github/workflows/
- .claude/skills/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Sin la opción, catalyst new crea el mismo proyecto que hoy, sin ningún rastro de móvil
- [ ] #2 Con la opción, el proyecto nuevo incluye mobile/, instala sus dependencias, compila y pasa sus tests
- [ ] #3 La aplicación móvil nueva arranca sin el proceso de ejemplo ni referencias a fixture, y el usuario puede iniciar sesión
- [ ] #4 Cada proyecto tiene su propio nombre e identificador de aplicación en Android e iOS
- [ ] #5 El proyecto guarda la elección, y catalyst upgrade actualiza mobile/ solo en los proyectos que la incluyen
- [ ] #6 La CI comprueba la creación y la compilación de un proyecto con móvil y de otro sin él
- [ ] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
