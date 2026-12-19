---
id: T-504
title: >-
  Eliminar las vulnerabilidades altas y críticas de las dependencias de
  desarrollo
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-18T08:27:09Z'
updated_date: '2026-12-19T09:56:13Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:ci
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/876
priority: medium
type: chore
ordinal: 377001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las dependencias de desarrollo tienen 77 altas y 4 críticas en la raíz, y 6 altas y 2 críticas en packages/cli. Se ejecutan en las máquinas del equipo y en los runners de CI.

Evidencia: `pnpm audit` medido en T-479 (PR #876). Origen principal: `@spartan-ng/cli` (Nx y sus servidores de desarrollo). Resto: concurrently (shell-quote), eslint-plugin-boundaries (handlebars), @graphql-codegen/cli, vitest (immutable), cz-conventional-changelog, sharp (dev de core-back); en el CLI, oclif y shx (cross-spawn) y typedoc (markdown-it).

Hecho cuando: `pnpm audit --audit-level high` sale con 0 en la raíz y en packages/cli, o cada alerta restante queda justificada.

Test command: pnpm --filter aurora-front test

Files to touch:
- package.json
- pnpm-lock.yaml
- frontend/package.json
- backend/package.json
- mobile/package.json
- packages/cli/package.json
- packages/cli/pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm audit --audit-level high sale con 0 en la raíz o cada alerta restante queda justificada
- [x] #2 pnpm audit --audit-level high sale con 0 en packages/cli o cada alerta restante queda justificada
- [x] #3 Decidido con el equipo si @spartan-ng/cli sigue instalado o se ejecuta con pnpm dlx
- [x] #4 El gate dependency-audit pasa a auditar también las dependencias de desarrollo, si quedan a 0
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
Evidencia (rama task/T-504):
- AC1: pnpm audit --audit-level high en la raíz = exit 0 (antes 73 altas + 1 crítica). Spartan CLI retirado; cz-conventional-changelog 6; immutable, @fastify/busboy y executor-legacy-ws actualizados en rango; override @graphql-tools/utils@<12.0.2 -> ^12.0.2 con aurora.types.ts idéntico en frontend y mobile.
- AC2: pnpm audit --audit-level high en packages/cli = exit 0 (antes 6 altas + 2 críticas); oclif, typedoc y typedoc-plugin-markdown en su mayor.
- AC3: decidido con el owner: @spartan-ng/cli se retira (no tiene binario, pnpm dlx no aplica); procedimiento temporal medido y documentado en frontend/CLAUDE.md. Se instalaron attachment, code-block, drawer, marker y questionnaire.
- AC4: .github/workflows/dependency-audit.yml sin --prod.
- Aplazado: @graphql-codegen 8 es una migración propia (cambia aurora.types.ts y rechaza los documentos del frontend); al hacerla, retirar el override.
- Verificación: aurora-front 4849 tests ok; test:packager 617 ok; cli:build ok; test:peer-singleton ok; judgment-day (1 juez) APPROVED; /code-review medium: 1 hallazgo verificado y corregido (ce64f8a35).

PR: https://github.com/aurorajs-ai/catalyst/pull/901

## Registro de ejecución

- **Modo:** supervisada — cambia package.json y pnpm-lock.yaml, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #901
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Dependencias de desarrollo sin vulnerabilidades altas ni críticas en la raíz y en packages/cli; el gate dependency-audit audita también las de desarrollo. Aplazado a T-508: @graphql-codegen 8 y la retirada del override de @graphql-tools/utils. PR #901 fusionado el 2026-12-19.
<!-- SECTION:FINAL_SUMMARY:END -->
