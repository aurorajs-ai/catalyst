---
id: T-495
title: Quitar la pantalla de administración de vistas de tabla y su API de lectura
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-14T12:04:35Z'
updated_date: '2026-12-14T12:04:39Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-11
dependencies: []
references:
  - T-462
  - T-463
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
- [ ] #1 El YAML de table-view (blueprint y plantilla del CLI) excluye get, find, findById y paginate en las capas api y ui, y count, max, min y sum en la capa api
- [ ] #2 La API ya no expone las lecturas generadas de ToolsTableView y la ruta /tools/table-view no existe
- [ ] #3 Las cinco operaciones del propietario siguen funcionando: sus tests pasan
- [ ] #4 El seed de tools (repo y plantilla) solo conserva tools.tableView.share en el bloque de tableView
- [ ] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #7 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
