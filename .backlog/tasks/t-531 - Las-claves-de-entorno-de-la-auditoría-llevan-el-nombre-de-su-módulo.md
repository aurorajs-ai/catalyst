---
id: T-531
title: Las claves de entorno de la auditoría llevan el nombre de su módulo
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-26T16:58:33Z'
updated_date: '2026-12-26T17:40:47Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:auditing
milestone: m-35
dependencies: []
references:
  - T-459
  - T-460
  - https://github.com/aurorajs-ai/catalyst/pull/35
priority: medium
type: enhancement
ordinal: 403001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `AUDITING_ENABLED` parece el interruptor de toda la auditoría, pero solo desactiva el registro de cambios de datos. `HTTP_MONITORING_ENABLED` no indica que pertenece a la auditoría. Quien configura un entorno puede creer que ha desactivado los dos registros.

Evidencia: el monitor HTTP solo lee `HTTP_MONITORING_ENABLED` (`backend/src/@bridges/providers/auditing-http-monitor.bridge.ts:11`), así que con `AUDITING_ENABLED=false` las llamadas HTTP se registran igual.

Decisión del propietario (2026-12-26): `AUDITING_ENABLED` pasa a `AUDITING_DATA_CHANGE_ENABLED` y `HTTP_MONITORING_ENABLED` pasa a `AUDITING_HTTP_COMMUNICATION_ENABLED`, los nombres de los dos módulos de `auditing`. Se descarta `AUDITING_DATABASE_ENABLED`: los dos registros se guardan en la base de datos.

Riesgo: la clave ausente activa el registro, y `catalyst upgrade` añade las claves nuevas con `true` al `.env` local. Un entorno que conserve la clave antigua con `false` vuelve a registrar sin ningún error. Las claves ya están publicadas en el CLI, así que el cambio exige versión mayor.

Hecho cuando: el backend solo lee las claves nuevas y el CHANGELOG del CLI explica cómo migrar cada entorno.

Test command: pnpm --filter aurora-back test src/@bridges/auditing/ src/@bridges/providers/auditing

Files to touch:
- backend/src/@bridges/auditing/
- backend/src/@bridges/providers/auditing-data-change-writer.bridge.ts
- backend/src/@bridges/providers/auditing-http-monitor.bridge.ts
- backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts
- backend/src/@app/auditing/http-communication/shared/services/auditing-http-communication-retention.service.ts
- backend/test/acceptance/auditing/
- backend/.claude/skills/catalyst-tools/SKILL.md
- .claude/skills/REGISTRY.md
- blueprint/packages/tools.yaml
- blueprint/auditing/
- blueprint/business-rules-index.json
- docs/business-rules/INDEX.md
- openspec/specs/auditing-http-communication/spec.md
- openspec/specs/data-change-audit-log/spec.md
- packages/cli/CHANGELOG.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El backend lee AUDITING_DATA_CHANGE_ENABLED y AUDITING_HTTP_COMMUNICATION_ENABLED una vez al arrancar, con el comportamiento actual: ausente o true registra, false desactiva con un aviso en el log, y otro valor aborta el arranque con un error que nombra la clave nueva
- [x] #2 Los nombres AUDITING_ENABLED y HTTP_MONITORING_ENABLED no aparecen en código, tests, plantillas del CLI, reglas, especificaciones ni skills, y el backend no los lee como alias; solo quedan en el CHANGELOG y en los cambios archivados
- [x] #3 El manifiesto del paquete tools declara las dos claves nuevas con el valor true en lugar de las antiguas
- [x] #4 El CHANGELOG del CLI tiene una entrada BREAKING que indica renombrar las dos claves en el .env de cada entorno, con su valor, en el mismo despliegue, y avisa de que una clave antigua con false deja de tener efecto
- [x] #5 Procesos y reglas de negocio de auditing revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Manual de auditing revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (PR #35):

- #1: `auditing-data-change-enabled.function.ts:8`, `auditing-http-communication-enabled.function.ts:8` y los dos proveedores (`:15`). 82 pruebas de la tarea y 66 de aceptación en verde.
- #2: la búsqueda de los nombres antiguos solo encuentra el CHANGELOG, los cambios archivados y las tareas T-459, T-460 y T-531 del tablero.
- #3: `blueprint/packages/tools.yaml:5-6` y sus copias en el CLI.
- #4: primera entrada de `[Unreleased]` en `packages/cli/CHANGELOG.md`.
- #5: procesos sin cambios (auditing no tiene `processes.yaml`); reglas actualizadas en su sitio: BR-AUDITING-DATA-CHANGE-004, BR-AUDITING-DATA-CHANGE-005, BR-AUDITING-HTTP-COMMUNICATION-005.
- #6: documentación actualizada en el PR #70 del repositorio de docs. Se fusiona con la próxima versión mayor del CLI.
- #7: manual sin cambios. Ningún capítulo cita las variables y no cambia ninguna pantalla.

Cambio OpenSpec: `2026-12-26-rename-auditing-env-switches`, archivado en el mismo PR. `/business-rules:promote`: sin cambios.

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #35
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-26T17:40:47Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
