---
id: T-453
title: Los scripts de .claude de las plantillas funcionan sin permiso de ejecución
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-26T13:57:07Z'
updated_date: '2026-11-26T15:00:59Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - https://github.com/syscover/tradichem-pp-aurora/pull/17
priority: medium
type: bug
ordinal: 327001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada proyecto generado o actualizado con `catalyst` recibe `daily-tip.sh` y `status-line.sh` sin bit de ejecución. El hook SessionStart falla con `Permission denied` y la línea de estado no se muestra.

Evidencia: en git las plantillas tienen modo 100755, y el build local (`dist/`) también. El tarball publicado de `@aurorajs.dev/catalyst-cli@5.1.0` los trae con 644: npm solo conserva el bit en los ficheros de `bin`. En tradichem-production-planning, `git log --summary -- .claude/scripts/daily-tip.sh` muestra tres cambios de modo, uno por scaffold o upgrade. Arreglo local del proyecto: syscover/tradichem-pp-aurora#17.

Hecho cuando: los comandos del hook y de la línea de estado invocan el script con `bash`, y un proyecto generado desde el paquete publicado los ejecuta aunque el fichero tenga modo 644.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/monorepo/.claude/settings.json
- packages/cli/src/templates/ai/claude/.claude/settings.json
- .claude/settings.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El hook SessionStart de `packages/cli/src/templates/monorepo/.claude/settings.json` invoca `bash "$CLAUDE_PROJECT_DIR/.claude/scripts/daily-tip.sh"`
- [x] #2 El `statusLine.command` de las plantillas `monorepo` y `ai/claude` invoca `status-line.sh` con `bash`
- [x] #3 El `.claude/settings.json` propio de catalyst aplica el mismo cambio
- [x] #4 Con los dos scripts en modo 644, el hook y la línea de estado se ejecutan sin error en una sesión nueva de Claude Code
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
Evidencia (commit 71a4c8f0c):
- AC1-3: diff de las tres settings.json; JSON válido.
- AC4: con los scripts en modo 644, el comando antiguo da 'Permission denied'; 'bash "$CLAUDE_PROJECT_DIR/.claude/scripts/daily-tip.sh"' y 'bash .claude/scripts/status-line.sh' salen con 0 y sin stderr. Simulado en shell, no en una sesión nueva real de Claude Code.
- DoD1: pnpm --dir packages/cli test → 5227 passing.
- DoD2: Prettier avisa en templates/ai/claude/.claude/settings.json, igual que en origin/main (preexistente).

PR: https://github.com/aurorajs-ai/catalyst/pull/791

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #791
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-26T15:00:59Z

---

PR mergeado: tarea completada.

---

created: 2026-11-26T15:00:59Z

---

rama task/T-453 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
