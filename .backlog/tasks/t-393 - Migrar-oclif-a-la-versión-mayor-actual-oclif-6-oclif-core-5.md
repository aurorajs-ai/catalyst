---
id: T-393
title: Migrar oclif a la versión mayor actual (oclif 6, @oclif/core 5)
status: Done
assignee: []
created_date: '2026-11-12T11:17:00Z'
updated_date: '2026-11-15T08:53:00Z'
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
- [x] #1 Dependencias en su versión mayor actual: oclif ^6, @oclif/core ^5, @oclif/plugin-help ^7, @oclif/plugin-plugins ^7, @oclif/plugin-autocomplete ^4, @oclif/test ^5 (eslint-config-oclif queda en ^6, ver comentario del 2026-11-14)
- [x] #2 engines.node de packages/cli/package.json declara >=22.0.0
- [x] #3 pnpm cli:build y pnpm cli:test pasan
- [x] #4 El prepack (oclif manifest y oclif readme --multi) genera el manifiesto y el README sin errores
- [x] #5 El binario empaquetado ejecuta catalyst --help y un catalyst generate de prueba
- [x] #6 La nota de la versión del CLI avisa del cambio incompatible: Node >= 22
- [x] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Registro de ejecución

- **Modo:** supervisada — cambia packages/cli/package.json y pnpm-lock.yaml, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (decisión de alcance: eslint-config-oclif queda en ^6)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #714
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-14T20:28:00Z

---

2026-11-14 — Decisión del propietario (opción A): eslint-config-oclif queda en ^6 y ESLint en ^9. Motivo medido: eslint-config-oclif 7 depende de eslint-config-xo 0.58, que pide ESLint >=10.4 y TypeScript >=6; con ESLint 10 el lint del CLI pasa de 0 a 1535 errores (reglas de estilo nuevas, 535 corregibles con --fix). La corrección de seguridad está en @oclif/core; eslint-config-oclif es solo de desarrollo. Aplazado sin incidente detrás: salto a eslint-config-oclif ^7 (ESLint 10 + TypeScript 6 + reglas nuevas); punto de entrada: packages/cli/package.json y packages/cli/eslint.config.mjs.

---

created: 2026-11-14T20:37:00Z

---

Evidencia (2026-11-14, rama task/T-393, commit bff7f1e39, PR #714).
#1 package.json: @oclif/core ^5.1.12, plugin-help ^7.0.7, plugin-plugins ^7.0.16, plugin-autocomplete ^4.0.6, oclif ^6.0.15, @oclif/test ^5.0.3; eslint-config-oclif ^6 por decisión del propietario.
#2 engines.node >=22.0.0.
#3 pnpm cli:build código 0; pnpm cli:test código 0, 5164 passing, lint 0 errores y 128 avisos (igual que la línea base).
#4 pnpm --dir packages/cli run prepack código 0: wrote manifest; oclif readme --multi actualiza docs/{autocomplete,help,plugins}.md con los enlaces nuevos.
#5 tarball de pnpm pack instalado con npm en el scratchpad: catalyst --help código 0; catalyst generate back module -n common/lang --no-review código 0 (solo tocó blueprint/common/.locks/back/lang.lock.json, deriva previa de main, restaurado).
#6 CHANGELOG.md [Unreleased] > Changed: BREAKING — the CLI requires Node.js >= 22; también packages/cli/CLAUDE.md.
#7 sin cambios: no existe blueprint/cli (ni processes.yaml ni reglas de negocio de cli).
DoD #2: prettier --check avisa en CHANGELOG.md, CLAUDE.md y docs/*.md también en origin/main; tras formatear ambas versiones, la única diferencia es el texto nuevo. Sin ficheros .ts, no aplica barrels lint.
Puertas: sin código escrito a mano (dependencias, lockfile y documentación), así que no corre judgment-day ni code-review; la superficie de seguridad no cambia.

---

created: 2026-11-15T07:56:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-15T08:53:00Z

---

Aplazado de eslint-config-oclif 7 sustituido por T-403 (2026-11-15): migrar el lint del CLI a oxlint, ya que ESLint 9 no tiene soporte y backend/core-back usan oxlint desde T-174.

---
<!-- COMMENTS:END -->
