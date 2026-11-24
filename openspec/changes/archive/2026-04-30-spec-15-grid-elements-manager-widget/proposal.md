## Why

`widget.type: grid-elements-manager` está canonizado en el `WidgetType` desde
SPEC-09 pero NO se genera. El dispatch en `form-body.eta` lo skippea con
`console.warn` ("deferred to SPEC-10") y el partial Eta legacy es Material
puro, no aplicable al stack Spartan-ng actual.

Tras explorar a fondo el caso real (BoundedContext con N permissions hijos,
cada uno asociado a un único BC), la conclusión es que **no hace falta
nested-writes en el backend** — cada CRUD del child es una mutation
independiente. El widget es básicamente una mini-versión del list-component
del child, embebida en el detail shell del padre y filtrada por la FK al
padre. Reusa toda la infraestructura existente del list-component +
form-component, evitando duplicar código en el host.

El approach final ("C-mixto") usa polimorfismo en el list-component y un
form-component dedicado para el modo embed. La activación es explícita
mediante `front.embedSupport: true` en el child YAML — fail-fast, sin
auto-cascade, sin pre-resolución cross-YAML compleja.

## What Changes

- **BREAKING (template-internal, opt-in)**: módulos con `front.embedSupport: true` ganan
  artefactos nuevos (`-form-embed.component.ts`, columns embed factory, list mode polimórfico).
  Módulos sin el flag generan IDÉNTICO output que hoy. Cero regresión por
  defecto.
- **`front.embedSupport: true` (NEW)** en el YAML del child habilita la
  generación de mode embed para ese módulo. Sin flag, el codegen NO emite
  artefactos embed.
- **Validación fail-fast**: si un padre declara `widget.type: grid-elements-manager`
  apuntando a un target sin `embedSupport: true`, el regen del padre falla
  con error claro pidiendo al dev añadir el flag al child.
- **Partial nuevo `grid-elements-manager.eta`** que emite
  `<au-{child}-list mode="embed" [parentFilter]="..." [parentDefaults]="...">`
  en el detail shell del padre, dentro de `@if (mode() === 'edit')`.
- **List-component polimórfico** cuando `embedSupport: true`:
  inputs `mode`, `parentFilter`, `parentDefaults`. En mode embed: sin
  header/breadcrumb, "+New" abre dialog, parentFilter persistente.
- **Form-embed component (NEW template)**: variante del form sin el campo
  del FK al padre. La FK se inyecta programáticamente en `submit()` con
  `parentValue()`. Sin imports de `<rel>Options` / `ItemToString` para ese
  FK.
- **Dos columns factories** cuando `embedSupport: true`:
  `get{Module}StandaloneColumns` (incluye FK al padre como columna) y
  `get{Module}EmbedColumns` (la excluye — todos los rows tienen el mismo
  valor).
- **Resolución cruzada de schemas**: el codegen del padre carga el YAML del
  child para identificar la FK al padre (la propiedad cuyo
  `relationship.type === 'many-to-one'` apunta al padre).
- **Layout via SPEC-12**: el widget respeta `widget.tab` (va en el tab
  declarado) o se renderiza inline tras el card del form principal.
- **Visibilidad condicional**: `@if (mode() === 'edit')`. En `new` no
  aparece — el padre aún no tiene id, no hay con qué asociar.
- **Restricción dialog-en-dialog**: si el padre tiene
  `front.detailMode: dialog` y declara grid-elements-manager, el codegen
  emite warning y omite el widget (coherente con SPEC-12 tabs+dialog y
  SPEC-09 deferrals).
- **Limpieza**: borrar el componente runtime
  `aurora-catalyst/frontend/src/@aurora/components/grid-elements-manager/`
  (huérfano tras esta SPEC) y el partial legacy
  `partials/relationships/grid-elements-manager-web-component.eta`.
- **JSON schema**: `aurora-json-schema/aurora-1.4.json` añade
  `front.embedSupport: { type: boolean }`.

## Capabilities

### New Capabilities
<!-- None — frontend-module-generator already covers the surface this SPEC extends. -->

### Modified Capabilities

- `frontend-module-generator`: extiende la generación con un flag opt-in
  (`front.embedSupport`) que activa: form-embed component, columns con dos
  factories, list-component con mode polimórfico, dispatch del widget
  grid-elements-manager en el detail shell, validación cross-YAML y
  resolución de FK.

## Impact

- **Templates afectados (CLI)**:
  - `src/templates/codegen/partials/relationships/grid-elements-manager.eta`
    (NUEVO, sustituye al legacy Material)
  - `src/templates/codegen/partials/relationships/grid-elements-manager-web-component.eta`
    (BORRAR, legacy Material)
  - `src/templates/codegen/partials/form/form-body.eta` — quitar el
    skip+warning del widget; el dispatch sale del form (va al shell)
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`
    — emitir el widget en mode edit con el partial nuevo
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`
    — extender con mode polimórfico cuando `embedSupport: true`
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`
    (NUEVO)
  - `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`
    — extender con dos factories cuando `embedSupport: true`
- **Generator code (CLI)**:
  - `src/generator/domain/model.ts` — añadir `embedSupport?: boolean` al
    `front` interface.
  - `src/generator/domain/schema-loader.ts` — helper para cargar el YAML
    del child y resolver la FK al padre.
  - `src/generator/handlers/front.handler.ts` — validación fail-fast
    cuando el padre apunta a target sin `embedSupport`.
  - `src/generator/domain/widget-type.ts` — `WidgetType.GRID_ELEMENTS_MANAGER`
    se mantiene (ya está canonizado).
- **JSON schema**: `aurora-json-schema/aurora-1.4.json` añade
  `front.embedSupport`.
- **Aurora runtime (NOT generated)**: borrar
  `src/@aurora/components/grid-elements-manager/` (5 archivos huérfanos).
  Cero código a añadir — el widget reusa el list-component generado.
- **YAMLs en `aurora-catalyst/blueprint/`**: sin cambios obligatorios. Solo
  YAMLs que opten in con `embedSupport: true` cambian. El YAML de `iam/permission`
  necesitará el flag para que el `iam/bounded-context.permissions` widget
  pueda generarse.
- **Translations**: el card del widget en el detail shell usa una key
  derivada del aggregate name plural del child
  (`<bcKebab>.<childModKebab>.<childAggregatePascal>s` o equivalente). El
  developer rellena la traducción.
- **Downstream**: SPEC-10 (nested-writes en core-back) **deja de ser
  bloqueante** para grid-elements-manager. La SPEC-10 sigue siendo útil
  para casos transaccionales más estrictos pero ya no bloquea este widget.
- **Cero runtime breakage** para módulos sin `embedSupport: true`.
