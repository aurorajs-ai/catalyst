# Proposal: complete-m2m-dialog-mode-emission

## Why

Una relación many-to-many con pivote (por ejemplo `production-planning/equipment.processes` en el monorepo consumidor) NO funciona hoy de punta a punta a partir del schema: exige parches manuales en varios ficheros generados. Y el trato del widget m2m en `detailMode: dialog` viola el principio schema-first: cuando la property declara `grid-select-multiple-elements` ("GSME", el manager que solo existe en `view` mode), el generador **avisa y omite silenciosamente** el widget, dejando el formulario del diálogo sin ningún campo para editar la relación — sustituye la intención declarada en el YAML por un silencio. A eso se suman huecos transversales:

- **GSME + dialog = drop silencioso**: GSME es un patrón manager que solo se renderiza en la *detail shell* (vista `view`), que no se emite en `dialog`. Hoy el generador avisa y omite; el desarrollador se queda sin UI para la m2m y sin error que lo explique.
- **Columna de listado**: `columns.ts` excluye las relaciones m2m (`allowManyToManyRelationShip: false`), así que el listado nunca muestra la relación; hay que añadir la columna a mano.
- **Seed de permisos del pivote**: `addPivotReferences()` NO llama a `addSeedPermissions()` (sí lo hace `addReferences()` para el módulo padre), así que el módulo pivote se genera sin permisos sembrados.
- **Hooks del repository padre**: los hooks m2m (`createdAggregateHook`/`updatedByIdAggregateHook`) capturan el error de la escritura de pivote y solo hacen `console.error` — devuelven éxito silencioso aunque la pivote no se haya persistido.
- **Ficheros de data-access del pivote en dialog**: `generateModulePivotFiles` emite list-config/detail-config/graphql/resolvers que solo consume el manager GSME (vista `view`); en dialog son *dead code*.
- **Documentación desincronizada**: el `CLAUDE.md` del CLI dice que GSME "está deshabilitado en codegen" y que "los form templates hard-codean `hasGridSelectMultipleField = false`" — ambas afirmaciones son falsas desde `grid-multi-render-as-shell-section` (archivada 2026-05-07): GSME sí se emite (como manager en view mode) y `hasGridSelectMultipleField` ya no existe.

Este change cierra los seis huecos para que `catalyst generate` produzca una m2m con pivote operativa end-to-end, incluyendo `detailMode: dialog`, sin parches manuales y sin sustituir la intención declarada en el YAML.

## What Changes

- **M2M en dialog mode = el widget lo decide el YAML (schema-first).** Los TRES widgets m2m de formulario — `multiple-select`, `multiple-search-select`, `async-multiple-search-select` — funcionan tal cual en AMBOS `detailMode` según lo que declare el YAML, reutilizando el contrato de escritura m2m ya existente (FormControl `<singularName>Ids: string[]`; el repository reconcilia la pivote). Verificado: HOY ya funcionan en `dialog` (ningún gate los excluye por detailMode; el `isDialog` solo afecta a tabs) — el `equipment.processes` del consumidor (`widget.type: multiple-select`, `detailMode: dialog`, fichero `@aurora-catalyst-generated`) es prueba viva. Esta parte es **confirmación en el spec**, no requiere tocar plantillas. GSME sigue siendo exclusivo de `view` mode (manager en la detail shell, intacto). El único cambio de comportamiento: **GSME + `detailMode: 'dialog'` pasa de `warn + skip` a ERROR de generación (fail fast)** con mensaje accionable — GSME requiere `view` mode; alternativas: usar uno de los 3 widgets de selección m2m o cambiar `detailMode`. No se sustituye en silencio la intención declarada.
- **Columna de listado m2m.** `__module_name__.columns.ts.eta` emite, por cada relación m2m, una columna con `accessorFn` que une los `displayField` con `', '`, `id: '<rel>.<displayField>'`, `relation: { association }`, `searchable`/`filterable`/`exportable: true`, **NO `sortable`** (el backend rechaza ordenar por relaciones to-many) y `header` explícito (porque `applySortHeaders` solo genera cabecera para columnas `sortable`).
- **Seed de permisos del pivote (fix quirúrgico).** `addPivotReferences()` pasa a llamar a `codeWriter.addSeedPermissions()`, igual que `addReferences()`.
- **Endurecimiento de los hooks del repository padre.** Los hooks m2m rethrow tras el `console.error`: una escritura de pivote fallida deja de devolver éxito silencioso. La atomicidad transaccional (que un fallo de pivote revierta la escritura del padre) queda como follow-up explícito FUERA DE ALCANCE — ver design D4.
- **Data-access frontend del pivote en dialog.** `generateModulePivotFiles` deja de emitir los ficheros del pivote cuando `detailMode: 'dialog'` (no hay manager GSME que los consuma), eliminando el dead code. En `view` mode se sigue emitiendo como hoy.
- **Documentación.** Se corrige la sección GSME obsoleta del `CLAUDE.md` del CLI, redactada como *present-state invariants* según las convenciones de documentación del propio CLAUDE.md (sin narrativa de migración).

No hay cambios BREAKING para módulos existentes en `view` mode: GSME sigue emitiendo el manager. El único cambio de output en `view` es la nueva columna de listado m2m (aditiva) y, para dialog, la UI que antes no existía.

## Capabilities

### New Capabilities

<!-- Ninguna. Todos los cambios modifican o extienden capacidades existentes. -->

### Modified Capabilities

- `frontend-module-generator`: (a) GSME + `detailMode: dialog` pasa de `warn + skip` a ERROR de generación (fail fast); se confirma en el spec que los 3 widgets m2m de formulario funcionan en ambos detailMode (schema-first); (b) se añade la columna de listado por relación m2m; (c) la emisión de ficheros frontend del pivote se acota a `view` mode.
- `backend-module-generator`: (a) el pivote de una m2m siembra sus permisos CRUD; (b) los hooks m2m del repository padre propagan (rethrow) los fallos de escritura de pivote.

## Impact

- **Frontend — fail-fast GSME+dialog**: `src/generator/handlers/front.handler.ts` (bloque `detailMode === DIALOG` ~305-316: sustituir el `console.warn` de GSME por un `throw new Error('[... ERROR] ...')` accionable, siguiendo el precedente `[SPEC-15 ERROR]` de ~561-573). NINGÚN otro fichero de plantilla necesita tocarse para los 3 widgets m2m de formulario — verificado que ya funcionan en dialog (`form-body.eta::isRenderableField` solo excluye GSME/grid-elements-manager; los gates de `*-form.component.ts.eta` ~88/342 y `*-list.component.ts.eta` `RELATIONAL_TYPES`/`m2mRelationEntries` excluyen solo GSME, nunca los 3 selects; `isDialog` solo afecta a tabs).
- **Frontend — columna m2m**: `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` (rama nueva para `relationship.type === 'many-to-many'`; hoy excluidas vía `allowManyToManyRelationShip: false`). Referencia de la forma exacta: worktree del consumidor `frontend/src/app/domains/admin/apps/production-planning/equipment/equipment.columns.ts` (región AI customizations).
- **Frontend — pivote data-access**: `src/generator/handlers/front.handler.ts::generateModulePivotFiles` (~338-389: no-op cuando `detailMode: dialog`).
- **Backend — seed permisos pivote**: `src/generator/handlers/back.handler.ts::addPivotReferences` (~606-651: añadir `codeWriter.addSeedPermissions()`, precedente en `addReferences` línea 601).
- **Backend — hooks repository**: `src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.repository.ts.eta` (bloques D2 ~120-124 y ~170-174: rethrow tras `console.error`).
- **Docs**: `CLAUDE.md` (líneas ~207 y ~241 de la sección "Frontend module emission").
- **Fuera de alcance** (escrito para que no haya deriva):
  - **Atomicidad transaccional** del par escritura-padre + hook-pivote. `aurora-core-back` expone el primitivo (`db.transaction` + threading vía `repositoryOptions.transaction` en `getConnection`), pero el flujo `create`/`updateById` de la base NO envuelve padre + hook en una transacción. Envolverlo es un cambio en la base repository de core-back con blast radius sobre TODOS los aggregates — follow-up explícito (design D4). El rethrow (en alcance) ya elimina el éxito silencioso.
  - **Flujo batch bespoke** `update-equipments-processes` del consumidor: se RETIRA en el monorepo cuando esto shippee (decisión cerrada del usuario), NO es tarea de este change del CLI.
  - **Subselección anidada m2m**: NO requiere cambio de CLI. Verificado que el template actual excluye relaciones de bloques anidados; los ficheros rotos del consumidor eran generados *stale* de la era jsonb.
  - **Habilitar GSME (patrón manager) en dialog mode**: fuera de alcance por diseño — el manager necesita una detail shell que dialog no emite. La decisión cerrada es fail-fast, no portar el manager a dialog. Si en el futuro se quisiera, sería un change aparte.
