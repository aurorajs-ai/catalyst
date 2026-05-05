## Why

Aurora Catalyst es framework para "cientos de proyectos muy diferentes": cada decisión de arquitectura paga durante años. La capa "cerebro" actual (composables) NO sigue la misma filosofía atómica que la capa visual (spartan-ng/helm): `useDataTable` mezcla sort + pagination + columnFilters + visibility + selection + ordering en un blob único; los `useGraphql*` viven dispersos en `@aurora/modules/graphql/composables/`; `useAggregateShell` vive en `@aurora/lib/`. Cuando se intentó añadir un manager many-to-many con dos tablas paginadas coordinadas, la fricción salió a la luz: replicar todo el state-mgmt boilerplate dos veces, o escribir un nuevo composable monolítico que duplica responsabilidades del existente. Ninguna de las dos opciones produce una arquitectura sostenible para proyectos futuros.

La salida limpia es alinear la capa cerebro con la visual: composables atómicos de responsabilidad única (los "lego bricks") + presets opinados que componen atoms para casos típicos. Un consumer que necesita una composición rara (kanban-table, virtual-list, tree-table, …) elige los atoms; el caso común (server-paginated list) usa el preset.

## What Changes

- **BREAKING** Reorganización física de TODOS los composables: pasan a vivir bajo `frontend/src/@aurora/composables/{atoms,presets}/` con subdominio (`atoms/data-table/`, `atoms/graphql/`, …). Los imports desde el alias `@aurora` siguen resolviendo gracias a los barrels — los consumers no cambian.
- **BREAKING** `useDataTable` se reescribe como **preset binding-layer** que lee señales de los atoms; sus signals internos (sort/pagination/columnFilters/rowSelection) desaparecen. El binding une atom → TanStack table state.
- 9 atoms nuevos en `@aurora/composables/atoms/data-table/`: `useTableSearch`, `useTableSort`, `useTablePagination`, `useTableFilters`, `useTableSelection`, `useTableColumnVisibility`, `useTableColumnOrder`, `useTableExport`, `useTableData`. Cada uno responsabilidad única, sin composición interna.
- 10 atoms en `@aurora/composables/atoms/graphql/`: relocaciones de `useGraphqlPaginate`, `useGraphqlGet`, `useGraphqlFind`, `useGraphqlFindById`, `useGraphqlCreate`, `useGraphqlUpdate`, `useGraphqlDeleteById` + tres nuevos `useGraphqlInsert`, `useGraphqlDeleteByKeys`, `useGraphqlDelete` (necesarios para operaciones contra pivots con bulk-insert/composite-key/where-based delete).
- 3 fetchers nuevos en `@aurora/modules/graphql/fetchers/`: `mutateInsert`, `mutateDeleteByKeys`, `mutateDelete`. Los fetchers se quedan en `modules/graphql/` porque son funciones puras (no composables).
- Presets en `@aurora/composables/presets/`: `useDataTable` (binding atoms ↔ TanStack), `usePaginatedDataTable` (orchestrator server-paginated), `useStaticDataTable` (orchestrator client-side), `useGraphqlList` (move desde modules/graphql/composables/), `useGraphqlDetail` (idem), `useAggregateShell` (move desde lib/), `usePivotMembership` (CRUD sobre pivot), `useRelationshipPivot` (orquestador para manager many-to-many).
- Refactor de `au-table-search` para aceptar input de valor controlado externamente (sustituye su FormControl interno), permitiendo que el host (vía atom) lo resetee programáticamente. Resto de cells presentational (`au-table-pagination`, `au-table-filters`, `au-column-toggle`, `au-table-export`) NO cambian — siguen acoplados al `Table<T>` de TanStack que ya está bound a los atoms vía el preset binding.
- **BREAKING** `grid-select-multiple-elements` se reescribe completamente al patrón **manager many-to-many** (linked outer table siempre visible + dialog de candidatos), descartando el contrato Apply/Cancel actual. Consume `usePaginatedDataTable` para ambas tablas.
- Nuevo componente `grid-pick-dialog` (reutilizable), encapsula `HlmDialog` + `usePaginatedDataTable` + selección persistente cross-page por id + soporte `disabledIds` para filas ya vinculadas. Soporta `multi=true|false` (preparado para reuso futuro desde `grid-select-element`).
- Migración de los 4 list components IAM (`tag-list`, `permission-list`, `bounded-context-list`, `tenant-list`) al preset `usePaginatedDataTable` + `seed()` para preservar resolver prefetch. -25 líneas por archivo.
- Stories y test unitarios ajustados a la nueva arquitectura. Test del `grid-pick-dialog` cubre la selección persistente cross-data y el comportamiento `disabledIds`.

## Capabilities

### New Capabilities
- `data-table-composables`: arquitectura atómica de composables para tablas. Define la separación atom/preset, las responsabilidades de cada atom, el contrato del binding layer (`useDataTable`), y los presets canónicos (`usePaginatedDataTable`, `useStaticDataTable`).

### Modified Capabilities
- `relationship-components`: contrato I/O de `grid-select-multiple-elements` cambia a manager many-to-many. Se añade `grid-pick-dialog` como quinto componente. Se introducen `usePivotMembership` y `useRelationshipPivot` como presets de soporte para el manager.
- `graphql-data-access`: composables `useGraphqlX` reubicados a `@aurora/composables/atoms/graphql/` (atoms simples) y `@aurora/composables/presets/` (`useGraphqlList`, `useGraphqlDetail`). Tres nuevos fetchers y atoms: `mutateInsert`/`useGraphqlInsert`, `mutateDeleteByKeys`/`useGraphqlDeleteByKeys`, `mutateDelete`/`useGraphqlDelete`.

## Business rules affected

None.

## Drive-by fixes (no relacionados con la arquitectura, ejecutados durante verificación)

- `async-multiple-search-select.component.spec.ts`, `multiple-search-select.component.spec.ts`, `search-select.component.spec.ts`: tres tests de `touched output` con bug pre-existente desde commit `22943a9` (`emitted.push()` sin args es no-op JS). Reemplazado por `let emittedCount = 0; emittedCount++` + `expect(emittedCount).toBe(1)`.
- `frontend/src/app/app.spec.ts`: eliminado el test `should render title` (leftover de `ng new` que esperaba "Hello, frontend" en un h1; el componente real `App` es el shell de la app y no contiene ese texto). Se preserva el smoke test `should create the app`.
- `frontend/angular.json`: añadido `options.buildTarget = "frontend:build:prod"` al target `test` para que `ng test` resuelva sin necesidad de pasar `--build-target` explícito (el builder por defecto buscaba la configuración `development` que no existe en este workspace).
- `frontend/src/@aurora/modules/graphql/fetchers/mutate-{create,delete-by-id,update,insert,delete-by-keys,delete}.ts`: migrado del tipo deprecado `FetchResult<T>` (Apollo Client v4) a `ApolloLink.Result<T>` — mismo shape, sin warning de deprecación. Los 3 pre-existentes ya traían el tipo deprecado; los 3 nuevos los migré de paso para mantener consistencia.
- `frontend/src/@aurora/lib/list-container-class.ts`: nuevo helper compartido que centraliza el class-string de los list components (`'standalone'` con padding de página vs `'embed'` sin padding horizontal). Adoptado por los 4 list components IAM; el handoff CLI lo incluye como patrón a emitir.

Estos cambios cierran la suite a 124/124 verde y eliminan los warnings de tipo deprecado.

## Impact

- **Estructura nueva**: `frontend/src/@aurora/composables/{atoms,presets}/index.ts` + 19 atoms + 8 presets + barrel.
- **Estructura modificada**: `@aurora/components/data-table/` pierde su `composables/use-data-table.ts` (movido a presets); `@aurora/modules/graphql/composables/` se vacía (todo movido a `@aurora/composables/`); `@aurora/lib/use-aggregate-shell.ts` movido a presets.
- **Componentes reescritos**: `grid-select-multiple-elements/grid-select-multiple-elements.component.ts` (manager). Nuevo `grid-pick-dialog/`.
- **Componentes refactorizados**: `data-table/components/table-search.component.ts` (input controlado).
- **Consumers migrados** (4): IAM list components.
- **Sin runtime breaks visibles**: gracias a los barrels, los `import { ... } from '@aurora'` actuales siguen funcionando. Solo cambian internos.
- **Adyacente fuera de scope** (proposal hermana en `aurora-catalyst-cli`):
  - Plantilla del generador de `*-list.component.ts` (`list.eta` o equivalente) — actualizar para emitir el patrón `usePaginatedDataTable + seed()`. Sin esto, regenerar un módulo revierte la migración manual de los list components. Documentado y aceptado como deuda transitoria.
  - Propiedad `widget.tab` en YAML schema (no relacionada con esta arquitectura, pero mismo paquete CLI).
  - Dispatch en `form-body.eta` para los nuevos `webComponent.types`.
  - Skill `catalyst-form-composer-auditor` actualizada para reconocer la nueva forma del manager.
  - El `design.md` deja un bloque ready-to-paste para invocar `/opsx:explore` desde el repo del CLI con todo el contexto necesario.
