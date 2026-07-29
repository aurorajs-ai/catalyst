## Why

El catálogo de widgets relacionales tiene un hueco entre `select` (dropdown estático, sirve hasta ~20 opciones) y `async-search-select` (combobox con búsqueda server-side, requerido para 1000+ opciones). Para listas de tamaño medio (50–500 opciones, ya cargables en cliente) HOY no hay opción: o eliges `select` y degradas la UX a un dropdown gigante sin filtro, o eliges `async-search-select` y montas un debounce + GraphQL paginate innecesarios.

Además, la convención de prefijos en `@aurora/components/` está a medio migrar: los componentes nuevos (data-table) usan `au-*`, los legacy (`grid-select-*`, `async-select-search`) usan `aurora-*`. Cerrar la migración para los selects de búsqueda ahora deja la convención consistente para esta familia.

## What Changes

- **Nuevo widget** `search-select` (sync): combobox con type-to-filter. Todas las opciones precargadas por el resolver (mismo patrón que `select`). Filter built-in de Spartan `<hlm-combobox>`.
- **Nuevo widget** `multiple-search-select` (sync, multi): variante multi-selección del anterior. FormControl de tipo `string[]`.
- **Nuevo widget** `async-multiple-search-select` (async, multi): variante multi del existente `async-search-select`. FormControl `string[]`.
- **`async-search-select` existente** se extiende para soportar `[multiple]: boolean`. La opción `multi` se activa desde el nuevo widget type. Compatibilidad: el widget single sigue funcionando exactamente igual.
- **BREAKING (componente Aurora)**: rename `aurora-async-select-search` → `au-async-search-select`. La carpeta, clase, selector, stories y barrel export cambian. El partial CLI y el template del form-component actualizan tag e import.
- **NUEVO componente Aurora**: `<au-search-select>` con `[multiple]: boolean` input.
- **JSON schema**: añadir 3 widget types al enum (`aurora-1.4.json`).
- **Empty state i18n**: clave `Aurora.NoResults` resuelta vía transloco en ambos componentes.
- **Touched gotcha**: ambos componentes wirean `(opened)/(closed)` del combobox a un output `touched` para que el host pueda llamar `markAsTouched()`. Aplica a search-select y async-search-select.
- **Convención**: cerrar migración prefix `aurora-*` → `au-*` para la familia de selects con búsqueda. Los `grid-select-*` quedan como SPEC follow-up separada.

## Capabilities

### New Capabilities

(Ninguna nueva — extiende capability existente.)

### Modified Capabilities

- `frontend-module-generator`: añade 3 widget types al dispatch relacional, extiende form-template y resolver para los nuevos tipos, renombra import del componente async, añade computed AsOptions adapter para los 4 search-select.

## Impact

**Aurora frontend lib (`aurora-catalyst/frontend/src/@aurora/components/`)**:
- NUEVO: `search-select/` (component + stories + spec).
- RENAME: `async-select-search/` → `async-search-select/`.
- Extender `AsyncSearchSelectComponent` con `[multiple]: boolean`.
- `index.ts` (barrel) actualiza export.

**Aurora CLI (`aurora-catalyst-cli/`)**:
- `src/generator/domain/widget-type.ts`: 3 constantes nuevas.
- `src/generator/domain/model.ts`: re-export.
- `src/templates/codegen/partials/relationships/`: NUEVOS `search-select.eta`, `multiple-search-select.eta`, `async-multiple-search-select.eta`. RENAME `async-search-select.eta` actualiza el tag emitido.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`: extender RELATIONAL_TYPES, lógica `needsAsOptions`/`needsItemToString`, imports condicionales del componente.
- `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.detail-resolver.ts.eta` y `__module_name__.list-resolver.ts.eta`: añadir pre-load para los 4 search-select.

**Aurora JSON schema (`aurora-json-schema/aurora-1.4.json`)**:
- Añadir `search-select`, `multiple-search-select`, `async-multiple-search-select` al enum `widget.type`.

**Generated code (aurora-catalyst frontend)**:
- Cualquier módulo con `widget.type: async-search-select` regenerado tras esta SPEC tendrá `[FILE OVERWRITE]` en su `*-form.component.ts` (cambio del import + tag emitido). No requiere editar el YAML.

**No incluido (follow-ups separados)**:
- Rename `aurora-grid-select-element` y `aurora-grid-select-multiple-elements` → `au-*` (SPEC posterior).
- Migración a signal forms (la API `[value]/(valueChange)` ya es compatible; cambio de FormGroup a signal forms es transversal y va en otra SPEC).
