---
id: T-393
title: Migrar oclif a la versión mayor actual (oclif 6, @oclif/core 5)
status: In Progress
assignee: []
created_date: '2026-11-12T11:17:00Z'
updated_date: '2026-11-14T18:49:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - https://github.com/oclif/oclif/blob/main/CHANGELOG.md
  - https://github.com/oclif/core/blob/main/CHANGELOG.md
priority: low
type: chore
ordinal: 265001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI usa oclif 4 / @oclif/core 4.13.2 y el resto de la familia en su versión mayor anterior. La 4.13.2 no tiene la corrección de seguridad de PowerShell de @oclif/core 4.13.4.

Evidencia: instaladas oclif 4.23.29, @oclif/core 4.13.2, plugin-help 6.2.55, plugin-plugins 5.4.86, plugin-autocomplete 3.2.54, @oclif/test 4.1.21, eslint-config-oclif 6.0.179. Últimas: 6.0.15, 5.1.12, 7.0.7, 7.0.16, 4.0.6, 5.0.3, 7.1.10. Cambios incompatibles según los CHANGELOG: Node >= 22 (core 5, oclif 5) y fin del soporte de legacy plugins (oclif 6, no usamos ninguno).

Hecho cuando: el CLI compila, pasa sus tests y empaqueta con la familia oclif actual, y `engines` declara Node >= 22.

Supervisada: cambia `packages/cli/package.json` y `packages/cli/pnpm-lock.yaml`, que ningún carril del despachador puede escribir.

Test command: pnpm cli:test

Files to touch:
- packages/cli/package.json
- packages/cli/pnpm-lock.yaml
- packages/cli/eslint.config.mjs
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Dependencias en su versión mayor actual: oclif ^6, @oclif/core ^5, @oclif/plugin-help ^7, @oclif/plugin-plugins ^7, @oclif/plugin-autocomplete ^4, @oclif/test ^5, eslint-config-oclif ^7
- [ ] #2 engines.node de packages/cli/package.json declara >=22.0.0
- [ ] #3 pnpm cli:build y pnpm cli:test pasan
- [ ] #4 El prepack (oclif manifest y oclif readme --multi) genera el manifiesto y el README sin errores
- [ ] #5 El binario empaquetado ejecuta catalyst --help y un catalyst generate de prueba
- [ ] #6 La nota de la versión del CLI avisa del cambio incompatible: Node >= 22
- [ ] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
