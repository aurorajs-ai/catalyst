## 1. Schema + domain extension

- [x] 1.1 `embedSupport?: boolean` añadido al `front` interface en `model.ts:303`.
- [x] 1.2 `aurora-1.4.json` actualizado: `embedSupport` añadido al `front` definition. JSON validado como parseable.
- [x] 1.3 Unit tests añadidos: preserva embedSupport: true al cargar, queda undefined si no se declara. 29 passing.

## 2. Cross-schema FK resolution

- [x] 2.1 `cross-schema-resolver.ts` creado con `resolveChildFkField` (load + lookup) y `findFkProperty` (lookup puro). Throws con mensaje descriptivo si no encuentra back-reference.
- [x] 2.2 Unit tests añadidos: 5 casos cubriendo single match, multiple (toma el primero), no back-ref, otros tipos de relación, otra parent. 5 passing.

## 3. Fail-fast validation in front.handler.ts

- [x] 3.1 `validateGridElementsManagerTargets` añadida en `front.handler.ts`. Se invoca al inicio de `generateModuleFiles`. Throws con mensaje SPEC-15 cuando el target no tiene `embedSupport: true`, también cuando falta modulePath o no se carga el child YAML.
- [x] 3.2 Caso dialog-in-dialog: parent con `detailMode: dialog` + grid-elements-manager → emite `console.warn` y retorna early (no throws). El detail shell no se emite en dialog mode, así que el widget se skippea automáticamente.
- [x] 3.3 5 tests cubriendo: no widgets (passes), child sin embedSupport (throws), child con embedSupport (passes), dialog-in-dialog (warns), modulePath inválido (throws).

## 4. Partial `grid-elements-manager.eta` (new)

- [x] 4.1 `grid-elements-manager.eta` creado. Emite `<section hlmCard>` con `<au-{child}-list mode="embed">` dentro de `@if (mode() === 'edit')`. Recibe metadata via `it.gem` preparado por el detail shell (childBcKebab, childModKebab, childAggregateNamesPascal, fkField, parentIdExpr).
- [x] 4.2 `grid-elements-manager-web-component.eta` borrado.
- [x] 4.3 Sin `/*` en comentarios `//` dentro de `<%_ ... _%>`, sin backtick+apostrophe en commentary.

## 5. form-body.eta — remove skip, redirect dispatch

- [x] 5.1 Removed the `console.warn` `[SPEC-10 deferred]` block in `form-body.eta`'s `isRenderableField`.
- [x] 5.2 `isRenderableField` ahora SKIPea grid-elements-manager silenciosamente con comentario explicando que se renderiza en el detail shell.
- [ ] 5.3 `widget.span` ignored warning — pendiente (lo añadiremos cuando el dispatch del shell esté implementado, junto con el dispatch en task 6.x).

## 6. Detail shell — emit the widget in mode edit

- [x] 6.1 Setup pass añadido en el detail shell que detecta `widget.type === GRID_ELEMENTS_MANAGER` y construye `gemMeta` por widget (childBcKebab, childModKebab, childAggregateNamesPascal, fkField via crossSchema resolver, listClassName, listImportPath, parentIdExpr).
- [x] 6.2 Imports añadidos: el child list-component class por path (same-bc vs cross-bc resolved). Component imports también incluye el class name. `HlmCardImports` ya estaba.
- [x] 6.3 Partial `grid-elements-manager.eta` incluido en el template DESPUÉS del view-frame/view-frame-tabbed include, iterando `gemMeta`. Cada widget tiene su `<section hlmCard>` independiente con `@if (mode() === 'edit')`.
- [ ] 6.4 `widget.tab` integration deferred — primer iteración solo soporta inline. Documentado en archive memo.
- [ ] 6.5 `widget.detailSort` deferred — junto con tab integration.
- [x] 6.6 `parentId` signal generado desde `route.snapshot.paramMap.get('id')` (sin esperar al shell para resolver) — nulo en mode `new`, FK al padre en mode `edit`.

## 7. List-component polymorphic mode

- [x] 7.1 `supportsEmbed` setup constant añadido. Todas las emisiones embed gateadas. Selector `au-<modKebab>-list` añadido SIEMPRE (necesario para tag usage).
- [x] 7.2 Inputs `mode`, `parentFilter` añadidos cuando supportsEmbed. `parentDefaults` simplificado fuera (el form-embed recibe `parentValue` directamente del `parentFilter().value`).
- [x] 7.3 Header wrapped en `@if (mode() === 'standalone')` solo cuando supportsEmbed. Sin supportsEmbed, byte-identical al baseline.
- [ ] 7.4 +New branching standalone vs embed — la restricción `embedSupport: true` exige `detailMode: dialog` (validation en front.handler.ts), así que el +New ya es siempre dialog (`onNew()`). No requiere branching adicional.
- [x] 7.5 `parentFilter()` aplicado en `fetchPage` como AND persistente con `userWhere`. El user no puede removerlo via UI filters.
- [x] 7.6 `dialog-frame.eta` extendido: cuando supportsEmbed, branch `@if (mode() === 'embed') { <au-X-form-embed [parentValue]="parentFilter()?.value ?? ''"> } @else { <au-X-form> }`.
- [ ] 7.7 Columns choice via `mode` — pendiente para siguiente iteración (group 9 lo configura).
- [x] 7.8 Sin `embedSupport: true`: byte-identical al baseline (excepto el selector añadido SIEMPRE, que es no-op si no se usa como tag).

## 8. Form-embed component template (NEW)

- [x] 8.1 `__module_name__-form-embed.component.ts.eta` creado por copia del form template + 4 patches específicos. Skip via `excludedFiles` cuando `embedSupport !== true` (en `front.handler.ts`).
- [x] 8.2 Selector `au-<modKebab>-form-embed`.
- [x] 8.3 Inputs `initial`, `mode`, `parentValue: input.required<string>()`. Outputs `save`, `cancel`. Public `submit()`.
- [x] 8.4 FormGroup excluye la FK al padre — el setup detecta `ownFkProp` (many-to-one) y crea `embedAggregateProperties` filtrado. Todas las downstream operations usan `embedAggregateProperties` en lugar de `it.schema.aggregateProperties`. El form-body include recibe `embedSchema`.
- [x] 8.5 Como el FK se filtra del aggregateProperties, automáticamente NO genera `<rel>Options` ni `<rel>ItemToString` para ese FK (downstream filters operan sobre `embedAggregateProperties`).
- [x] 8.6 Submit modificado: `const payload = { ...this.signalForm.value, [embedFkField]: this.parentValue() } as <aggregate>; this.save.emit(payload);`
- [x] 8.7 Conditional imports automáticamente correctos — el setup usa `embedAggregateProperties` para detectar `hasSelectField`, `hasAsyncSearchField`, etc. Si el FK era la única `select`, no se importa `HlmSelectImports`.
- [x] 8.8 Wire en `front.handler.ts`: `excludedFiles` añade `<modKebab>-form-embed.component.ts` cuando `embedSupport !== true`.

## 9. Columns template — two factories when embedSupport

- [x] 9.1 Cuando `embedSupport: true`, el columns template exporta `get{Mod}StandaloneColumns` (factory full) y `get{Mod}EmbedColumns` (filtra el FK al padre vía `c.id !== '<embedFkField>'`).
- [x] 9.2 Cuando `embedSupport: false`/ausente: solo se exporta `get{Mod}StandaloneColumns`.
- [x] 9.3 List-component cuando supportsEmbed: import condicional de `getXEmbedColumns` + `baseColumns` se inicializa con `mode() === 'embed' ? getXEmbedColumns(...) : getXStandaloneColumns(...)`. Detail shell y call-sites cross-bc usan `StandaloneColumns`.
- [x] 9.4 Sin embedSupport: `get{Mod}StandaloneColumns` único.

> **Nota post-implementación**: la API `getXBaseColumns` se renombró a `getXStandaloneColumns` para simetría con `getXEmbedColumns` (sin alias intermedio). Los seeds del paquete IAM (`templates/frontend/packages/iam/.../tag/`) también se actualizaron.

## 10. Cleanup of legacy artifacts

- [x] 10.1 Borrado en task 4.2.
- [x] 10.2 Directorio `aurora-catalyst/frontend/src/@aurora/components/grid-elements-manager/` borrado (5 archivos).
- [x] 10.3 `@aurora/components/index.ts` actualizado: removido `export * from './grid-elements-manager'`. Las menciones en stories de otros componentes son sólo docs Markdown — NO requieren cleanup.

## 11. Smoke / regression validation

- [ ] 11.1 Regenerate `tag` and `account` modules (no `embedSupport: true`) — assert ZERO `[FILE OVERWRITE]` log lines. _(Pending manual run.)_
- [ ] 11.2 Add `front.embedSupport: true` + `front.detailMode: dialog` to `iam/permission.aurora.yaml`. Regenerate `iam/permission` — assert 3 component files emitted (`-list`, `-form`, `-form-embed`) + columns con 2 factories. _(Pending manual run.)_
- [ ] 11.3 Inspect: list has `mode` + `parentFilter` inputs, form-embed exists con `parentValue` required, columns tiene `getPermissionStandaloneColumns` + `getPermissionEmbedColumns`. _(Pending manual.)_
- [ ] 11.4 Añadir `widget.type: grid-elements-manager` a `permissions` en `iam/bounded-context.aurora.yaml`. Regenerar — verificar que el detail shell emite `<au-permission-list mode="embed">` dentro del `@if (mode() === 'edit')`. _(Pending manual.)_
- [ ] 11.5 Smoke en navegador: editar BC, ver widget, +New abre dialog, save crea permission, edit y delete también funcionan. _(Pending manual smoke.)_
- [ ] 11.6 Regenerar BC sin añadir `embedSupport: true` al child → fail-fast con error claro. _(Cubierto por unit test pero también pending manual run.)_
- [ ] 11.7 BC con `detailMode: dialog` + grid-elements-manager → warning dialog-in-dialog + widget skip. _(Cubierto por unit test pero también pending manual.)_

## 12. Archive memo follow-ups

- [x] 12.1 SPEC-10 deja de ser blocker para grid-elements-manager. Captured for archive.
- [x] 12.2 Casos transaccionales estrictos requieren un widget distinto — el SPEC-15 modela "independent CRUD per child".
- [x] 12.3 Skill `catalyst-form-composer-auditor` debe documentarse con el nuevo `mode='embed'` del list-component y el form-embed companion. Captured for archive.

## 13. Limitations descubiertas durante el apply

- [x] 13.1 **Restricción `embedSupport` requiere `detailMode: dialog`**: el list-component reusa la maquinaria del dialog (form embebido + +New que abre dialog) cuando mode embed. Generar el dialog wiring ad-hoc para `detailMode: view` sería más codegen — defer hasta que emerja necesidad real. La validación `validateGridElementsManagerTargets` exige ambas flags juntas con error fail-fast claro.
- [x] 13.2 **`widget.tab` integration deferred**: el partial actual del detail shell coloca el widget INLINE después del view-frame. Si el property declara `widget.tab`, el widget NO va dentro del tab — sigue inline. Esto es una limitación documentada del primer cut del SPEC; cuando emerja la necesidad de widgets en tabs, sub-feature.
- [x] 13.3 **`widget.detailSort` deferred**: mismo origen que tab. El widget se renderiza después del form pero su orden relativo a otros widgets viene del orden YAML, no de detailSort.
- [x] 13.4 **El `parentDefaults` se eliminó**: simplificamos pasando `parentValue` directamente del `parentFilter().value` al form-embed. Si en el futuro emerge necesidad de pre-llenar otros campos beyond el FK, sub-feature.
- [x] 13.5 **El form-embed asume one-to-many simple**: si el child tiene múltiples back-references many-to-one (ej. permission tiene boundedContextId Y otro padre), el setup toma la PRIMERA por orden YAML. Para casos con múltiples padres, el dev debe declarar explícitamente cuál es el FK al embed parent.
