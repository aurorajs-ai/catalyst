## Why

Hoy las listas generadas (`<mod>-list.component.ts` + `<mod>.columns.ts`) NO muestran las relaciones FK del aggregate. El usuario ve las columnas propias (`name`, `description`, etc.) pero los `<rel>Id` UUID están ocultos por la regla `property.type !== 'id'`. Resultado: si tienes `permission` con FK a `boundedContext`, en el listado de permissions no ves a qué BC pertenece cada permission. Inutilizable como herramienta de exploración.

La infraestructura ya existe en `@aurora/components/data-table/lib/` (vía SPEC paralela ya cerrada en aurora-catalyst):
- `getRelationIncludes(columns)` deriva el árbol de includes Sequelize.
- `nested-column.ts` traduce dot-paths (`'boundedContext.name'`) a `$assoc.col$` Sequelize.
- `buildSearchWhere`/`buildFilterWhere` usan el translator automáticamente.
- El template `__module_name__.graphql.ts.eta` YA emite `boundedContext { id name ... }` para cada many-to-one.

Lo único que falta: que el codegen del CLI **emita la columna** y **wireea el include** en el list-component. Hoy el dev tiene que hacerlo manual; al regen se genera un `.origin` que el dev tiene que diff-mergear cada vez.

## What Changes

- **Codegen `<mod>.columns.ts`**: para cada propiedad many-to-one con `relationship`, emitir una columna nueva con:
  - `accessorKey` y `id` en dot-notation (`'<rel>.name'`).
  - `relation: { association: '<rel>' }` para que `getRelationIncludes` la pille.
  - Flags estándar: `sortable`, `searchable`, `filterable`, `exportable`.
  - i18n key del header: `<bcKebab>.<modKebab>.<TargetPascal>` (mismo patrón que el manual).
  - Cell genérico: `(info) => \`${info.getValue<string>() ?? ''}\``.
- **Codegen `<mod>-list.component.ts`**: cuando el aggregate tiene FK relations:
  - Import `getRelationIncludes` desde `@aurora`.
  - Field `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`.
  - En el `paginate()` del `fetchData`, pasar `include: this.relationIncludes.length > 0 ? this.relationIncludes : undefined` tanto en `query` como en `constraint`.
- **NO se toca**: `<mod>.list-config.ts.eta` ni `<mod>.graphql.ts.eta` — ya emiten los fields nested para many-to-one.
- **NO se toca**: form's `<rel>AsOptions` ni `<rel>ItemToString` — siguen con `name` hardcoded (deferred desde SPEC-16).

**Asunción universal**: el label del FK column se asume `name`. Aggregates sin `name` o que requieran composite labels (`'{code} - {name}'`) son aplazados a una SPEC posterior cuando aparezca el primer caso real.

## Capabilities

### New Capabilities

(Ninguna nueva.)

### Modified Capabilities

- `frontend-module-generator`: el codegen de `<mod>.columns.ts` añade columnas FK auto-include para each many-to-one relationship. El codegen del list-component wirea `getRelationIncludes` + `include` en `paginate`.

## Impact

**Aurora CLI** (`aurora-catalyst-cli/`):
- `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` — bucle adicional para emitir FK columns.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` — import condicional `getRelationIncludes`, declarar `relationIncludes` field, pasar `include` a `paginate`.

**Aurora frontend lib** (`aurora-catalyst/frontend/src/@aurora/components/data-table/`):
- Sin cambios — la infraestructura ya está (`getRelationIncludes`, `nested-column`, builders extendidos).

**Generated code (aurora-catalyst frontend)**:
- Cualquier módulo con FK many-to-one regenerado tras esta SPEC mostrará una columna nueva por cada FK con el name del target. `[FILE OVERWRITE]` en el `.columns.ts` esperado en primer regen.
- El usuario puede borrar el manual override de `permission.columns.ts` post-SPEC; el codegen lo regenera idéntico al patrón actual.

**No incluido (follow-ups separados)**:
- `front.displayField` / `widget.label` mechanism para composite labels.
- Form `<rel>AsOptions` y `<rel>ItemToString` (siguen con `name` hardcoded).
- Tokenización en `buildSearchWhere` (semántica actual single-string conserva).
- Many-to-many en list columns (no aplica — pivot table no se muestra como columna del padre).
