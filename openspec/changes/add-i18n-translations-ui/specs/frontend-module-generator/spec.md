# frontend-module-generator

## ADDED Requirements

### Requirement: Columna y celda de traducciones para módulos i18n

Para un módulo con al menos un campo `isI18n: true`, el generador SHALL emitir en `<mod>-list.component.ts` una columna sticky `translations` (izquierda, no ocultable, no ordenable) que flex-renderiza un componente de celda dedicado `<mod>-list-translations-cell.component.ts`, y SHALL excluir ese fichero de celda (`excludedFiles`) para los módulos sin ningún campo `isI18n`. La celda recorre `langService.panel()`, marca en `text-destructive` los idiomas cuyo `iso6392` NO está en `translatedLocales` de la fila, y ofrece por idioma la acción crear/editar la traducción.

#### Scenario: columna y celda emitidas para módulo i18n

- **WHEN** un aggregate declara al menos un campo `isI18n: true`
- **THEN** `<mod>-list.component.ts` incluye una columna `translations` (`sticky: 'left'`, `enableHiding: false`, `enableSorting: false`) que flex-renderiza `<mod>ListTranslationsCell`, y el fichero `<mod>-list-translations-cell.component.ts` se emite

#### Scenario: celda no emitida para módulo sin campos i18n

- **WHEN** un aggregate no tiene ningún campo `isI18n: true`
- **THEN** el fichero `<mod>-list-translations-cell.component.ts` NO se emite (excluido vía `excludedFiles`) y `<mod>-list.component.ts` no declara la columna `translations`

#### Scenario: la celda marca los idiomas sin traducir

- **WHEN** una fila tiene `translatedLocales = ['es']` y `langService.panel()` incluye `es` y `en`
- **THEN** la entrada de `en` en el dropdown se marca en `text-destructive` (traducción faltante) y la de `es` no

### Requirement: Exposición de translatedLocales en la ruta de LECTURA

El campo `translated_locales` (columna base gestionada por el servidor, presente en ambas estrategias) SHALL exponerse en la ruta de lectura para que la celda de traducciones sepa qué locales ya tienen traducción. Para un módulo con al menos un campo `isI18n: true`, el generador SHALL emitir `translatedLocales: [GraphQLString!]` en el `type <Aggregate>` de lectura del SDL GraphQL y SHALL seleccionar `translatedLocales` en el `fields` del `.graphql.ts` frontend; y SHALL NO emitirlo en ningún input de escritura (create/update). Para un módulo sin campos `isI18n` no se emite en ninguna de las dos superficies.

#### Scenario: read type e input para módulo i18n

- **WHEN** un aggregate declara al menos un campo `isI18n: true` (cualquier estrategia)
- **THEN** el `type <Aggregate>` del SDL incluye `translatedLocales: [GraphQLString!]`, el `fields` del `.graphql.ts` lo selecciona, y ninguno de los tres inputs (`Create`/`UpdateById`/`Update`) lo declara

#### Scenario: módulo no-i18n no lo expone

- **WHEN** un aggregate no tiene ningún campo `isI18n: true`
- **THEN** ni el SDL ni el `fields` frontend emiten `translatedLocales`

### Requirement: Navegación de la celda por código iso6392

La celda de traducciones SHALL navegar usando el código `iso6392` del idioma (no su UUID) como segmento `:langId` de la ruta, en modo `new` cuando el idioma no está traducido y `edit` cuando sí.

#### Scenario: navegar a crear una traducción usa iso6392

- **WHEN** el usuario elige en el dropdown un idioma con `iso6392: 'en'` no presente en `translatedLocales`
- **THEN** la celda navega a `['/<bc>/<mod>', 'new', <rowId>, 'en']` (el código `iso6392`, NUNCA el UUID `lang.id`)

#### Scenario: navegar a editar una traducción existente usa iso6392

- **WHEN** el usuario elige un idioma con `iso6392: 'es'` presente en `translatedLocales`
- **THEN** la celda navega a `['/<bc>/<mod>', 'edit', <rowId>, 'es']`

### Requirement: Ruta new/:id/:langId para editar una traducción

El code-writer de rutas SHALL emitir, solo para módulos i18n, una ruta `<mod>/new/:id/:langId` que carga el `<mod>-detail.component` en modo `new` con el `<mod>NewResolver`, además de la ruta `<mod>/new` estándar. Para módulos no-i18n esa ruta NO se emite.

#### Scenario: ruta de traducción emitida para módulo i18n

- **WHEN** el módulo es i18n
- **THEN** se emite la ruta `<mod>/new/:id/:langId` (`data: { mode: 'new' }`, `resolve: { init: <mod>NewResolver }`) junto a `<mod>/new`

#### Scenario: sin ruta de traducción para módulo no-i18n

- **WHEN** el módulo no es i18n
- **THEN** no se emite ninguna ruta `<mod>/new/:id/:langId`

### Requirement: Rutas de edición — la base y la de traducción coexisten

El code-writer de rutas SHALL emitir, para módulos i18n en modo view, AMBAS rutas de edición — `<mod>/edit/:id` (edición base) Y `<mod>/edit/:id/:langId` (edición de traducción) — con el mismo componente, `data: { mode: 'edit' }` y `<mod>DetailResolver`; la ruta de traducción NUNCA sustituye a la base, porque la columna de acciones del listado navega a `['/<bc>/<mod>/edit', id]` (2 segmentos) y sin la ruta base ese clic queda muerto. En la ruta base (sin `:langId`) el `DetailResolver` no fija `Content-Language` y el servidor resuelve `APP_FALLBACK_LANG` (contrato de lecturas con fallback). Para módulos no-i18n SHALL emitirse solo `<mod>/edit/:id`.

#### Scenario: módulo i18n emite ambas rutas de edición

- **WHEN** el módulo es i18n (modo view)
- **THEN** se emiten `<mod>/edit/:id` Y `<mod>/edit/:id/:langId`, ambas con `data: { mode: 'edit' }` y `resolve: { item: <mod>DetailResolver }`

#### Scenario: el Edit de la columna de acciones funciona en módulos i18n

- **WHEN** el usuario pulsa Edit en la columna de acciones (navega a `['/<bc>/<mod>/edit', id]`, sin `:langId`)
- **THEN** la ruta base `<mod>/edit/:id` resuelve; el fetch va sin `Content-Language` y el servidor devuelve el idioma `APP_FALLBACK_LANG`

#### Scenario: módulo no-i18n solo emite la ruta base

- **WHEN** el módulo no es i18n
- **THEN** se emite `<mod>/edit/:id` y ninguna variante `<mod>/edit/:id/:langId`

### Requirement: Resolvers i18n-aware — guía base al CREAR, locale destino al EDITAR

El `<mod>NewResolver` generado para un módulo i18n SHALL, cuando la ruta trae `:id` y `:langId` (crear la traducción de una fila existente), poner el idioma BASE (`environment.lang.base`) en el header `Content-Language` del fetch y cargar así el registro en el idioma base como GUÍA de los textos a traducir (el usuario ve el texto original mientras traduce a `:langId`); cuando la ruta no trae `:id`+`:langId` (crear la fila base) SHALL conservar el comportamiento no-i18n. El `<mod>DetailResolver` generado para un módulo i18n SHALL, cuando la ruta trae `:langId` (editar una traducción existente vía `edit/:id/:langId`), poner ese `:langId` (iso6392) DESTINO en el header `Content-Language` del fetch, cargando la traducción que se está editando (NO la base). Los resolvers de módulos no-i18n no cambian.

Fundamento: el backend resuelve la traducción de la companion ÚNICAMENTE a partir del header `Content-Language` del fetch (no hay una segunda palanca "lee este idioma pero devuélveme la guía de aquel otro"), así que el idioma que se ve depende del header, y las dos rutas de traducción lo fijan a valores DISTINTOS.

#### Scenario: crear una traducción carga el registro BASE como guía

- **WHEN** se navega a `<mod>/new/:id/:langId` con `:langId = 'en'`
- **THEN** el `NewResolver` hace `queryFindById` del registro con `Content-Language: <environment.lang.base>` (el idioma base, NO `en`) y muestra el texto base como guía de lo que hay que traducir a `en` (espejo del `countryNewResolver` legacy)

#### Scenario: editar una traducción carga el locale DESTINO

- **WHEN** se navega a `<mod>/edit/:id/:langId` con `:langId = 'en'`
- **THEN** el `DetailResolver` hace `queryFindById` con `Content-Language: en` (el `:langId` destino, NO la base), cargando la traducción `en` existente que el usuario va a editar

#### Scenario: crear la fila base no altera el resolver

- **WHEN** se navega a `<mod>/new` (sin `:id`/`:langId`)
- **THEN** el `NewResolver` mantiene su comportamiento actual (opciones relacionales o `true`), sin header `Content-Language` de traducción

#### Scenario: módulo no-i18n conserva sus resolvers

- **WHEN** el módulo no tiene campos `isI18n`
- **THEN** el `<mod>NewResolver` y el `<mod>DetailResolver` emitidos son idénticos a los de antes de este change (sin header `Content-Language`)

### Requirement: Bloqueo de campos no traducibles al editar una traducción no base

El formulario/detalle generado para un módulo i18n SHALL deshabilitar los campos NO traducibles cuando se edita una traducción cuyo idioma no es el base, dejando editables solo los campos `isI18n`, y SHALL seguir enviando los valores de los campos base en el submit. El split entre campos editables y bloqueados SHALL derivarse de los helpers existentes `getI18nProperties` / `getNotI18nProperties`, sin introducir helpers nuevos.

#### Scenario: editar una traducción no base bloquea los campos base

- **WHEN** se edita una fila en un idioma distinto del base
- **THEN** los campos devueltos por `getNotI18nProperties` se emiten deshabilitados y solo los de `getI18nProperties` quedan editables; el submit sigue incluyendo los valores de los campos base

#### Scenario: editar en el idioma base deja todo editable

- **WHEN** se edita una fila en el idioma base
- **THEN** ningún campo se bloquea por la regla de traducción (formulario completo editable)

#### Scenario: el split reutiliza los helpers existentes

- **WHEN** el generador decide qué campos bloquear
- **THEN** usa `getNotI18nProperties`/`getI18nProperties` de `src/generator/domain/property-filters.ts`, sin definir un helper nuevo equivalente

### Requirement: Botón "Borrar traducción" en el detail shell (table strategy)

Para un módulo con `i18nStrategy: 'table'` y al menos un campo `isI18n: true`, cuyo operación `deleteById` no esté excluida (`excludedOperations`), el detail shell generado SHALL emitir un botón destructivo "Borrar traducción" en el toolbar (junto al botón de Guardar/Actualizar) visible únicamente cuando `mode() === 'edit'` y la traducción editada NO es la del idioma base. Al confirmar, SHALL invocar la mutación de borrado con el header `Content-Language` fijado al `:langId` de la ruta, de modo que se elimine SOLO la fila companion de ese idioma, nunca la fila base. Para un módulo `i18nStrategy: 'embedded'` (aunque tenga campos `isI18n`), para un módulo sin campos `isI18n`, o para un módulo `table` que excluye `deleteById`, el botón NO SHALL emitirse.

#### Scenario: el botón aparece al editar una traducción no base

- **WHEN** un módulo `table` con campos `isI18n` está en modo `edit` y la ruta trae un `:langId` distinto del idioma base
- **THEN** el detail shell emite un botón destructivo "Borrar traducción" junto al botón de Guardar

#### Scenario: confirmar el borrado usa el Content-Language del langId destino

- **WHEN** el usuario confirma el borrado de la traducción `:langId`
- **THEN** se invoca `shell.list.deleteById(id, { 'Content-Language': langId })`, eliminando solo la companion de ese idioma

#### Scenario: no aparece en modo new, ni editando el idioma base

- **WHEN** el detail shell está en modo `new`, o está en modo `edit` sin `:langId`, o `:langId` es el idioma base
- **THEN** el botón "Borrar traducción" no se emite

#### Scenario: no aparece bajo embedded, sin i18n, ni con deleteById excluido

- **WHEN** el módulo es `i18nStrategy: 'embedded'`, o no tiene campos `isI18n`, o excluye la operación `deleteById`
- **THEN** el botón "Borrar traducción" no se emite en ningún caso

### Requirement: Semántica de idioma activo en el disparador de la celda de traducciones

El indicador rojo/azul del disparador de la celda de traducciones (`hasMissingTranslation()`) SHALL considerar únicamente los idiomas cuyo `isActive` es `true` dentro de `langService.panel()`: el disparador se marca en `text-destructive` (rojo) cuando al menos un idioma ACTIVO no está traducido, y permanece neutro (azul/normal) cuando todos los idiomas activos están traducidos, sin importar los idiomas listados-pero-inactivos. El propio dropdown (el `@for` que itera `langService.panel()`) SHALL seguir ofreciendo todos los idiomas del panel sin este filtro, y el indicador `text-destructive` por-idioma dentro del dropdown tampoco cambia.

#### Scenario: idioma inactivo con traducción faltante no marca el disparador en rojo

- **WHEN** `langService.panel()` incluye un idioma con `isActive: false` que no está en `translatedLocales`, y todos los idiomas `isActive: true` SÍ lo están
- **THEN** `hasMissingTranslation()` devuelve `false` (disparador neutro)

#### Scenario: idioma activo con traducción faltante marca el disparador en rojo

- **WHEN** al menos un idioma con `isActive: true` en `langService.panel()` no está en `translatedLocales`
- **THEN** `hasMissingTranslation()` devuelve `true` (disparador en `text-destructive`)

#### Scenario: el dropdown sigue mostrando todos los idiomas del panel

- **WHEN** se abre el dropdown de la celda
- **THEN** itera `langService.panel()` sin el filtro `isActive` (idiomas inactivos-pero-listados siguen apareciendo como opción)

### Requirement: El scaffold LangService emite el computed panel

El scaffold generado del `LangService` (`@aurora/modules/lang/lang.service.ts`) SHALL emitir un computed `panel` que resuelve `environment.lang.langs` contra el catálogo de idiomas por `iso6392`, preservando el orden del environment y sin aplicar el gate `isActive`, de modo que un proyecto recién generado compile la celda de traducciones (que consume `langService.panel()`) sin edición manual. El computed `active` existente SHALL conservarse (semántica server-side / data-locale).

#### Scenario: panel resuelve environment.lang.langs por iso6392

- **WHEN** se genera un proyecto nuevo y `environment.lang.langs = ['es', 'en']`
- **THEN** el `LangService` scaffold expone `panel` que devuelve las entradas del catálogo cuyo `iso6392` está en `environment.lang.langs`, en ese orden, sin filtrar por `isActive`

#### Scenario: la celda compila contra el scaffold recién generado

- **WHEN** un módulo i18n emite `<mod>-list-translations-cell.component.ts` (que llama a `langService.panel()`)
- **THEN** el TS emitido typechea contra el `LangService` scaffold (el miembro `panel` existe), sin editar el scaffold a mano

#### Scenario: active se mantiene

- **WHEN** se genera el `LangService` scaffold
- **THEN** el computed `active` (filtrado por `isActive`, orden por `sort`) sigue presente, no se sustituye por `panel`
