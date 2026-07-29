## Context

Aurora ya tiene la mitad del trabajo hecho:

- `@aurora/components/data-table/types.ts` declara `ColumnRelation` y `DataTableColumnDef.relation`.
- `@aurora/components/data-table/lib/get-relation-includes.ts` deriva el árbol de includes Sequelize de un array de columnas.
- `@aurora/components/data-table/lib/nested-column.ts` traduce dot-paths a `$assoc.col$` (where) y `[a, b, dir]` (order).
- `buildSearchWhere` y `buildFilterWhere` usan el translator automáticamente.
- `<mod>.graphql.ts.eta` (codegen CLI) ya emite `boundedContext { id name ... }` por cada many-to-one — el GraphQL query trae los nested fields.

Lo único que falta es la pieza que conecta todo: que el codegen del CLI **emita las columnas FK** en `<mod>.columns.ts.eta` y **wire el `include` en el `paginate()`** del list-component. Hoy el dev hace ambas cosas manualmente con `.origin` review.

Un ejemplo manual ya validado en producción está en `aurora-catalyst/frontend/src/app/domains/admin/bounded-contexts/iam/permission/permission.columns.ts` con la columna `boundedContext.name` añadida + `getRelationIncludes` wirado en el list-component. Esta SPEC convierte ese patrón en codegen.

## Goals / Non-Goals

**Goals:**

- Listas generadas muestran nombres de las entidades relacionadas FK por defecto.
- Búsqueda general (top input) busca en el `name` de las relaciones FK además de los campos propios.
- Filtro per-column funciona en columnas FK.
- Sort por columna FK funciona (Sequelize order entry `[assoc, col, dir]` ya soportado por `toSequelizeOrderEntry`).
- Cero código manual: el dev declara FK en YAML; el codegen genera la columna y el wiring.

**Non-Goals:**

- `front.displayField` per-aggregate o `widget.label` per-property — aplazado a SPEC posterior.
- Composite labels (`'{code} - {name}'`) — `name` hardcoded como en SPEC-16.
- Tokenización en `buildSearchWhere` — semántica single-string conserva.
- Form `<rel>AsOptions` y `<rel>ItemToString` — sin cambios; deferred desde SPEC-16.
- Many-to-many en list columns — pivot table no se muestra como columna en el padre (su gestión es vía form widget grid-select-multiple-elements).
- Cambios en `<mod>.list-config.ts.eta` o `<mod>.graphql.ts.eta` — el GraphQL fields ya incluye nested para many-to-one.

## Decisions

### Decisión 1: Codegen reemplaza la columna FK_id con la columna nested `<rel>.name`

Hoy el `columns.ts.eta` filtra `property.type !== 'id'`, por lo que la propiedad `<rel>Id` (que tiene `type: id` aunque sea una FK) NUNCA aparece como columna. La SPEC NO cambia ese filtro — sigue oculta.

LO QUE AÑADE: una columna NUEVA `<rel>.name` cuando el aggregate property es many-to-one (`relationship.type === 'many-to-one'`).

```typescript
{
  accessorKey: '<targetCamel>.name',
  id: '<targetCamel>.name',
  relation: { association: '<targetCamel>' },
  label: () => translator?.translate('<bcKebab>.<modKebab>.<TargetPascal>') ?? '<TargetPascal>',
  sortable: true,
  searchable: true,
  filterable: true,
  exportable: true,
  cell: (info) => `${info.getValue<string>() ?? ''}`,
}
```

**Rationale**:

- Una sola columna por FK preserva el orden visual y reduce ruido. El UUID raw tampoco aporta nada que el name no comunique.
- `accessorKey` con dot-path: tanstack-table accede automáticamente a `row.original.boundedContext.name`.
- `id` con dot-path: `buildSearchWhere`/`FilterWhere` lo traducen a `$boundedContext.name$` vía `toSequelizeWhereKey`. Sequelize resuelve.
- `relation: { association: '<targetCamel>' }` declara explícitamente la dependencia. `getRelationIncludes(columns)` lo recoge y construye el include tree.
- i18n key del header coincide con la convención manual: `<bcKebab>.<modKebab>.<TargetPascal>` (ej. `iam.permission.BoundedContext`). El dev añade la traducción en su diccionario transloco.

**Alternativas descartadas**:

- _Dos columnas (FK_id + nombre)_: el ID raw no aporta valor, y duplicar columnas degrada la UX.
- _Columna sólo si el dev opta-in via YAML flag_: opt-out es out-of-the-box útil; opt-in fuerza al dev a declarar otra cosa más en cada FK.
- _`<rel>` (sin `.name`)_: ambiguo; tanstack-table no sabe qué campo del objeto mostrar. Dot-path es explícito.

### Decisión 2: Posición de la columna FK = sitio donde declaras el `<rel>Id` en el YAML

Cuando el codegen itera sobre `aggregateProperties`, encuentra `boundedContextId` en su orden declarativo. En lugar de saltar (porque es type:id), emite la columna `boundedContext.name` en su sitio.

Conservar el orden ayuda al dev: las columnas reflejan el YAML de arriba a abajo.

### Decisión 3: List-component wire condicional

```typescript
import { getRelationIncludes } from '@aurora';
// ...
private readonly relationIncludes = getRelationIncludes(this.baseColumns);
// ...
const include = this.relationIncludes.length > 0 ? this.relationIncludes : undefined;
this.list.paginate({
  query: { where, order, offset, limit, include },
  constraint: where ? { where, include } : undefined,
});
```

**Rationale**:

- `getRelationIncludes` devuelve `[]` cuando no hay columnas con `relation`, así que el `include === undefined` se preserva en aggregates sin FKs (compat byte-identical con código pre-SPEC-17).
- El `include` va tanto en `query` como en `constraint` — necesario para que el conteo total respete el filtro nested.
- Se importa SIEMPRE que el aggregate tenga al menos un many-to-one (mismo gate que el codegen de columns).

### Decisión 4: i18n key — convención `<TargetPascal>`

Header del FK column traduce con `<bcKebab>.<modKebab>.<TargetPascal>`. Ej: `iam.permission.BoundedContext`.

Se distingue del FK property (que sería `BoundedContextId` y se usa como label del campo en form). El header de la columna del listado es la entidad referenciada, no su FK.

El dev añade `iam.permission.BoundedContext = "Bounded Context"` (o equivalente) al diccionario transloco. Si no existe, el fallback hardcoded es `<TargetPascal>` ("BoundedContext").

### Decisión 5: Search/sort/filter — sin cambios en la lógica del list-component

`getSearchableColumnIds(this.baseColumns)` ya recoge los ids de las columnas con `searchable: true`, incluyendo dot-paths. `buildSearchWhere(query, this.searchColumns)` los traduce vía `toSequelizeWhereKey`. La búsqueda general en el listado ya cruza columnas FK.

Igual `buildFilterWhere` para filtros per-column. Igual `buildSortOrder` para sort.

**Cero cambios adicionales** en el `fetchData()` del list-component aparte del `include` y la inclusión de `getRelationIncludes`.

## Risks / Trade-offs

**Performance: cada FK añade un JOIN al backend** → Mitigación: cuando un aggregate tenga muchas FKs (5+), el dev puede borrar columnas innecesarias post-regen y aceptar el `.origin` review. Si el problema crece, abrir SPEC con flag opt-out per-property en YAML (`widget.hideInList: true` o similar).

**Aggregate target sin `name`**: la columna mostrará vacío. El dev debe customizar manualmente vía `.origin` review. Esta limitación está documentada en CLAUDE.md (heredada de SPEC-16) y se resuelve cuando se abra la SPEC del `displayField` mechanism.

**Convención del i18n key (`<TargetPascal>`) requiere que el dev añada la traducción**: sin la entrada en transloco, el fallback hardcoded inglés (`'BoundedContext'`) aparece. Documentar.

**Multi-hop relations (FK chain longer than 1)**: hoy NO lo cubrimos; el codegen sólo emite `relation: { association }` con un nivel. Si el dev necesita `account.user.name`, customiza manualmente con `relation: { association: 'account', include: [{ association: 'user' }] }` y el `getRelationIncludes` ya lo soporta. Esa es la salida de escape.

## Migration Plan

1. **Sin cambios en Aurora frontend lib** — todo lo necesario ya existe.
2. **Modificar 2 templates eta** en CLI: `<mod>.columns.ts.eta` y `<mod>-list.component.ts.eta`.
3. **Smoke**: regenerar `iam/permission`, verificar columna `boundedContext.name` con search + filter + sort funcionando.
4. **Limpieza opcional**: borrar el manual override en `aurora-catalyst/frontend/.../permission.columns.ts` y dejar que el codegen lo regenere idéntico.

**Rollback**: git revert de los 2 templates. Aggregates regenerados perderían las columnas FK auto-generadas; volverían al estado pre-SPEC-17 (sin columnas FK). El dev puede mantener su columna manual via `.origin`.

## Open Questions

- ¿La columna FK debe ser `searchable` por defecto? **Decisión**: SÍ — el caso de uso principal del listado es buscar/filtrar. Si el dev no quiere, custom + `.origin`.
- ¿Sort sobre FK column? **Decisión**: SÍ — `buildSortOrder` + `toSequelizeOrderEntry` ya soporta dot-path. Sin coste adicional.
- ¿Y si el `name` del target NO es el campo a mostrar? **Decisión**: aplazar — cuando aparezca el primer caso real, abrir SPEC con `front.displayField` mechanism. Ahora `o.name` es la convención.
