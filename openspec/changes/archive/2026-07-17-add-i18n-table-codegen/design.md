# Design: add-i18n-table-codegen

## Context

La estrategia `embedded` está en `main`. `table` persiste las traducciones en una companion `<agg>_i18n` (una fila por idioma). El patrón está **verificado contra el legacy `CommonCountry`** (`/Users/carlos/Projects/aurora/aurora`): el mismo `create`/`update`/`delete` sirve base y traducciones, distinguido por el header `Content-Language`; no hay endpoints de traducción dedicados. El core-back del consumidor YA provee la maquinaria de lectura i18n (`CoreAddI18nConstraintService`, `CoreGetContentLanguageObjectService`, `@ContentLanguage()`, cableados en `SharedModule`). El precedente de codegen a clonar es `hasCustomFields`/`custom-field-value.ts` (tabla satélite condicionada por flag de aggregate), con una divergencia clave: custom-field-value emite la FK al padre CON constraint de BD (`.references()`) — nosotros NO (soft-delete).

Estado a tener en cuenta: el change `add-i18n-embedded-codegen` está mergeado en `main` (código) pero **sin archivar** — sus delta specs no están en `openspec/specs/`. Por eso este change no declara `MODIFIED` sobre `data-i18n-embedded-codegen`.

## Goals / Non-Goals

**Goals:**

- Emitir la companion `<agg>_i18n` cuando `i18nStrategy: table` y hay campos `isI18n`.
- Hacer i18n-aware los handlers CRUD generados (create/update/delete) vía `Content-Language`, con split base↔companion, `translated_locales` y cascada aplicativa.
- Lectura con join i18n en paginate/get/find.
- Arreglar el contrato heredado: DTO/GraphQL/`isAllowProperty` respetan `i18nStrategy`.
- Unificar la columna denormalizada en `translated_locales` (misma que embedded).

**Non-Goals:**

- UI de traducciones (frontend, repo consumidor).
- Adaptar/regenerar `country` (consumidor).
- Migrar `tools/custom-field-group`.
- Archivar el change embedded (acción aparte).

## Decisions

### D1. `i18n-table.ts` clona `custom-field-value.ts` pero FK sin constraint

Nuevo `src/generator/domain/i18n-table.ts`: nombre de tabla `<bc>_<module>_i18n`, símbolo Drizzle análogo, columnas fijas (`id`, `rowId`, `<agg>Id`, `langId`, timestamps) + una columna por campo `isI18n` (su tipo escalar, vía los mappers existentes), unique compuesto `(<agg>Id, langId)`. La FK `<agg>Id` y `langId` se emiten SIN `.references()` (patrón `avoidConstraint`, divergencia deliberada de custom-field-value que sí pone `.references()` en su FK — línea ~162 de custom-field-value.ts). Motivo: soft-delete (un `ON DELETE CASCADE` de BD nunca dispararía sobre borrado lógico; la cascada la hace el handler). Registrado en `template-engine.ts` como namespace `it.i18nTable` (espejo de `customFieldValue`/`i18nEmbedded`).

### D2. Companion emitida por template nuevo, gateada por `excludedFiles`

Nuevo template `…/infrastructure/drizzle/…-drizzle-…-i18n.schema.ts.eta` (clon del de custom-field-value). `back.handler.ts` gana `getI18nTableExcludedFiles(schema)` (excluye la companion cuando `i18nStrategy !== 'table'` o no hay campos i18n), enganchado en los mismos 4 puntos donde hoy vive `getCustomFieldValueExcludedFiles`. El template principal del schema ya excluye los campos i18n en rama `table` (hecho en el change embedded) — no se toca.

### D3. CRUD i18n-aware por `Content-Language` (patrón legacy, sin endpoints nuevos)

Los handlers `create`/`update`/`delete` generados, cuando `i18nStrategy: table` y hay campos i18n:

- **`langId` del header** `Content-Language` (`@ContentLanguage()`), NUNCA del payload. El handler exige el header (BadRequest si falta), como el legacy.
- **create**: busca la fila base por `id`. Si no existe → crea base (`translated_locales = [<locale>]`) + fila companion(locale). Si existe → añade `<locale>` a `translated_locales` (unión) + crea fila companion; conflicto si el locale ya está.
- **update**: base (opcional) + fila companion por `(<agg>Id, langId)`.
- **delete**: si `<locale>` es el base (`environment`/fallback) → borra base + TODAS las companion (cascada aplicativa por `<agg>Id`, sin constraint); si no → borra solo la fila companion + quita `<locale>` de `translated_locales`.
- El split base↔companion (qué campos van a cada tabla) sale de `getI18nProperties`/`getNotI18nProperties`.

Se materializa con un partial nuevo (análogo a `i18n-recompute.eta`) incluido condicionalmente por `it.i18nStrategy === 'table' && hasI18nProperties`. Precedente de lógica: `common-create-country.service.ts` legacy.

**Refinamiento tras apply (mecanismo de persistencia, Ports/Adapters):** un handler/service de `@app/.../application/` NO puede tocar Drizzle directamente (`getConnection` es `protected` en `DrizzleCatalystRepository` — solo accesible desde una subclase de repositorio). Por tanto la escritura al companion va por un **repositorio companion nuevo** `<Bc>Drizzle<Module>I18nRepository extends DrizzleCatalystRepository`, que reutiliza SIN cambios los métodos genéricos `create`/`findById`/`updateById`/`deleteById`/`delete` con `findArguments: { <module>Id, langId }` (el propio `updateById` de la base class documenta este caso: "with i18n we use langId and id relationship with parent entity") y `delete({ queryStatement: { where: { <module>Id: { eq } } } })` para la cascada. Alcance real del slice: nuevo template de repositorio companion + inyección del repo en los **services** de create/update/delete (no solo handlers) + wiring del provider en `<bc>.module.ts`. NO requiere tocar core-back. El idioma de la operación (`langId`, `iso6392`) sale de `CoreGetContentLanguageObjectService.get(header)`; el idioma base para la regla de borrado, de `CoreGetFallbackLangService.get()` (ambos provistos por `SharedModule`).

**Entrada del header (resuelto en apply, precedente `@Timezone()`):** `@ContentLanguage()` es un param decorator — solo dispara en el boundary controller/resolver, NO en el `main()` de un handler `@Injectable` (llamada de método normal). Por eso los templates de **controller Y resolver** de create/update-by-id/delete-by-id (6 templates) añaden `@ContentLanguage() contentLanguage?: string` y lo threadean como string crudo en `handlerMeta.meta.contentLanguage` (exactamente como `@Timezone()` pasa su string); el **handler** lo resuelve con `CoreGetContentLanguageObjectService`, lo exige (`BadRequestException` si falta) y ramifica. `HandlerMeta.meta` (`Record<string,unknown>`) es el equivalente del `cQMetadata.meta` legacy.

**Registro del repo companion (resuelto en apply):** el array `<Bc>Repositories` (`@app/index.ts.eta`) y `<bc>.module.ts` son SCAFFOLD hand-maintained (preservados por `.origin`), NO regenerados — incluso el repo del PADRE se cablea a mano ahí. Por tanto el entregable regenerable del CLI es: (a) emitir el template del repo companion, (b) exportarlo del barrel `@app/__module_name__/index.ts.eta` condicionalmente bajo `table+i18n` (espejo del export del repo padre y del custom-field-value), (c) inyectarlo/usarlo en los services. El alta en `<Bc>Repositories`/`.module.ts` la hace el desarrollador, IGUAL que ya requiere el repo del padre — hay que DOCUMENTARLO en la skill/docs/archive-memo del consumidor.

**PK del companion**: `Uuid.generate()` (core-back) en el create service (el `id` base viene del payload del cliente; el del companion es server-managed).

### D4. `translated_locales` unificado con embedded, valor = iso6392

La columna denormalizada se llama `translated_locales` (misma que embedded, NO `availableLangs` del legacy) y **guarda códigos `iso6392`** (no langId UUID) en AMBAS estrategias, para que el frontend use una sola convención para el indicador "faltan traducciones". Alineado con el modelo de idiomas del frontend (`catalyst-langs`: "environment activa, catálogo describe por iso6392"). En `table` el valor a añadir/quitar es el `iso6392` que resuelve `CoreGetContentLanguageObjectService` del header `Content-Language` — sin lookup extra. En embedded ya son las claves del mapa jsonb (convención: iso6392) — no cambia, solo se documenta la convención. El autor NO declara la columna; la emite el generador. **Nota (resuelta en apply):** el template principal del schema hoy solo emite `translated_locales` para `embedded`; se extiende para emitirla también bajo `table` (mismo helper `buildTranslatedLocalesColumn`/`TRANSLATED_LOCALES_COLUMN`), sin tocar las columnas embedded existentes.

Alternativa descartada: langId UUID (lo que hacía el legacy) — obliga a jsonb keyed-by-UUID en embedded (ilegible) y a resolver langId→iso en cada lectura del frontend.

### D5. Lectura con join i18n

`paginate`/`get`/`find` generados, en `table`, exigen `Content-Language` e inyectan el join a la companion filtrado por idioma vía `CoreAddI18nConstraintService` (ya provisto). El listado se sirve normalmente en el idioma base/fallback (o `*` para todos), como el legacy. `relations-builder.ts` registra la relación de lectura padre→companion (clon de `buildCustomFieldValueRelationEntry`), pero con query REAL (custom-field-value la dejó como stub `[]`).

### D6b. Lectura nullable bajo table (resuelto tras judgment-day — RQB v2 LEFT join)

Judgment-day (+ verificación en `aurora-core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts:8-24`) confirmó que `CoreAddI18nConstraintService` hace **siempre LEFT JOIN LATERAL, nunca INNER** — no por preferencia, sino porque Drizzle RQB v2 (`relations: {rel: true|{where}}`) NO tiene equivalente al `required: true` de Sequelize (el legacy era INNER). El autor lo documenta como hueco conocido: para "solo filas con traducción" haría falta un `where EXISTS`, no este helper. El servicio estaba SIN cablear; somos su primer consumidor.

Consecuencia: al leer en un idioma sin traducción, la relación companion viene vacía → un campo i18n non-null (p.ej. `name`) no puede garantizarse. **Decisión: bajo `table`, los campos i18n son NULLABLE en el contrato de SALIDA** (tipo agregado / GraphQL `type` de lectura), independientemente de `nullable` del YAML; el **INPUT conserva la nullability del YAML** (crear/editar una traducción sigue exigiendo el campo si es requerido). Es la opción honesta y alineada con el motor; fallback-por-fila (consultar 2 idiomas) e INNER-vía-EXISTS se descartaron por construir por encima de lo que el motor deliberadamente no ofrece. UX real: el listado se navega en el idioma base (toda fila existe); el null solo aparece navegando un idioma no-traducido, señalado ya por el icono. Esto además hace que el flatten (`const {name}=row.<rel>?.[0] ?? {}` → `name: string|undefined`) compile contra el tipo de salida nullable.

### D6. Contrato por estrategia (arreglo del bug heredado)

DTO (create/update), GraphQL (type + inputs) e `isAllowProperty` (`property-mappers.ts`) pasan a comprobar `i18nStrategy`, no solo `isI18n`:

- `embedded`: comportamiento actual (campo expuesto como mapa jsonb `<campo>I18n`).
- `table`: el campo traducible se expone/escribe como su **tipo escalar** (es una columna de la companion, escrita vía el flujo por `Content-Language`) — NO como mapa jsonb. `translated_locales` no entra en el input (write-only server-side).

### D7. El footgun del borrado base

El legacy: borrar la traducción base borra el aggregate entero, incluidas las demás traducciones, sin aviso. Se mantiene ese comportamiento (coherencia con el patrón y con "el base es la identidad de la fila"), documentado explícitamente en la skill/docs. Proteger "no borrar base si hay otras traducciones" queda como posible mejora futura, no en este change.

### D8. Test strategy (TDD)

Runner: `pnpm exec mocha "test/**/*.test.ts"`. Red→green por bloque: (1) render de la companion schema (columnas, FK sin `.references()`, unique compuesto); (2) render de create/update/delete i18n-aware (langId del header, split, `translated_locales`, cascada); (3) render de paginate/get/find con join + Content-Language; (4) contrato por estrategia (table NO emite jsonb; embedded sí — test de no-regresión). Fixtures con `i18nStrategy: table` + campo `isI18n`. Acotar `i18n-dead-branches-removed.test.ts` si la companion emite referencias que hoy matchea el regex legacy.

## Risks / Trade-offs

- [Clonar custom-field-value arrastra su FK-con-constraint] → D1 diverge explícitamente (sin `.references()`); test que verifica la ausencia de constraint.
- [El contrato heredado ya está en `main` (embedded emite jsonb para cualquier isI18n)] → D6 lo acota por estrategia; test de no-regresión para embedded + test de que table NO emite jsonb.
- [Divergencia de valor en `translated_locales` (iso vs langId) entre estrategias] → D4 fija iso6392 en ambas; embedded no cambia (ya son claves del mapa), table usa el locale del header.
- [`custom-field-value` dejó la relación de lectura como stub `[]`] → D5 exige query real; sin precedente ejecutable — mayor riesgo, cubierto por test de render + smoke.
- [Change embedded sin archivar] → no se declara MODIFIED sobre su spec; contrato-fix como ADDED en la capability nueva. Nota de proceso para archivar ambos.

## Migration Plan

1. `i18n-table.ts` + registro en template-engine + tests del helper.
2. Companion schema template + `getI18nTableExcludedFiles` en back.handler + tests de render.
3. Contrato por estrategia (D6) en DTO/GraphQL/isAllowProperty + tests (table sin jsonb, embedded no-regresión).
4. CRUD i18n-aware (create/update/delete) + partial + tests.
5. Lectura con join (paginate/get/find) + relations-builder + tests.
6. Acotar test-candado si aplica; suite completa + build + lint.

**Rollback**: `i18nStrategy` opcional; sin aggregates `table` el output no cambia. Revertir = quitar el helper/template/ramas condicionales.

## Open Questions

- Semántica exacta de "idioma base" en `table` para la regla de borrado/`translated_locales`: ¿`environment.lang.base` (frontend, no visible al backend) o `APP_FALLBACK_LANG` (backend)? El legacy usa el fallback del backend. Recomendación: usar el fallback del backend para la lógica server-side del borrado base; se confirma al implementar D3.
- Si el `delete-<module>s` (borrado bulk) debe disparar la cascada por cada id o queda fuera (el legacy solo cubre delete-by-id). Recomendación: cubrir bulk también por coherencia; decidir al implementar.
