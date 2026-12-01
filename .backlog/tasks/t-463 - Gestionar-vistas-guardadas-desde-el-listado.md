---
id: T-463
title: Gestionar vistas guardadas desde el listado
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-28T09:13:04Z'
updated_date: '2026-12-01T23:26:21Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-11
dependencies:
  - T-461
  - T-255
  - T-462
priority: high
type: feature
ordinal: 337001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el usuario no puede guardar, elegir, compartir ni gestionar configuraciones de un listado.
Evidencia: diseño de referencia de la exploración del 2026-11-27 (capturas: selector «Mis vistas» / «Del equipo», «Guardar vista actual…», «Guardar cambios en la vista», confirmación de eliminar); hoy el listado no tiene selector de vistas.
Hecho cuando: cada listado generado ofrece el gestor de vistas sobre el backend de `tools/table-view` y aplica la vista elegida al estado de trabajo de la URL.

Allowed new artifacts: componente gestor de vistas en `@aurora/components/data-table/` emitido en la plantilla del listado; puerto `DataTableViewsStore` con su adaptador de `tools` y el adaptador por defecto del scaffold (consentido el 2026-12-01).

Test command: pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/
- frontend/src/@aurora/components/data-table/
- frontend/src/@aurora/composables/
- frontend/src/app/domains/admin/apps/
- frontend/.claude/skills/catalyst-data-table-management/
- backend/src/@app/tools/table-view/
- backend/src/@api/tools/table-view/
- blueprint/tools/table-view.module.yaml
- blueprint/packages/tools.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Junto a la búsqueda, un selector muestra los grupos «Mis vistas» y «Del equipo», con la vista activa marcada y «Vista predeterminada» en «Mis vistas»
- [ ] #2 «Guardar vista actual…» pide el nombre, muestra un resumen del contenido y ofrece «Compartir con el equipo» solo a quien tiene el permiso global
- [ ] #3 El diálogo muestra un selector de tenant solo si el propietario tiene varios tenants directos
- [ ] #4 «Guardar cambios en la vista» abre el mismo diálogo con los datos de la vista, y el selector marca los cambios sin guardar
- [ ] #5 Eliminar pide confirmación y, en una vista compartida, avisa de que los demás usuarios dejarán de verla
- [ ] #6 Editar y eliminar solo aparecen al propietario, o a iam.sudo en vistas compartidas ajenas
- [ ] #7 Elegir una vista aplica sus filtros, columnas y ordenación al estado de trabajo de la URL sin tocar búsqueda ni página
- [ ] #8 Una vista con columnas o filtros que ya no son válidos pasa por el analizador: se descarta el filtro y se avisa al usuario
- [ ] #9 La skill de tablas documenta el gestor de vistas
- [ ] #10 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #11 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #12 Revisión visual hecha por una persona
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-01T19:35:04Z

---

Exploración del 2026-12-01, decisiones del propietario: (1) puerto `DataTableViewsStore` consentido; (2) la «Vista predeterminada» es virtual e inmutable; la fila `isDefault` es el estado de tabla de la cuenta; (3) la vista activa forma parte del estado de la tabla: `view=<id>` en la URL y en la fila `isDefault` del servidor (alcance ampliado al backend, consentido); (4) búsqueda, ordenación, página y filtro manual solo duran la sesión (`sessionStorage`; revisa T-461 D7). Cambio OpenSpec: `add-table-views-manager`.

---

created: 2026-12-01T23:26:17Z

---

Revisión visual (2026-12-02): el propietario probó el gestor en el piloto `iam/tag` y en los listados `tools/procedure` y `tools/migration` con `pnpm dev` del worktree. Ajustes pedidos y aplicados: diálogo «Guardar vista» según maqueta, botón y menú según maqueta, iconos por tipo de vista, título más grande, resaltado de fila completa. Decisión nueva del propietario: los cambios de columnas duran solo la sesión; se elimina el camino de servidor que guardaba columnas (`toolsSaveDefaultColumnsTableView`, `TableViewLayoutToolsStore`). Resultado final: aprobado.

---

created: 2026-12-01T23:26:21Z

---

Corrección al comentario #2: la revisión visual confirmada por el propietario cubre el piloto `iam/tag`; no consta que revisara `tools/procedure` ni `tools/migration`.

---
<!-- COMMENTS:END -->
