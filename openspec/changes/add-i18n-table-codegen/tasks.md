# Tasks: add-i18n-table-codegen

Runner: `pnpm exec mocha "test/**/*.test.ts"` (acotable). El test lee `.eta` de `src` (ts-node) — no requiere `pnpm build` para tests; `pnpm build` para smoke con `./bin/dev.js`. Gotcha Eta: `<% /* */ -%>` (no `<%_ _%>`) antes de líneas indentadas.

## 1. Helper de dominio i18n-table (TDD)

- [x] 1.1 TEST primero: `test/generator/domain/i18n-table.test.ts` — dado un aggregate `table` con campos i18n, el helper produce nombre de tabla `<bc>_<module>_i18n`, símbolo Drizzle, columnas fijas (id, rowId, `<module>Id`, langId, timestamps) + una por campo i18n, unique compuesto `(<module>Id, langId)`, y las expresiones Drizzle de FK SIN `.references()`. Casos: 1 y 2 campos i18n.
- [x] 1.2 Implementar `src/generator/domain/i18n-table.ts` (clon de `custom-field-value.ts` PERO FK sin `.references()`; reusa `getI18nProperties`/`getNotI18nProperties` y los mappers de tipo existentes). Registrar el namespace `i18nTable` en `src/generator/engine/template-engine.ts` (espejo de `customFieldValue`/`i18nEmbedded`).

## 2. Companion schema template + gate de emisión (TDD)

- [x] 2.1 TEST primero (patrón `drizzle-schema-template.test.ts`): render de la companion `…-i18n.schema.ts.eta` desde un aggregate `table` → contiene la tabla `<bc>_<module>_i18n` con sus columnas, unique compuesto, y FK sin `.references()`. Y test: aggregate `embedded`/sin i18n → la companion NO se emite (via excludedFiles).
- [x] 2.2 Crear el template companion + gate en back.handler (4 puntos). BONUS: arreglada variante del bug lodash en indexesManager (nombre de TABLA common_country_i18n→common_country_i_18_n) (clon del de custom-field-value). Añadir `getI18nTableExcludedFiles(schema)` y engancharlo en `back.handler.ts` en los 4 puntos donde vive `getCustomFieldValueExcludedFiles` (excluir cuando `i18nStrategy !== 'table'` o sin campos i18n).

## 3. Contrato por estrategia — arreglo del bug heredado (TDD)

- [x] 3.1 TEST primero: render DTO/GraphQL de un aggregate `table` con campo `isI18n` `name` → `name` es escalar (String), NO `nameI18n: JSON`. Y test de NO-REGRESIÓN: aggregate `embedded` con `label` → `labelI18n: JSON` intacto.
- [x] 3.2 Ramificado por `i18nStrategy` en DTO(4)/GraphQL/isAllowProperty/field-schema; en table el campo i18n cae por el camino escalar genérico (como legacy); embedded no-regresión (no solo `isI18n`) en: DTO create/update (`*.dto.ts.eta`), GraphQL type+inputs (`*.graphql.eta`), y `isAllowProperty` (`property-mappers.ts`). Bajo `table`, el campo va como su tipo escalar; bajo `embedded`, el contrato jsonb actual. `translated_locales` nunca en el input.

## 4. CRUD i18n-aware por Content-Language (TDD)

- [x] 4.1 TEST primero: render de `create`/`update`/`delete` de un aggregate `table` con campos i18n → langId del header (`@ContentLanguage()`), split base↔companion; create añade traducción si la base existe (union en `translated_locales`) o crea base+companion; update escribe companion por `(id, langId)`; delete = cascada aplicativa si idioma base, o borra solo la companion + quita locale si no.
- [x] 4.2 Implementado: repo companion (barrel-export condicional; alta manual en <Bc>Repositories como el repo padre) + @ContentLanguage por controllers/resolvers→handlerMeta.meta + handler resuelve/ramifica + services split base↔companion + cascada aplicativa + Uuid.generate PK + translated_locales en schema base bajo table. Nota original del partial (análogo a `i18n-recompute.eta`) + su inclusión condicional (`it.i18nStrategy === 'table' && hasI18nProperties`) en los handlers create/update/delete. langId del header, mantenimiento de `translated_locales` (iso6392, valor del header — sin lookup), cascada aplicativa por `<module>Id` sin constraint. Idioma base para la regla de borrado = fallback del backend (`APP_FALLBACK_LANG`), confirmar al implementar.

## 5. Lectura con join i18n (TDD)

- [x] 5.1 TEST primero: render de `paginate`/`get`/`find` de un aggregate `table` → exigen `Content-Language` e inyectan el join a la companion vía `CoreAddI18nConstraintService`.
- [x] 5.2 Implementado: @ContentLanguage en controllers/resolvers de lectura; handlers exigen header + CoreAddI18nConstraintService.add (Drizzle-native); relación padre→companion con query real; flatten de la fila companion→escalares del padre en el service (Pick, ?.[0]??{}). : los handlers de lectura consumen la maquinaria i18n del core-back; `relations-builder.ts` registra la relación de lectura padre→companion (clon de `buildCustomFieldValueRelationEntry`) con query REAL (no el stub `[]` de custom-field-value).

## 6. Verificación y gate

- [x] 6.1 Reapuntado el candado en `i18n-embedded-schema.test.ts` (codificaba el viejo 'table no emite translated_locales' → ahora asevera D4). `i18n-dead-branches-removed.test.ts` si la companion emite referencias que hoy matchea el regex legacy (solo si hace falta; verificar verde primero).
- [x] 6.2 Suite completa 1693 passing + build limpio + lint 0 errores; compile-check keystone (ts-morph typecheck real del TS emitido) añadido `pnpm exec mocha "test/**/*.test.ts"` sin regresiones + `pnpm build` + `pnpm lint` 0 errores. Smoke opcional: `./bin/dev.js generate` de un módulo `table` y revisar output.
- [x] 6.3 `judgment-day` (2×opus, 2 rondas + guard-hardening). R1: pipeline table NO compilaba (flatten TS2322, translated_locales TS2339/2353, sin re-join, bulk huérfanas, tests solo render-string) → fix (D6b nullable read, genéricos repo, re-join, cascada, compile-check). R2: código APROBADO por ambos; Juez A halló huecos de guard (repo-generic/bulk sobrevivían a mutación) → cerrados + mutation-proven (verificado independientemente). Superficie seguridad no tocada (codegen). Original: `judgment-day` (dual review ciego, contexto fresco) sobre el diff; auditar calidad de tests (¿fallaría cada test si se rompe la emisión?), el split base↔companion, la cascada y el contrato por estrategia; corregir hallazgos confirmados antes del PR. Superficie de seguridad: codegen (endpoints generados ya con `@Auth`) → sin `/security-review` salvo que el review revele lo contrario.
