---
id: T-495
title: Quitar la pantalla de administración de vistas de tabla y su API de lectura
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-14T12:04:35Z'
updated_date: '2026-12-14T15:14:39Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-11
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/855
  - https://github.com/aurorajs-ai/docs/pull/43
priority: medium
type: chore
ordinal: 368001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de administración de vistas de tabla (`/tools/table-view`) solo lee, no permite actuar y está fuera del menú. Su API generada de lectura no filtra por cuenta: quien tiene `tools.tableView.get` lee las vistas personales de todas las cuentas, contra BR-TOOLS-TABLE-VIEW-001.
Evidencia: `toolsPaginateTableViews` solo pide `@Auth('tools.tableView.get')` y no recibe la cuenta; el propietario lo comprobó en la app el 2026-12-14. Los permisos `tools.tableView.create/update/upsert/delete` del seed no protegen nada: las escrituras generadas ya están excluidas.
Hecho cuando: el YAML excluye las lecturas generadas en las capas api y ui (no app, que usan las operaciones del propietario), la pantalla y su ruta desaparecen y el seed solo conserva `tools.tableView.share`.

Test command: pnpm --filter aurora-back test src/@app/tools/table-view/

Files to touch:
- blueprint/tools/table-view.module.yaml
- packages/cli/src/templates/backend/module-definitions/tools/table-view.module.yaml
- backend/src/@api/tools/table-view/
- backend/src/@app/tools/tools.seed.ts
- packages/cli/src/templates/backend/packages/tools/
- frontend/src/app/domains/admin/apps/tools/
- backend/.claude/skills/catalyst-tools/SKILL.md
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El YAML de table-view (blueprint y plantilla del CLI) excluye get, find, findById y paginate en las capas api y ui, y count, max, min y sum en la capa api
- [x] #2 La API ya no expone las lecturas generadas de ToolsTableView y la ruta /tools/table-view no existe
- [x] #3 Las cinco operaciones del propietario siguen funcionando: sus tests pasan
- [x] #4 El seed de tools (repo y plantilla) solo conserva tools.tableView.share en el bloque de tableView
- [x] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (2026-12-14), rama task/T-495:
#1 blueprint/tools/table-view.module.yaml:108-145 y su copia en packages/cli/src/templates (excludedOperations por capa; nunca app).
#2 e2e table-view.e2e-spec.ts: 8 campos GraphQL dan «Cannot query field» y 8 rutas REST dan 404 «Cannot POST» (36/36 verde); tools.routes.ts sin ruta table-view.
#3 125/125 tests unitarios de src/@app/tools/table-view y e2e de operaciones del propietario en verde; revisión de seguridad sin hallazgos.
#4 tools.seed.ts (repo y plantilla) solo con tools.tableView.share; tools.seed.spec.ts lo comprueba. Migración 0006 probada en e2e con ROLLBACK.
#5 Procesos: blueprint/tools/processes.yaml no menciona las vistas — sin cambios. Reglas: BR-TOOLS-TABLE-VIEW-001 mantiene; br:validate 0 errores — sin cambios.
#6 pendiente: catalyst-docs-from-spec tras la fusión (toca packages/cli y .claude).
#7 El manual de tools no tiene capítulo de table-view — sin cambios.
Verificación: conformidad con la spec, /security-review sin hallazgos, judgment-day (dos jueces) APPROVED, /code-review high sin hallazgos.
Fallos previos no causados por la rama: aurora-drizzle-schema.spec.ts y aurora-field-schemas.spec.ts (conteos) fallan igual con el código de origin/main.

## Registro de ejecución

- **Modo:** supervisada — se trabajó en sesión con el propietario (decisiones de alcance y migración en el chat)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #855

AC #6: documentación técnica actualizada — https://github.com/aurorajs-ai/docs/pull/43 (concepts/backend/table-views, EN y ES; pnpm build y pnpm check:links en verde).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-14T15:14:39Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
