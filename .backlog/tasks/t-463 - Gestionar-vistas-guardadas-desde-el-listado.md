---
id: T-463
title: Gestionar vistas guardadas desde el listado
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-28T09:13:04Z'
updated_date: '2026-12-02T08:48:28Z'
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
- [x] #1 Junto a la búsqueda, un selector muestra los grupos «Mis vistas» y «Del equipo», con la vista activa marcada y «Vista predeterminada» en «Mis vistas»
- [x] #2 «Guardar vista actual…» pide el nombre, muestra un resumen del contenido y ofrece «Compartir con el equipo» solo a quien tiene el permiso global
- [x] #3 El diálogo muestra un selector de tenant solo si el propietario tiene varios tenants directos
- [x] #4 «Guardar cambios en la vista» abre el mismo diálogo con los datos de la vista, y el selector marca los cambios sin guardar
- [x] #5 Eliminar pide confirmación y, en una vista compartida, avisa de que los demás usuarios dejarán de verla
- [x] #6 Editar y eliminar solo aparecen al propietario, o a iam.sudo en vistas compartidas ajenas
- [x] #7 Elegir una vista aplica sus filtros, columnas y ordenación al estado de trabajo de la URL sin tocar búsqueda ni página
- [x] #8 Una vista con columnas o filtros que ya no son válidos pasa por el analizador: se descarta el filtro y se avisa al usuario
- [x] #9 La skill de tablas documenta el gestor de vistas
- [x] #10 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check` — sin cambios; reglas con `/business-rules:check` — actualizados BR-TOOLS-TABLE-VIEW-004 (derogada), BR-TOOLS-TABLE-VIEW-006, BR-TOOLS-TABLE-VIEW-007
- [x] #11 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — actualizada aurorajs-ai/docs#27
- [x] #12 Revisión visual hecha por una persona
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

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #813
<!-- SECTION:NOTES:END -->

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

created: 2026-12-02T00:08:50Z

---

Comprobaciones del grupo 11 (2026-12-02): procesos con `/processes:check` — sin cambios (`processes:validate` y `manual:compile` en verde; el selector de vistas no cambia ningún paso). Reglas con `/business-rules:check` — actualizadas: BR-TOOLS-TABLE-VIEW-004 se deroga y se sustituye por la regla de la fila predeterminada que solo guarda la vista activa y por la regla de fijar la vista activa (pendientes de `/business-rules:promote` tras archivar); BR-TOOLS-TABLE-VIEW-001, -002, -003 y -005 se mantienen (solo cambian punteros «Implementa»); `br:validate` 0 errores, 0 avisos. Suites: backend 8812 tests (tras corregir `aurora-field-schemas.spec.ts`, que ya fallaba en `main` por T-462), frontend 4718/4718, CLI 5393/5393, e2e de table-view 19/19 (falló 1 de 13 ejecuciones justo tras la suite completa; no reproducido). Conformidad con la spec: todos los requisitos y escenarios implementados; hallazgos menores corregidos en 3b3fd970f.

---

created: 2026-12-02T07:55:12Z

---

Cierre de revisión y archivo (2026-12-02). Revisión de seguridad: sin hallazgos explotables. judgment-day (dos jueces + tres re-juicios): APPROVED; corregidos el enlace con una vista ajena que borraba el puntero del destinatario, el listado colgado si fallan las vistas, la marca de modificada tras ocultar y mostrar una columna, el e2e del puntero nulo y la vista propia tras recargar (cbb6c3270, fae59770b, f14c4f390). /code-review high: corregidas la elección hecha antes de que lleguen las vistas, «1 columna visible» y un JSDoc obsoleto; refutados por spec o decisión del propietario: página al elegir vista, columnas en la vuelta a la predeterminada, atrás/adelante y `?view` solo. Cambio archivado en `openspec/changes/archive/2026-12-02-add-table-views-manager/` con specs sincronizadas (8b8e61d1c). `/business-rules:promote`: BR-TOOLS-TABLE-VIEW-004 derogada; nuevas BR-TOOLS-TABLE-VIEW-006 y BR-TOOLS-TABLE-VIEW-007 activas; 002 y 005 repuntadas a 006 (30b234a9e).

---

created: 2026-12-02T08:08:49Z

---

Evidencia de los criterios (2026-12-02), verificador de conformidad con la spec en contexto nuevo + jueces. Componente = `frontend/src/@aurora/components/data-table/components/data-table-views.component.ts`; binding = `frontend/src/@aurora/composables/presets/use-url-working-state.ts`. #1 grupos y predeterminada en «Mis vistas», activa marcada (componente :174-283; spec del componente). #2 nombre obligatorio, resumen de una línea con dirección de ordenación y número de columnas, compartir solo con `tools.tableView.share` (componente :339-407, :545-554). #3 selector de tenant solo con varios tenants directos (componente :374; `CurrentAccountService.tenants`). #4 mismo diálogo relleno y marca de modificada (componente :635-647; `lib/table-view-state.ts`). #5 confirmación y aviso en vista compartida (componente :432-461). #6 editar/eliminar solo propietario o iam.sudo en compartidas ajenas (componente :606-608). #7 elegir una vista aplica filtro, ordenación y columnas sin tocar búsqueda ni página (binding `applyView`; `column-toggle.applyLayout`). #8 filtro inválido descartado con aviso de vista y columnas desconocidas descartadas (binding `notify`/`applyParams`; `applyLayout`). #9 `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` § Saved Views. #10 procesos sin cambios; reglas 004 derogada, 006 y 007 activas (30b234a9e). #11 aurorajs-ai/docs#27. #12 revisión visual del propietario en el piloto `iam/tag` (comentarios #2 y #3). DoD: tests acotados `src/@aurora/**` 2232/2232; Prettier aplicado por los escritores y `hr:lint-barrels` sin violaciones en los ficheros de la rama (6dc421a93; quedan violaciones previas en ficheros que la rama no toca).

---

created: 2026-12-02T08:09:13Z

---

PR abierta: aurorajs-ai/catalyst#813 (rama `task/T-463`). Docs: aurorajs-ai/docs#27.

---

created: 2026-12-02T08:30:29Z

---

Corrección (2026-12-02): el commit 6dc421a93 cambió el import del adaptador `TableViewToolsStore` al barrel `@aurora/components` para callar un aviso de `hr:lint-barrels`. Ese adaptador se registra en la raíz (`aurora-port.providers.ts`), así que el barrel metió todos los componentes en el bundle inicial: el job «Scaffold build check» de la PR #813 falló con 2,00 MB frente al presupuesto de 2 MB (en `main`, 1,68 MB). Revertido (3bc87f6b1) y explicado en un comentario (16f568dab); build local de 1,99 MB a 1,74 MB. El import por `@aurora/components/data-table/services/data-table-views-store` es válido según HR-BARRELS-005 (alias declarado en `frontend/tsconfig.json`): el aviso del lint es un falso positivo, de severidad `informational`. El punto 2 de la DoD queda así: Prettier aplicado; `hr:lint-barrels` sin violaciones bloqueantes.

---

created: 2026-12-02T08:48:28Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
