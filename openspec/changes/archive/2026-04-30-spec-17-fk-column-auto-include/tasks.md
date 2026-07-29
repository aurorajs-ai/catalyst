# Tasks — SPEC-17 FK column auto-include

## 1. Codegen — `__module_name__.columns.ts.eta`

- [x] 1.1 Detectar properties many-to-one (`relationship.type === 'many-to-one'`) en el bucle de columnas.
- [x] 1.2 Por cada FK, emitir entry de columna con dot-path `accessorKey`/`id`, `relation: { association }`, label translation `<bcKebab>.<modKebab>.<TargetPascal>`, flags `sortable/searchable/filterable/exportable: true`, cell genérico.
- [x] 1.3 La columna FK se emite en el sitio que ocupa la propiedad `<rel>Id` en el YAML (preservar orden declarativo).
- [x] 1.4 La regla `property.type !== 'id'` REPLAZADA por dispatch: si many-to-one → FK column; si no es id → normal column; si id sin relation → skip (primary id sigue oculto).
- [x] 1.5 Embed mode: el filter de `getXEmbedColumns` ahora excluye `<embedTargetCamel>.name` (la columna nueva del FK al padre del embed).

## 2. Codegen — `__module_name__-list.component.ts.eta`

- [x] 2.1 Detect `hasManyToOneFk` flag en setup.
- [x] 2.2 Import condicional `getRelationIncludes`.
- [x] 2.3 Field `private readonly relationIncludes = getRelationIncludes(this.baseColumns);` después de `searchColumns`.
- [x] 2.4 `const include = ... ?? undefined` y pasado a `paginate` (rama supportsEmbed y rama estándar).
- [x] 2.5 Sin FK relations → no import, no field, no `include` (byte-identical baseline).

## 2b. Codegen — `__module_name__.resolvers.ts.eta` (sin esto, primer render flickea)

- [x] 2b.1 Detect `hasManyToOneFk` y `ownModPascal` en setup.
- [x] 2b.2 Imports condicionales: `getRelationIncludes` desde `@aurora`, `get<OwnPascal>StandaloneColumns` desde `../<mod>.columns`.
- [x] 2b.3 List resolver (rama hasRelational + rama no-relational): emit `const include = getRelationIncludes(get<OwnPascal>StandaloneColumns())` + `include: include.length > 0 ? include : undefined` en query.
- [x] 2b.4 New y Detail resolvers no necesitan cambios — el detail resolver carga el `item` por id (sin paginate); el new resolver carga sólo options del form.

## 3. CLAUDE.md doc update

- [x] 3.1 Sección "FK column auto-include (SPEC-17)" añadida tras la nota de migración SPEC-09.
- [x] 3.2 Documentado: label hardcoded `name`, override manual via `.origin` review, deferred a futura SPEC con `front.displayField`.
- [x] 3.3 i18n key convention documented.

## 4. Smoke validation (manual)

- [x] 4.1 Manual override borrado.
- [x] 4.2 Columna `boundedContext.name` regenerada byte-equivalente.
- [x] 4.3 Import + field + `include` verificado en `permission-list.component.ts`.
- [x] 4.4 Smoke navegador: lista permissions con BC name, search/filter funcionando.
- [x] 4.5 Pivot table (`permission-role`) también recibe FK columns — emergente pero comportamiento aceptado (admin/debugging útil, coste cero si no se usa).

## 5. Limpieza

- [x] 5.1 Manual override eliminado.
- [x] 5.2 Lockfile actualizado sin warnings.
