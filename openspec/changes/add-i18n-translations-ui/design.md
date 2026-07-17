# Design: add-i18n-translations-ui

## Context

El backend de la i18n de datos ya está resuelto (changes hermanos, embedded y table). La UI que falta está **verificada contra el legacy** `/Users/carlos/Projects/aurora/aurora/frontend/src/app/modules/admin/apps/common/country`:

- `country-list.component`: una celda por fila con un dropdown de idiomas; cada entrada navega a crear/editar la traducción de ESE idioma.
- `country.resolvers.ts::countryNewResolver` (LEGACY): al abrir la ruta con `:id`+`:langId`, pone `Content-Language: <langId>` Y hace `findById` incluyendo la companion filtrada por el idioma **base** (`langId: fallbackLang.id`) — "retrieves object with the fallback lang to have a guide to the texts to be translated". NOTA (corregido en apply, ver D2): el legacy tiene DOS palancas (header + `include.where`), por eso puede fijar el header al destino y aun así traer la guía base. El backend MODERNO de aurora-catalyst resuelve la companion ÚNICAMENTE por `Content-Language` (no hay `include.where` por idioma), así que para ver el texto base como guía el propio header debe ir a la base — el modern NewResolver pone `Content-Language = environment.lang.base`, no `:langId`.
- `country-detail.component::disabledNotI18nFields`: al editar una traducción cuyo idioma NO es el base (`fallbackLang.id !== currentLang.id`), deshabilita todos los campos no traducibles; el submit usa `getRawValue()` para reenviar los disabled.

aurora-catalyst es Angular 22 + Signal Forms + Spartan + `useAggregateShell`; el legacy es Material + FormGroup imperativo + `ActionService`. Se replica la UX, no el código. El `LangService` moderno (`aurora-catalyst/frontend`) ya expone `panel` (computed que resuelve `environment.lang.langs` contra el catálogo por `iso6392`, sin gate `isActive`) — es la fuente única de los idiomas del panel y la que la celda consume.

Estado a tener en cuenta: la spec publicada de `frontend-module-generator` (`openspec/specs/`) no describe NADA de la UI de traducciones. Por eso todo este change se declara como requirements ADDED sobre esa capability (no hay contrato previo que MODIFICAR). El incremento 1 ya está mergeado en la rama (código) pero sin archivar — las specs se sincronizarán al archivar.

## Goals / Non-Goals

**Goals:**

- Emitir, para todo módulo `isI18n`, la columna + celda dropdown de traducciones y la ruta `new/:id/:langId` (incremento 1, HECHO — se retro-formaliza).
- Que la navegación de la celda use `iso6392` (no el UUID) para `:langId` y `Content-Language` (incremento 2, punto 1).
- Emitir resolvers i18n-aware: `NewResolver` lee `:langId` → `Content-Language`, y carga el registro base como guía (incremento 2, punto 2).
- Bloquear los campos no traducibles al editar una traducción no base, reutilizando `getNotI18nProperties`/`getI18nProperties` (incremento 2, punto 2).
- Sincronizar el scaffold `LangService` con `panel` (incremento 3, punto 3b).

**Non-Goals:**

- Backend de la i18n de datos (changes hermanos).
- Regenerar/adaptar módulos concretos del consumidor; migrar el legacy `country`.
- Un selector de idioma runtime nuevo o cambios en `environment.lang`.

## Decisions

### D1. `iso6392` como identidad de idioma en la UI (incremento 2, punto 1)

El segmento de ruta `:langId` y el header `Content-Language` SON el código `iso6392`, en ambas estrategias. La celda (`onLang`) navega con `lang.iso6392`, no con `lang.id` (UUID). Motivo: (a) `LangService.panel()` ya resuelve por `iso6392`; (b) `translated_locales` guarda `iso6392` (decisión D4 del change table); (c) el header `Content-Language` es un código de idioma, no un UUID. La celda actual (commit `349c4b0e`) navega con `lang.id` — es el DEFECTO conocido que este punto corrige. `isTranslated(iso6392)` ya trabaja con `iso6392`; solo `onLang` está desalineado.

### D2. `NewResolver` i18n-aware con registro base como guía (incremento 2, punto 2)

El `<mod>NewResolver` generado gana una rama `it.isI18n`: cuando la ruta trae `:id` Y `:langId` (crear la traducción de una fila existente), en vez de devolver solo las opciones relacionales:

- pone `Content-Language: environment.lang.base` en el header del fetch (los fetchers modernos aceptan `variables.headers`, verificado en `queryFindById`) — **CORREGIDO en apply**: es la BASE, NO `:langId`. El backend moderno resuelve la companion solo por `Content-Language`, así que ver el texto base como guía obliga a leer con el header en base;
- hace `queryFindById` del registro trayendo la traducción en el idioma BASE como GUÍA (el usuario ve los textos originales mientras traduce a `:langId`).

**Simétrico (añadido en apply — Fix 2):** el `<mod>DetailResolver` (ruta `edit/:id/:langId`) pone `Content-Language: :langId` DESTINO, cargando la traducción existente que se edita (no la base). NEW = guía base; EDIT = locale destino. Cuando la ruta NO trae `:id`+`:langId` (crear la fila base), el resolver mantiene el comportamiento actual. Los módulos no-i18n no cambian.

### D3. Bloqueo de campos no traducibles al editar una traducción no base (incremento 2, punto 2)

En el detail/form generado, al editar una traducción cuyo idioma NO es el base, los campos NO traducibles se deshabilitan (solo se editan los `isI18n`). El split sale de los helpers EXISTENTES: `getI18nProperties(props)` (campos traducibles, editables) y `getNotI18nProperties(props)` (campos base, bloqueados). NO se inventan helpers nuevos. Con Signal Forms el bloqueo se expresa de forma declarativa (readonly/disabled derivado del modo + idioma), no con llamadas imperativas `.disable()` como el legacy; el submit debe seguir enviando los valores base (equivalente a `getRawValue()`). El detalle exacto (cómo Signal Forms modela el disabled y el envío de disabled) se resuelve en apply contra el patrón `app-form` vigente.

### D4. `LangService.panel` en el scaffold (incremento 3, punto 3b)

La plantilla scaffold `src/templates/frontend/application/src/@aurora/modules/lang/lang.service.ts` se sincroniza 1:1 con el consumidor: se añade el computed `panel` (resuelve `environment.lang.langs` contra el catálogo por `iso6392`, preservando el ORDEN del environment, sin gate `isActive`) y el import `environment`. La celda de traducciones depende de `langService.panel()`; sin este miembro un proyecto recién generado no compila la celda. Es un scaffold (`.ts` plano, init-only), no un `.eta` de codegen — se sincroniza el fichero fuente directamente. `active` se mantiene (semántica server-side / data-locale) — no se sustituye por `panel`.

### D5. Estrategia de test (TDD + compile-check keystone)

Runner: `pnpm test` (acotable a `test/**` del generador). Por cada cambio de codegen, TEST QUE FALLA primero, luego implementación. Los tests de render-string (regex/substring) NO bastan: dan falso verde (un `.eta` puede renderizar un string que NO compila). Se usa el keystone de compile-check `test/helpers/typecheck-rendered.ts` (compila el TS EMITIDO con ts-morph `getPreEmitDiagnostics`, no `transpileModule`). El keystone hoy solo trae ambientes BACKEND (`@api/graphql`, `@app/<bc>/<mod>`, core-back, nestjs); para la celda/el resolver/el scaffold hay que EXTENDER su juego de ambientes con los boundaries de frontend que cruza el TS emitido (`@angular/core`, `@angular/router`, `@aurora`, `@tanstack/angular-table`, `@src/src/app/aurora.types`) — o añadir un harness gemelo de frontend equivalente. La decisión concreta (extender vs. gemelo) se toma en apply; lo NO negociable es que el TS emitido se compile de verdad, no solo se regexee.

### D6. Batch create mirrors the singular split, per item (incremento 4, backend, punto 1)

El create PLURAL/batch (`-create-__module_names__.*`) no tenía NINGUNA rama `i18nStrategy: table` — insertaba `payload` directo contra la tabla base. El fix aplica el MISMO split base/companion + cómputo de `translatedLocales` que el create singular, pero iterando `payload` con un `for...of` (no hay operación bulk equivalente en `DrizzleCatalystRepository` para el path i18n: cada ítem puede caer en la rama "crear base" o "unir locale" independientemente, así que no se puede colapsar en un solo `insert()`). El `lang` de la operación se resuelve UNA vez desde el header `Content-Language` (igual que el singular) y se aplica a todos los ítems del batch — no hay un `langId` por ítem en el payload.

### D7. Forma `WhereLeaf` en las companion queries de create/delete-by-id (incremento 4, backend, punto 2)

El Query DSL (`@aurorajs.dev/core-back`, `domain/persistence/query-dsl/query-statement.ts`) tipa cada valor de `where` como `WhereLeaf` (`{ eq: value }`, `{ in: [values] }`, ...) — NUNCA un escalar crudo. El create singular (rama i18n) y el delete-by-id asignaban `countryId: payload.id` / `langId: lang.id` directamente, sin envolver. Se corrige a `{ eq: payload.id }` / `{ eq: lang.id }`, alineado con el patrón YA correcto en el propio create singular (rama no-i18n, `finderQueryStatement` de PK compuesta) y en el delete PLURAL/bulk (`{ in: [...] }`). El keystone de compile-check (`test/helpers/typecheck-rendered.ts`) tenía el ambiente `QueryStatement.where` como `Record<string, unknown>` — demasiado laxo para rechazar un escalar crudo — se endurece a un `WhereClause`/`WhereLeaf` fiel (interfaz, no `type` alias recursivo: un alias recursivo vía `Record<string, WhereLeaf | WhereClause>` produce TS2456 "circularly references itself" y el compilador lo trata permisivamente, enmascarando el propio bug que se quería atrapar).

### D8. `getIndexesProperties` excluye `isI18n`, igual que `hasIndexProperties` (incremento 4, backend, punto 3)

Bajo `table`, un campo `isI18n: true` nunca tiene columna en la tabla base (vive solo en la companion). El helper `hasIndexProperties` ya excluía `isI18n` al decidir SI la tabla base necesita un bloque de índices, pero el helper hermano `getIndexesProperties` (que construye la LISTA de propiedades a indexar) no aplicaba el mismo filtro — un campo `isI18n` con `index: 'index'` (p. ej. `name`/`slug` de `country`) terminaba en el índice de la tabla base, referenciando una columna que no existe ahí. Fix: `getIndexesProperties` filtra `!p.isI18n`, igual que su hermano. Es el único call site de `getIndexesProperties` en todo el generador, así que el fix vive en el helper, no en el call site de la plantilla.

### D9. Botón "Borrar traducción" gateado en `table`, no en `isI18n` (incremento 5, frontend, punto 4)

La misión original describía el gate como `it.isI18n` a secas, pero eso es incorrecto para `embedded`: bajo esa estrategia no hay companion — el delete-by-id borra la fila base COMPLETA. Mostrar el botón ahí y dejar que el usuario lo pulse pensando que solo borra una traducción sería un bug de pérdida de datos, no un matiz de UX. El gate real es `it.isI18n && it.i18nStrategy === 'table'`, simétrico a los incrementos 4 (backend), que ya están acotados a `table` explícitamente. También respeta `excludedOperations: ['deleteById']` (`it.filters.isOperationExcluded`), igual que el botón de borrado del list component, que es el ÚNICO consumidor previo de esa mutación.

El botón reutiliza el patrón de confirmación YA establecido en `__module_name__-list.component.ts.eta` (`HlmAlertDialog` vía `viewChild`, `onDelete`/`onConfirmDelete`) — mismo `viewChild(HlmAlertDialog)`, mismo `hlm-alert-dialog` + `hlmAlertDialogPortal`, mismo `lastValueFrom(...)` + `toast.success(...)` + swallow-and-let-GRAPHQL_ERROR_HANDLER-display en el catch. La diferencia: llama `this.shell.list.deleteById(id, { 'Content-Language': langId })` (la SEGUNDA posición de `deleteById`, no usada por el list component, ya existía en `useGraphqlDeleteById` desde antes) en vez de refetch de lista, navega de vuelta al listado tras el éxito. El header `'Content-Language'` mirror exacto de cómo los resolvers i18n-aware ya lo escriben (`__module_name__.resolvers.ts.eta`).

El gate de VISIBILIDAD del botón (`mode() === 'edit' && disableNotI18nFields()`) reutiliza el computed `disableNotI18nFields` YA existente (D3) — "editando una traducción no-base" es exactamente la misma condición que ya bloquea los campos no traducibles, así que no se introduce un computed nuevo.

### D10. `hasMissingTranslation()` filtra por `isActive`, `panel()` no cambia (incremento 5, frontend, punto 5)

`LangService.panel()` es, por diseño (D3 del change hermano `add-i18n-country-live`/tabla de idiomas), `environment.lang.langs` resuelto contra el catálogo — SIN gate `isActive` (el propio doc-comment del servicio real lo dice explícitamente: "there is NO isActive gate here"). Esto es intencional: el dropdown debe seguir ofreciendo un idioma listado en el environment aunque el catálogo lo tenga temporalmente inactivo. `hasMissingTranslation()` resuelve un problema DISTINTO — "¿hay algo urgentemente sin traducir en esta fila?" — y un idioma listado-pero-inactivo no debería poner roja la fila entera. El fix añade el filtro `lang.isActive` LOCALMENTE dentro de `hasMissingTranslation()`, sin tocar `panel()` ni el propio `@for` del dropdown (que sigue iterando TODO `panel()`, con su propio indicador `text-destructive` por ítem sin cambios).

### D11. Lecturas con fallback de servidor; escrituras estrictas (opción C, confirmada por el usuario)

Los handlers de LECTURA i18n-table generados (find, find-by-id, get, paginate) NO exigen `Content-Language`: `CoreAddI18nConstraintService.add(...)` de core-back (verificado en `infrastructure/i18n/core-add-i18n-constraint.service.ts`) YA resuelve un locale ausente/desconocido contra la env var `APP_FALLBACK_LANG` (iso6392; `defineDefaultLanguage = true` por defecto) y soporta `'*'` (todas las traducciones); solo lanza InternalServerError si ni siquiera esa var existe. El guard `BadRequestException` que emitíamos ANTES del `.add(...)` era redundante y bloqueaba ese fallback integrado — un GET de listado sin header debe funcionar (panel, integraciones, curl). Las ESCRITURAS (create, batch create, update-by-id, delete-by-id) mantienen su guard estricto: escribir a un locale implícito corrompería datos silenciosamente (¿a qué idioma fue esa traducción?). El scaffold backend ya envía `APP_FALLBACK_LANG = es` en `src/templates/backend/env/.env`, así que un proyecto recién generado no arranca con la var ausente.

## Risks / Trade-offs

- [El keystone es backend-only hoy] → D5: extenderlo (o gemelo) con ambientes de frontend antes de afirmar verde; sin eso, los tests del incremento 2/3 serían render-string (falso verde).
- [Signal Forms modela el disabled distinto al legacy] → D3: patrón declarativo contra `app-form`; el submit debe enviar los campos base (equivalente a `getRawValue`), verificar en apply que no se pierden.
- [El idioma base de la guía: fallback backend vs `environment.lang.base`] → D2: el legacy usa el fallback; confirmar la fuente exacta en apply (misma ambigüedad ya anotada en el change table, D3/Open Questions).
- [La celda ya está en `main` con `lang.id`] → D1 lo corrige; test de compile + render que asevera `iso6392` en `onLang`.

## Migration Plan

1. (HECHO, incremento 1) Columna + celda + ruta + `excludedFiles` + tests.
2. Fix `iso6392` en la celda (D1) + test.
3. `NewResolver` i18n-aware + guía base (D2) + bloqueo de campos no traducibles (D3) + tests con compile-check.
4. Sync `LangService.panel` en el scaffold (D4) + test.
5. Suite completa + build + lint; gate de review.
6. (HECHO, incremento 4 — backend) Fixture realista de `country` (enum, columnas indexadas, `isI18n` con índice) + batch create split (D6) + forma `WhereLeaf` en create/delete-by-id (D7) + `getIndexesProperties` excluye `isI18n` (D8), cada uno con test que falla primero.
7. (HECHO, incremento 5 — frontend) Botón "Borrar traducción" gateado en `table` (D9) + semántica de idioma activo en `hasMissingTranslation()` (D10), cada uno con test que falla primero (render + compile-check).
8. Suite completa + lint; gate de review (judgment-day si aplica).

**Rollback**: todo gateado por `it.isI18n`/`hasI18nProperties`, y los incrementos 4/5 (backend + botón borrar traducción) además por `i18nStrategy === 'table'`; revertir = quitar las ramas condicionales y el `panel` del scaffold. Los módulos no-i18n no se ven afectados; los módulos `embedded` tampoco (incrementos 4 y el botón del punto 9 no los tocan).

## Open Questions

- ~~Fuente exacta del idioma base para la guía del `NewResolver`~~ **RESUELTO en apply**: `environment.lang.base`. El backend moderno resuelve la companion ÚNICAMENTE por el header `Content-Language` (verificado en `*-find-*-by-id.handler.ts.eta` → `coreAddI18nConstraintService.add(constraint, i18nRelation, contentLanguage)`), sin una segunda palanca tipo `include.where` como el legacy; para que la guía muestre el texto base el header debe ir a la base. El EDIT (DetailResolver) fija el header al `:langId` destino (Fix 2).
- Si el bloqueo de campos no traducibles (D3) debe además señalizarse visualmente (además de disabled) — fuera de alcance salvo que el patrón `app-form` ya lo cubra.

## Apply outcomes (judgment-day fixes)

- **Fix 1 (translatedLocales read path):** el backend YA escribía/almacenaba `translated_locales` (columna base en ambas estrategias) pero NO lo exponía en la lectura: el DTO/repo lo `Omit`-ea y ningún bloque `type` del SDL lo declaraba, así que `row.original.translatedLocales` en la celda era `undefined` en runtime y TS2339 en un proyecto real. Se añadió `translatedLocales: [GraphQLString!]` al `type` de lectura del SDL y `translatedLocales` a la selección `fields` del `.graphql.ts` frontend, gateado por `hasI18nProperties` (ambas estrategias), read-only (nunca input).
- **Fix 2 (edit lang-aware):** ver D2 (simétrico) arriba.
- **Fix 3 (cobertura relacional):** fixture i18n CON many-to-one (`iam/label-with-relation`) + compile-checks del NewResolver/DetailResolver compuestos, el bloqueo del control FK y la rama `guide?.item` del detail. Confirmado que el nombre del control FK coincide en ambos lados del split (`toCamelCase(getPropertyName)`), así que el FK SÍ se deshabilita — el riesgo señalado no se materializa.
