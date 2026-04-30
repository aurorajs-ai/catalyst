# Tasks — SPEC-16 Search-select widgets

## 0. Async refetch flow form → shell (post-apply, design Decisión 9)

- [x] 0.1 Form template: emit `<rel>Search: output<string>()` por relación async (eliminado el método stub `onSearch<Rel>`).
- [x] 0.2 Form-embed template: igual.
- [x] 0.3 Async partials (`async-search-select.eta`, `async-multiple-search-select.eta`): wirean `(searchChange)="<rel>Search.emit($event)"`.
- [x] 0.4 Detail/list shell: handler `on<Rel>Search(query)` (refactorizado más tarde dentro del composable `useAsyncSearchList`).
- [x] 0.5 Frame partials forward del binding.

## 0a. Composable `useAsyncSearchList` (refactor post-0)

Las 8 declaraciones por relación async en el shell se colapsaron en 1 sola vía un composable hand-authored en `@aurora/lib/`.

- [x] 0a.1 NUEVO `aurora-catalyst/frontend/src/@aurora/lib/use-async-search-list.ts` — encapsula `useGraphqlPaginate` + signals (`options`, `query`, `offset`, `hasMore`) + handlers (`onSearch`, `onLoadMore`). Acepta `initial` para sembrar desde resolver.
- [x] 0a.2 Export en `@aurora/lib/index.ts`.
- [x] 0a.3 Detail shell: por relación async, una sola declaración `protected readonly <rel> = useAsyncSearchList<TargetAggregate>({ listConfig, searchColumns, initial })`.
- [x] 0a.4 List shell (dialogNeedsAsyncSearch): mismo patrón.
- [x] 0a.5 Constructor del detail/list: skip `<rel>Options.set(...)` para async (composable se siembra solo).
- [x] 0a.6 Frame partials: cuando `meta.isAsync`, bindings vienen del composable: `[<rel>Options]="<rel>.options()"`, `[<rel>Loading]="<rel>.loading()"`, `(<rel>Search)="<rel>.onSearch($event)"`, `(<rel>LoadMore)="<rel>.onLoadMore()"`.

## 0b. Infinite scroll on combobox dropdown (post-apply, user request)

Sin esto el async-search-select sólo mostraba la primera page. Implementado vía sentinel + `IntersectionObserver`.

- [x] 0b.1 Wrappers async (single + multi): output nuevo `loadMore: output<void>()`.
- [x] 0b.2 Wrappers async: `<div #loadMoreSentinel>` al final del `<div hlmComboboxList>`.
- [x] 0b.3 Wrappers async: `IntersectionObserver` reactivo con `effect()` (necesario porque el portal del popover monta/desmonta el sentinel cada apertura).
- [x] 0b.4 Wrappers async: `[autoHighlight]="false"` para que el keyManager no resette el active descendant al añadir options.
- [x] 0b.5 Wrappers async: spinner de loading INLINE al final del listado (no swap del `<div hlmComboboxList>`) para preservar `scrollTop` durante la carga.
- [x] 0b.6 Composable `useAsyncSearchList`: tracking de `hasMore` heurístico (`rows.length >= pageSize`); `onLoadMore` skip si `!hasMore` o ya cargando.
- [x] 0b.7 Form template: outputs `<rel>LoadMore: output<void>()` y input `<rel>Loading: input<boolean>(false)` por relación async.
- [x] 0b.8 Async partials: `[loading]="<rel>Loading()"` y `(loadMore)="<rel>LoadMore.emit()"`.
- [x] 0b.9 Frame partials: forward `(<rel>LoadMore)="<rel>.onLoadMore()"`.

## 0c. Bugfixes post-implementation

- [x] 0c.1 Multi value type union: `valueChange` callback firma `Option[] | null` (combobox-multiple emite null en clear total).
- [x] 0c.2 Bracket notation `signalForm.controls['propName']` en partials async/sync (TypeScript `noPropertyAccessFromIndexSignature` strict).
- [x] 0c.3 NG0203 fix: usar `useGraphqlPaginate` (que captura Apollo en injection context) en lugar de `queryPaginate` directo desde un async handler.
- [x] 0c.4 Refactor `useGraphqlPaginate` → composable `useAsyncSearchList` (más alto nivel, encapsula también search/loadMore).


## 1. Aurora frontend lib — rename del componente async existente

- [x] 1.1 Renombrar carpeta `frontend/src/@aurora/components/async-select-search/` → `async-search-select/`.
- [x] 1.2 Renombrar fichero `async-select-search.component.ts` → `async-search-select.component.ts` y la clase `AsyncSelectSearchComponent` → `AsyncSearchSelectComponent`.
- [x] 1.3 Cambiar selector `aurora-async-select-search` → `au-async-search-select`.
- [x] 1.4 Renombrar `async-select-search.stories.ts` → `async-search-select.stories.ts`. Actualizar título y stories internas.
- [x] 1.5 Renombrar `async-select-search.component.spec.ts` → `async-search-select.component.spec.ts`. Actualizar imports y describe.
- [x] 1.6 Actualizar `frontend/src/@aurora/components/index.ts` (barrel) — export del nombre nuevo.

## 2. Aurora frontend lib — `<au-async-search-select>` actualizado (single)

El wrapper async existente queda sólo para single. Se añade el output `touched` y se renombra (tarea 1).

- [x] 2.1 Declarar `readonly touched = output<void>()` en `AsyncSearchSelectComponent`.
- [x] 2.2 Wirear `(closed)="touched.emit()"` en el `<hlm-combobox>` del template.
- [x] 2.3 Actualizar JSDoc del componente (selector + `(touched)` ejemplo + nota: para multi, ver `<au-async-multiple-search-select>`).
- [x] 2.4 Actualizar story `async-search-select.stories.ts` (rename hecho en tarea 1.4): título Storybook `Aurora › async-search-select`, ejemplos con `(searchChange)`, `loading`, `empty`. NO incluir multi.
- [x] 2.5 Actualizar spec `async-search-select.component.spec.ts`: tests single + touched fires on close. _(Tests existentes preservados; touched test pendiente al group 14.)_

## 3. Aurora frontend lib — `<au-search-select>` (sync, single)

- [x] 3.1 Crear carpeta `frontend/src/@aurora/components/search-select/`.
- [x] 3.2 Crear `search-select.component.ts` con clase `SearchSelectComponent`, selector `au-search-select`. Imports: `HlmComboboxImports`.
- [x] 3.3 API: `value: input<string | null>(null)`, `options: input<Option[]>([])`, `placeholder`, `disabled`, `emptyMessage`, `errorMessage`. Outputs: `valueChange: output<string | null>()`, `touched: output<void>()`.
- [x] 3.4 Template: `<hlm-combobox [value]="selectedOption()" [itemToString]="optionToString" [isItemEqualToValue]="optionEqual" (valueChange)="onValueChange($event)" (closed)="touched.emit()">` con input + content + lista de items.
- [x] 3.5 `selectedOption` computed (`Option | null`) y `onValueChange(opt: Option | null)` que emite `opt?.value ?? null`.
- [x] 3.6 NO usa `[filter]="noopFilter"` — el default de Spartan es client-side filtering.
- [x] 3.7 Crear `search-select.stories.ts` con scenarios: filled (lista pre-cargada), empty (filtrado total → `Aurora.NoResults`), disabled.
- [x] 3.8 Crear `search-select.component.spec.ts` con tests: render, valueChange, touched on close, emptyMessage propaga.
- [x] 3.9 Crear `index.ts` en la carpeta exportando el componente.

## 3b. Aurora frontend lib — `<au-multiple-search-select>` (sync, multi)

- [x] 3b.1 Crear carpeta `frontend/src/@aurora/components/multiple-search-select/`.
- [x] 3b.2 Crear `multiple-search-select.component.ts` con clase `MultipleSearchSelectComponent`, selector `au-multiple-search-select`. Imports: `HlmComboboxImports` (incluye `<hlm-combobox-multiple>`).
- [x] 3b.3 API: `value: input<string[]>([])`, `options: input<Option[]>([])`, placeholder/disabled/emptyMessage/errorMessage. Outputs: `valueChange: output<string[]>()`, `touched: output<void>()`.
- [x] 3b.4 Template: `<hlm-combobox-multiple [value]="selectedOptions()" ... (valueChange)="onValueChange($event)" (closed)="touched.emit()">` con input + content + items.
- [x] 3b.5 `selectedOptions` computed (`Option[]`) que filtra `options()` por los `value()` ids; `onValueChange(opts: Option[])` emite `opts.map(o => o.value)`.
- [x] 3b.6 Crear `multiple-search-select.stories.ts` con scenarios: filled multi, empty, disabled.
- [x] 3b.7 Crear `multiple-search-select.component.spec.ts` con tests análogos al sync single.
- [x] 3b.8 Crear `index.ts` en la carpeta.

## 3c. Aurora frontend lib — `<au-async-multiple-search-select>` (async, multi)

- [x] 3c.1 Crear carpeta `frontend/src/@aurora/components/async-multiple-search-select/`.
- [x] 3c.2 Crear `async-multiple-search-select.component.ts`, clase `AsyncMultipleSearchSelectComponent`, selector `au-async-multiple-search-select`.
- [x] 3c.3 API: `value: input<string[]>([])`, `options: input<Option[]>([])`, `loading: input<boolean>(false)`, `debounce: input<number>(300)`, placeholder/disabled/emptyMessage/errorMessage. Outputs: `valueChange: output<string[]>()`, `searchChange: output<string>()`, `touched: output<void>()`.
- [x] 3c.4 Template: `<hlm-combobox-multiple [value]="selectedOptions()" [filter]="noopFilter" ... (valueChange)="onValueChange($event)" (searchChange)="onSearch$" (closed)="touched.emit()">` con input + status (loading) + content + items.
- [x] 3c.5 `Subject<string>` debounced + `searchChange.emit()` — patrón idéntico al async single.
- [x] 3c.6 Stories `async-multiple-search-select.stories.ts` con scenarios: loading, filled multi, empty.
- [x] 3c.7 Spec `async-multiple-search-select.component.spec.ts` con tests: render multi, debounce, searchChange, touched on close.
- [x] 3c.8 Crear `index.ts` en la carpeta.

## 3d. Barrel export

- [x] 3d.1 Actualizar `frontend/src/@aurora/components/index.ts` con exports de los 4 wrappers (rename del actual + 3 nuevos).

## 4. Aurora frontend — i18n `NoResults` (root scope)

- [x] 4.1 Verificación: el i18n root tiene claves planas (`Cancel`, `Save`, etc.) sin scope `Aurora`. La clave a usar es `NoResults` (root).
- [x] 4.2 Añadir `NoResults` a `public/i18n/en.json` ("No results") y `public/i18n/es.json` ("Sin resultados"). Los partials emitirán `t('NoResults')` (no `t('Aurora.NoResults')`).

## 5. CLI — `WidgetType` constants

- [x] 5.1 `WidgetType` actualizado: `SEARCH_SELECT` ya existía. Añadido `MULTIPLE_SEARCH_SELECT = 'multiple-search-select'`. Renombrado entry preexistente `ASYNC_SEARCH_MULTIPLE_SELECT` (valor `'async-search-multiple-select'`) a `ASYNC_MULTIPLE_SEARCH_SELECT` (valor `'async-multiple-search-select'`) para alinear con la SPEC. Actualizadas funciones legacy en `property-filters.ts` y refs en el graphql template.
- [x] 5.2 El re-export en `model.ts` ya es transparente (sólo `WidgetType` const).

## 6. CLI — JSON schema

- [x] 6.1 Editar `aurora-json-schema/aurora-1.4.json`: enum `widget.type` ya tenía valores `async-search-multiple-select` y `search-multiple-search-select` con orden incorrecto — renombrados a `async-multiple-search-select` y `multiple-search-select` para alinear con la SPEC.
- [x] 6.2 `async-search-select` y `search-select` permanecen sin cambios.

## 7. CLI — partials de relationships

- [x] 7.1 NUEVO `search-select.eta`.
- [x] 7.2 NUEVO `multiple-search-select.eta`.
- [x] 7.3 ACTUALIZADO `async-search-select.eta` con tag `<au-async-search-select>` y `(touched)`.
- [x] 7.4 NUEVO `async-multiple-search-select.eta`.
- [x] 7.5 Todos los partials emiten `[emptyMessage]="t('NoResults')"` (root scope, no `Aurora.`).

## 8. CLI — form-component template

- [x] 8.1 Extender `RELATIONAL_TYPES` con los 3 widget types nuevos. Mismo cambio aplicado a `__module_name__-form-embed.component.ts.eta`.
- [x] 8.2 `relMeta` map actualizado: `needsAsOptions` para los 4, `needsOnSearch` (nuevo) sólo para los 2 async.
- [x] 8.3 Imports condicionales por wrapper desde `@aurora`.
- [x] 8.4 `componentImports` array añade los Aurora components según relMeta.
- [x] 8.5 `onSearch<RelPascal>` gated por `needsOnSearch` (2 async).
- [x] 8.6 `<rel>AsOptions` gated por `needsAsOptions` (4 search-select).

## 9. CLI — dispatch en form-body.eta

- [x] 9.1 + 9.2 Añadidas las 3 ramas nuevas al chain `else if` (`replace_all` cubre tanto tabbed como non-tabbed branches en `form-body.eta`).

## 10. CLI — resolver templates

- [x] 10.1 Aurora codegen tiene UN solo template (`__module_name__.resolvers.ts.eta`) que emite los 3 resolvers (List/New/Detail). RELATIONAL_TYPES extendido + nuevo `ASYNC_RELATIONAL_TYPES` set + `relMeta.isAsync` flag.
- [x] 10.2 Sync types (`select`, `multiple-select`, `search-select`, `multiple-search-select`, `grid-*`): `limit: 1000` (preload bulk).
- [x] 10.3 Async types (`async-search-select`, `async-multiple-search-select`): `limit: DEFAULT_PAGE_SIZE` (initial page).
- [x] 10.4 Shape `{ item, <rel>Options }` y `{ pagination, <rel>Options }` sin cambios — SPEC-09 contract preservado.

## 11. CLI — view-frame y dialog-frame partials

- [x] 11.1 `view-frame.eta` y `view-frame-tabbed.eta` extendidos.
- [x] 11.2 `dialog-frame.eta` extendido.
- [x] 11.3 También extendidos `__module_name__-detail.component.ts.eta` y `__module_name__-list.component.ts.eta` (cada uno mantiene su propio `RELATIONAL_TYPES` set).

## 12. Aurora frontend — actualización de templates seed iam

- [x] 12.1 Verificado — los seeds IAM no usan ningún widget de la familia search-select. Sin cambios.

## 13. Smoke validation (manual)

- [ ] 13.1 Regenerar `iam/permission` (o crear módulo `iam/example` sintético con `widget.type: search-select`). Verificar `*-form.component.ts` emite `<au-search-select>` con AsOptions y SIN onSearch.
- [ ] 13.2 Crear módulo sintético con `widget.type: multiple-search-select`. Verificar `[multiple]="true"` y `[value]="... ?? []"`.
- [ ] 13.3 Regenerar un módulo existente con `async-search-select`. Verificar el rename del import + tag (overwrite esperado).
- [ ] 13.4 Crear módulo sintético con `async-multiple-search-select`. Verificar todo: multi + searchChange + loading.
- [ ] 13.5 Smoke en navegador: render del search-select, type-to-filter funciona, NoResults aparece traducido cuando filtro no matchea.
- [ ] 13.6 Smoke en navegador: validation required + open/close sin elegir → form marcado touched (gracias a output `touched`).
- [ ] 13.7 Smoke en navegador: multi-select añade y quita elementos correctamente, FormControl recibe `string[]`.

## 14. Tests unitarios

- [x] 14.1 `search-select.component.spec.ts` creado — tests selectedOption, valueChange, touched.
- [x] 14.2 `multiple-search-select.component.spec.ts` creado — tests selectedOptions, valueChange `string[]`, touched.
- [x] 14.3 `async-search-select.component.spec.ts` (actualizado por el rename del fichero) — tests existentes preservados (selectedOption, valueChange, debounce, distinct).
- [x] 14.4 `async-multiple-search-select.component.spec.ts` creado — tests selectedOptions multi, debounce, touched.

## 15. Documentación

- [x] 15.1 `CLAUDE.md` actualizado con tabla de 8 widget types, columna "List size" orientativa, mención del touched output, y rename a `getXStandaloneColumns`.
- [x] 15.2 Migration notes están documentadas en `proposal.md` (sección Impact, "BREAKING (componente Aurora)") y en `design.md` (Decisión 7 + Risks/Trade-offs). El touched gotcha está en design Decisión 3.

## 16. Aplazado para sub-SPEC

- [ ] 16.1 _DEFERRED_ — `widget.label` per-property o `front.displayField` per-aggregate. Hoy el form genera `<rel>AsOptions = computed(() => o.map((v) => ({ value: v.id, label: v.name })))` con `name` hardcoded; igual el `<rel>ItemToString` para SELECT/MULTIPLE_SELECT. Limita aggregates sin `name` y composite labels (`{code} - {name}`). Override manual posible vía `.origin` review (Aurora preserva edits del dev fuera de preservation regions). Cuando aparezca el primer caso real, abrir SPEC-17 con composite syntax.
