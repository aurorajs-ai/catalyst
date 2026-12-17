---
id: T-499
title: Crear proyectos con o sin aplicación móvil desde el CLI
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-16T10:39:33Z'
updated_date: '2026-12-16T22:14:31Z'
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
  - openspec/changes/archive/2026-12-16-add-mobile-option-to-new-projects
  - https://github.com/aurorajs-ai/catalyst/pull/870
  - https://github.com/aurorajs-ai/docs/pull/49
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
- [x] #1 Sin la opción, catalyst new crea el mismo proyecto que hoy, sin ningún rastro de móvil
- [x] #2 Con la opción, el proyecto nuevo incluye mobile/, instala sus dependencias, compila y pasa sus tests
- [x] #3 La aplicación móvil nueva arranca sin el proceso de ejemplo ni referencias a fixture, y el usuario puede iniciar sesión
- [x] #4 Cada proyecto tiene su propio nombre e identificador de aplicación en Android e iOS
- [x] #5 El proyecto guarda la elección, y catalyst upgrade actualiza mobile/ solo en los proyectos que la incluyen
- [x] #6 La CI comprueba la creación y la compilación de un proyecto con móvil y de otro sin él
- [x] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios:
- #1: proyectos creados con el CLI de `main` y con el de la rama, sin la opción: 1627 archivos, solo cambia el texto de la skill `catalyst-cli`.
- #2: pasos del trabajo `mobile` de scaffold-build-check.yml ejecutados en local sobre un proyecto nuevo (creación, `add identity`, build, tests, temas y `upgrade`), todos correctos.
- #3: inicio y cierre de sesión con backend real en el emulador de Android y en el simulador de iOS; la aplicación muestra que no hay procesos.
- #4: el mismo trabajo comprueba nombre e identificador en los archivos de Android e iOS; visto también en los dos dispositivos.
- #5: campo `mobile` en aurora.lock.yaml; tests de `upgrade` con y sin el campo (`pnpm cli:test`: 5668 correctos).
- #6: trabajos `build` (sin móvil) y `mobile` en scaffold-build-check.yml; los dos pasan en la PR #870.
- #7: procesos: sin cambios; reglas: sin cambios. No existe `blueprint/cli/`. El cambio mantiene BR-OAUTH-AUTHCODE-008 y BR-OAUTH-HUBSESSION-006.
- #8: actualizada, aurorajs-ai/docs#49.
- Lint de barrels: avisa de 54 archivos, ninguno cambiado por esta rama.

## Registro de ejecución

- **Modo:** supervisada — tier complex por SDD, cambia la forma de la plantilla del CLI
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 6h 00m (2026-12-16 12:26 → 2026-12-16 18:26), desde In Progress; no pasó por Queued
- **Fuente:** PR #870
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-16T17:26:47Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
