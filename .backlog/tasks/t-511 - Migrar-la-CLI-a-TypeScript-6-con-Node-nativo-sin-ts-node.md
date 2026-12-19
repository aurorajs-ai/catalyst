---
id: T-511
title: Migrar la CLI a TypeScript 6 con Node nativo, sin ts-node
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-19T19:15:16Z'
updated_date: '2026-12-19T19:15:21Z'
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
- [ ] #1 typescript ^6 en packages/cli y ts-node eliminado de dependencias, .mocharc.json, bin/dev.js y tsconfig.json
- [ ] #2 Imports relativos de src/ y test/ con extensión .ts; los strings de código generado conservan .js
- [ ] #3 tsconfig.json activa rewriteRelativeImportExtensions y erasableSyntaxOnly; dist/*.js solo contiene imports .js
- [ ] #4 Un paso tsc comprueba los tipos de test/ y forma parte de pnpm test
- [ ] #5 pnpm cli:test, pnpm cli:build, bin/run.js y bin/dev.js funcionan
- [ ] #6 packages/cli/CLAUDE.md documenta la convención (imports .ts, sintaxis borrable) y el runner de desarrollo
- [ ] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
