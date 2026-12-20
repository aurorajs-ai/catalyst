---
id: T-511
title: Migrar la CLI a TypeScript 6 con Node nativo, sin ts-node
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-19T19:15:16Z'
updated_date: '2026-12-20T01:46:50Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - https://github.com/aurorajs-ai/aurora-catalyst/pull/880
priority: medium
type: chore
ordinal: 383001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ts-node 10.9.2 no publica versión desde 2023 y su hook `ts-node/register` falla con TypeScript 6 (ERR_REQUIRE_ESM), así que la PR #880 de Dependabot (TS 6 en la CLI) no puede integrarse.

Evidencia: medido en el worktree `chore/cli-typescript-6`: con Node nativo (type stripping, estable desde Node 24.12 / 25.2) y sin ts-node pasan 5784 tests, `pnpm build` y `bin/run.js --version`. Exige imports relativos con `.ts` (525 ficheros) y reescribir 12 parameter properties.

Hecho cuando: la CLI compila y se prueba con TypeScript 6 sobre Node nativo, sin ts-node, y los tipos de los tests se comprueban con `tsc`.

Test command: pnpm cli:test

Files to touch:
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 typescript ^6 en packages/cli y ts-node eliminado de dependencias, .mocharc.json, bin/dev.js y tsconfig.json
- [x] #2 Imports relativos de src/ y test/ con extensión .ts; los strings de código generado conservan .js
- [x] #3 tsconfig.json activa rewriteRelativeImportExtensions y erasableSyntaxOnly; dist/*.js solo contiene imports .js
- [x] #4 Un paso tsc comprueba los tipos de test/ y forma parte de pnpm test
- [x] #5 pnpm cli:test, pnpm cli:build, bin/run.js y bin/dev.js funcionan
- [x] #6 packages/cli/CLAUDE.md documenta la convención (imports .ts, sintaxis borrable) y el runner de desarrollo
- [x] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
tsx es devDependency de packages/cli solo porque @oclif/core 5.1.18 exige un loader (tsx o ts-node) para mapear dist/commands a src/commands; sin él cae a dist/ en silencio. PR upstream que lo resuelve con la eliminación de tipos nativa: https://github.com/oclif/core/pull/1676. Cuando se publique, quitar tsx de packages/cli.

## Evidencia de los criterios de aceptación

- #1 `packages/cli/package.json`: `typescript ^6.0.3`, sin `ts-node`. `.mocharc.json` sin `require`/`node-option`; `bin/dev.js` y `bin/dev.cmd` con `node` sin loader; `tsconfig.json` sin el bloque `ts-node`.
- #2 Imports relativos de `src/` y `test/` en `.ts` (comprobado: ningún import `.js` resuelve a un `.ts` existente). Los strings de código generado conservan `.js` (`backend-composition.ts`, `code-writer.ts`, expectativas de `backend-composition.test.ts`); el juez lo verificó fichero a fichero.
- #3 `tsconfig.json`: `rewriteRelativeImportExtensions` y `erasableSyntaxOnly`. Tras `pnpm build`, 0 ficheros `dist/**/*.js` con import `.ts`.
- #4 `pretest: tsc -p test` (383 ficheros de test; un error de tipos sembrado a propósito lo detecta).
- #5 `pnpm cli:test`: 5784 passing, lint OK; `pnpm cli:build` OK; `bin/run.js --version` y `bin/dev.js` OK (lee `src/` sin build, también fuera del monorepo y sin `dist/`). `test:peer-singleton` y `test:bump-version` OK.
- #6 `packages/cli/CLAUDE.md`: regla de imports `.ts` y sintaxis borrable, paso `tsc -p test`, y nota ¹ del runner (oclif necesita `tsx` para mapear a `src/`; PR upstream oclif/core#1676).
- #7 No existe el bounded context `cli` (`blueprint/cli/` ausente) y el diff no toca `blueprint/`: sin procesos ni reglas de negocio afectados — sin cambios.
- #8 Documentación técnica: el cambio es interno a la cadena de herramientas de la CLI; no cambia el flujo del usuario, la superficie estructural ni el primer uso (criterios de `catalyst-docs-from-spec`), y el sitio de docs no menciona ts-node, `bin/dev.js` ni esta configuración — sin cambios.

## DoD

- Tests: `pnpm cli:test` en verde (5784).
- Prettier: el paquete `packages/cli` no está formateado con Prettier en `main` (320 ficheros ya fallan `prettier --check`); el diff no cambia esa situación y no se formatea fuera de alcance. Lint de barrels: 0 hallazgos en `packages/cli` (los existentes están en `frontend/`/`backend/`, fuera del diff).

## Revisión

- Juez ciego (judgment-day, un juez): hallazgo crítico refutado con medición (oclif carga `src/` en tests); nota ¹ y comentarios corregidos.
- `/code-review medium`: confirmado que el mapeo a `src/` dependía del `tsx` de la raíz → `tsx` declarado como devDependency; documentación y comentario de CI corregidos.

## Registro de ejecución

- **Modo:** supervisada — cambia `package.json` y `pnpm-lock.yaml` de la CLI, que ningún carril del despachador puede tocar
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #917
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T01:46:50Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
