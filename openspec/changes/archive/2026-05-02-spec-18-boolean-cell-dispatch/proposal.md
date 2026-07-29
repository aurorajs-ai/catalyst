## Why

Hoy las columnas booleanas de las listas generadas (`<mod>.columns.ts`) renderizan el literal de texto `"true"` / `"false"`. El template emite indiscriminadamente `cell: (info) => \`${info.getValue<string>()}\`` para cualquier propiedad no relacional, sin contemplar el `type`. El módulo `iam/tenant` resolvió esto a mano con un componente per-module (`tenant-list-active-cell.component.ts`) — pero eso es duplicación esperando a que cualquier otro módulo declare un boolean (auditing, billing, role activation, etc.). Necesitamos resolverlo en el codegen, no en cada aggregate.

Aprovechamos el cambio para introducir una convención reutilizable en el frontend lib: separar **componentes de visualización de datos** (`cells/`) de **componentes interactivos del table chrome** (`components/`). Esto sienta la base para futuros `DateCell`, `BadgeCell`, `CurrencyCell`, `EnumCell` sin duplicar la decisión arquitectónica cada vez.

## What Changes

- **Nuevo componente compartido `BooleanCell`** (hand-authored, NO generado): `aurora-catalyst/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts`. Genérico `<T>`, usa `injectFlexRenderContext<CellContext<T, boolean>>`. Defaults visuales: `lucideCheck` + `text-emerald-600` (true), `lucideMinus` + `text-muted-foreground/60` (false). Inputs opcionales para override: `trueIcon`, `falseIcon`, `trueClass`, `falseClass`.
- **Nueva carpeta `cells/`** bajo `data-table/` con barrel `cells/index.ts`. Re-export desde `data-table/index.ts`.
- **Convención arquitectónica explícita** en el spec: `cells/` agrupa componentes inyectados vía `flexRenderComponent` cuyo rol es **formatear/visualizar** datos read-only (sin side effects). `components/` queda reservado para **chrome interactivo** (toolbar + selection: `column-toggle`, `sort-button`, `table-pagination`, `table-search`, `table-export`, `table-filters`, `row-selection`, `head-selection`).
- **Codegen `<mod>.columns.ts`**: el template añade una rama nueva — cuando `property.type === it.propertyType.BOOLEAN` (y no es relacional ni ID), emitir `cell: () => flexRenderComponent(BooleanCell)` en lugar del cell genérico de string. El import se añade vía `it.gen.importManager()`.
- **NO se introducen flags nuevos en YAML**: el dispatch es implícito por `property.type === 'boolean'`. Override de colores/iconos por instancia se hace editando el `<mod>.columns.ts` generado (developer acepta `.origin` review en próxima regen — flujo estándar).
- **Migración `iam/tenant`**: regen de `tenant.columns.ts` para usar el `BooleanCell` compartido. Eliminar `tenant-list-active-cell.component.ts`.

## Capabilities

### New Capabilities

(Ninguna nueva.)

### Modified Capabilities

- `frontend-module-generator`: el codegen de `<mod>.columns.ts` añade dispatch por `property.type` para emitir `BooleanCell` en propiedades booleanas. Se documenta también la convención `cells/` vs `components/` como contrato del frontend lib que el codegen consume.

## Impact

**Aurora CLI** (`aurora-catalyst-cli/`):
- `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` — rama nueva para `BOOLEAN`, import condicional de `BooleanCell` vía `importManager`.

**Aurora frontend lib** (`aurora-catalyst/frontend/src/@aurora/components/data-table/`):
- Nuevo: `cells/boolean-cell.component.ts` (hand-authored).
- Nuevo: `cells/index.ts` (barrel).
- Modificado: `data-table/index.ts` — re-export de `cells/`.

**Generated code (aurora-catalyst frontend)**:
- Cualquier módulo con propiedad boolean regenerado tras esta SPEC mostrará el `BooleanCell` en su columna. `[FILE OVERWRITE]` esperado en el `.columns.ts` del primer regen — disparará `.origin` review (mismo patrón que SPEC-08, SPEC-09, SPEC-17).
- `iam/tenant`: tras regen, `tenant.columns.ts` deja de importar `TenantListActiveCell` y pasa a importar `BooleanCell`. Se elimina manualmente `tenant-list-active-cell.component.ts`.
- Módulos sin propiedades boolean: regen byte-idéntica (sin diff).

**No incluido (follow-ups separados)**:
- Otros cell renderers (`DateCell`, `BadgeCell`, `CurrencyCell`, `EnumCell`).
- Override de colores/iconos vía YAML (`widget` style hint o nuevo `front.cell` field).
- Migración de `row-selection` / `head-selection` a `cells/` — descartado: mutan estado de selección, no son formato puro.
