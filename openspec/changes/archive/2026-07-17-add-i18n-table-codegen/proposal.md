# Proposal: add-i18n-table-codegen

## Why

La estrategia `embedded` (jsonb en la fila) ya está en `main`. Falta la estrategia `table`: para aggregates con muchos campos traducibles o con expectativa de crecer, las traducciones viven en una tabla companion `<agg>_i18n` (una fila por idioma) en vez de en columnas jsonb. Hoy `i18nStrategy: table` deja los campos i18n fuera de la tabla principal pero NO emite la companion — y peor, el DTO/GraphQL siguen exponiendo el contrato jsonb de embedded para esos campos (bug heredado: el codegen de DTO/GraphQL/`isAllowProperty` gatea por `isI18n` pero NO por `i18nStrategy`). El patrón a implementar está verificado contra el legacy `CommonCountry`: es elegante y no requiere endpoints nuevos.

## What Changes

- **Tabla companion `<agg>_i18n`** (estrategia `table`): el generador emite una tabla con `id`, `rowId`, FK `<agg>Id` (SIN constraint de BD, por el soft-delete), `langId` (FK a `CommonLang`, sin constraint), unique compuesto `(<agg>Id, langId)`, timestamps propios, y una columna por cada campo `isI18n: true` (con su tipo escalar). Los campos i18n se excluyen de la tabla principal (ya ocurre hoy).
- **CRUD i18n-aware vía `Content-Language`** (patrón legacy, sin endpoints nuevos): los handlers `create`/`update`/`delete` generados pasan a resolver el `langId` del header `Content-Language` (NUNCA del payload) y a escribir base ↔ companion:
  - `create`: si no existe la fila base → crea base + fila companion(lang); si existe → añade el locale a `translated_locales` + crea la fila companion. (Un `create` repetido con distinto `Content-Language` = añadir traducción.)
  - `update`: base (opcional) + fila companion por `(<agg>Id, langId)`.
  - `delete`: si el lang es el base → borra la fila principal Y todas las companion (cascada aplicativa); si no → borra solo esa fila companion y quita el locale de `translated_locales`.
- **Columna `translated_locales`** en la tabla base (unificada con embedded — NO `availableLangs` del legacy): denormalizada, mantenida por los handlers, la usa el frontend para el indicador "faltan traducciones". El autor NO la declara; la emite el generador (igual que en embedded).
- **Lectura con join i18n**: `paginate`/`get`/`find` generados exigen `Content-Language` e inyectan el join a la companion filtrado por idioma vía `CoreAddI18nConstraintService` (ya provisto por `SharedModule` en el consumidor).
- **Arreglo del contrato heredado**: DTO, GraphQL (type + inputs) y `isAllowProperty` pasan a respetar `i18nStrategy` — en `table` NO exponen el mapa jsonb embedded; el campo traducible se escribe/lee vía el flujo companion.

Sin **BREAKING**: `i18nStrategy` sigue opcional con default `embedded`; embedded no cambia de contrato. `country.aurora.yaml` (repo consumidor) se adaptará quitando el campo manual `availableLangs` (lo deriva el CLI) — pero eso es trabajo del consumidor, no de este change.

## Capabilities

### New Capabilities

- `data-i18n-table-codegen`: emisión de la tabla companion `<agg>_i18n`, la columna `translated_locales` en la base, los handlers CRUD i18n-aware por `Content-Language` (create/update/delete con split base↔companion y cascada aplicativa), la lectura con join i18n en paginate/get/find, y la consistencia del contrato por estrategia (bajo `table`, el campo traducible NO se expone como mapa jsonb en DTO/GraphQL; se escribe/lee vía el flujo companion).

### Modified Capabilities

None. (El arreglo del contrato jsonb — que hoy DTO/GraphQL/`isAllowProperty` emiten para cualquier `isI18n` sin mirar la estrategia — se especifica como requirement ADDED de la capability nueva, framed desde `table`: "bajo `table` no se emite el contrato embedded". No se declara delta `MODIFIED` sobre `data-i18n-embedded-codegen` porque ese change sigue sin archivar — sus specs no están aún en `openspec/specs/` — y un `MODIFIED` sobre una base inexistente rompería el archive. Nota de proceso: los changes `add-i18n-embedded-codegen` y este deberían archivarse para sincronizar sus specs.)

## Impact

- **Dominio/helpers**: nuevo `src/generator/domain/i18n-table.ts` (clon de `custom-field-value.ts` — nombre de tabla/símbolo, columnas fijas, unique compuesto — pero FK SIN `.references()`); `template-engine.ts` registra el namespace `i18nTable`; `relations-builder.ts` registra la relación de lectura padre→companion (con query real, no el stub de custom-field-value).
- **Templates**: nuevo `…-drizzle-…-i18n.schema.ts.eta` (companion); handlers `create`/`update`/`delete` (i18n-aware, split base↔companion, `translated_locales`, cascada); `paginate`/`get`/`find` (join + `Content-Language`); DTO/GraphQL/`isAllowProperty` (respetar `i18nStrategy`).
- **Planner**: `back.handler.ts` — nuevo `getI18nTableExcludedFiles(schema)` en los 4 puntos donde hoy vive `getCustomFieldValueExcludedFiles` (excluye la companion cuando `i18nStrategy !== 'table'` o no hay campos i18n).
- **Tests**: nuevos tests de render (companion schema, CRUD i18n-aware, join lectura, contrato por estrategia) y acotar `i18n-dead-branches-removed.test.ts` cuando se emitan referencias i18n reales de table (repository/service companion). Runner Mocha+Chai.
- **Dependencia runtime (consumidor)**: `CoreAddI18nConstraintService` / `CoreGetContentLanguageObjectService` / `@ContentLanguage()` — verificado que existen y están cableados en el core-back del consumidor.
- **Fuera de alcance**: la UI de gestión de traducciones (frontend, otro change en el repo consumidor); la adaptación y regeneración de `country` (consumidor); la migración de `tools/custom-field-group`.
