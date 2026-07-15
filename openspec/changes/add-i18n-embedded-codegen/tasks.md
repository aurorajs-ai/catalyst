# Tasks: add-i18n-embedded-codegen

Runner: `pnpm exec mocha "test/**/*.test.ts"` (acotable por fichero). Tras editar `src/templates/**` o `src/generator/**`, `pnpm build` para que `dist/` refleje los cambios antes de un smoke con `./bin/dev.js`.

## 1. Modelo y propagación de i18nStrategy

- [x] 1.1 `i18nStrategy?: 'embedded' | 'table'` añadido a `ModuleDefinitionSchema` (model.ts, junto a `hasCustomFields`; no hay capa zod para esa interface, campo opcional TS es el precedente)
- [x] 1.2 `buildOptions` (handler-utils.ts) propaga `i18nStrategy: schema.i18nStrategy ?? 'embedded'` al template data

## 2. Helper de naming/columnas embedded (TDD)

- [x] 2.1 TEST primero: `test/generator/domain/i18n-embedded.test.ts` — 7 tests (labelI18n/label/shortDescriptionI18n → naming correcto; nunca label_i_18_n; translated_locales). RED verificado (módulo inexistente) → GREEN
- [x] 2.2 `src/generator/domain/i18n-embedded.ts`: `getI18nEmbeddedBaseName` (strip `/i18n$/i`), `getI18nEmbeddedColumnNames`, `buildI18nEmbeddedColumns`, `TRANSLATED_LOCALES_COLUMN`. `toSnakeCase` solo sobre base + sufijo literal; `DRIZZLE_COLUMNS.jsonb` genérico intacto

## 3. Emisión en el template del schema Drizzle (TDD)

- [x] 3.1 `test/codegen/backend/i18n-embedded-schema.test.ts` — 12 tests (embedded emite columnas derivadas + translated_locales, no escalar; no-regresión sin i18n; table excluye sin companion). RED verificado → GREEN
- [x] 3.2 Template Drizzle: `columnProperties` excluye campos `isI18n`; nueva lista `i18nEmbeddedProperties` (solo si embedded) emite 2 columnas/campo + `translated_locales` (`varchar(...).array()`, len 10 para BCP-47); helper expuesto como `it.i18nEmbedded` (espejo de `customFieldValue`). Rama table excluye sin companion
- [x] 3.3 Test de no-regresión incluido (aggregate sin i18n no emite `_i18n`/`translated_locales`). Suite completa 1423 passing

## 4. Recálculo en handlers create/update (TDD)

- [ ] 4.1 TEST primero: render del handler create de un aggregate `embedded` con campos i18n `label` y `description` → antes de la llamada al service, computa `label_i18n_search_text`/`description_i18n_search_text` y `translated_locales` (unión de claves). Igual para update
- [ ] 4.2 Crear `partials/i18n-recompute.eta` e incluirlo condicionalmente (`it.i18nStrategy === 'embedded' && it.filters.hasI18nProperties(...)`) en los templates de handler create y update, antes de la llamada al service. Decidir emplazamiento del recálculo (helper puro emitido vs servicio de framework) — preferencia: emitido sin dep nueva de core-back (Open Question D4)

## 5. Test-candado

- [ ] 5.1 Acotar el regex `DEAD_I18N_REFERENCE` de `test/codegen/backend/i18n-dead-branches-removed.test.ts` a las clases legacy realmente muertas (companion Sequelize-style), permitiendo `_i18n` / `_i18n_search_text` / `translated_locales`; verificar que sigue bloqueando la reintroducción del código legacy

## 6. Verificación end-to-end y gate

- [ ] 6.1 Smoke: `pnpm build` + generar un módulo de prueba con un campo `isI18n:true` (`./bin/dev.js generate back module …` sobre un fixture) y confirmar que el schema y los handlers emitidos compilan/tienen forma esperada
- [ ] 6.2 Suite completa en verde: `pnpm exec mocha "test/**/*.test.ts"` (baseline eran 1404 passing; no regresiones) + `pnpm lint`
- [ ] 6.3 `judgment-day` (dual review ciego, contexto fresco) sobre el diff del generador; auditar calidad de tests (¿fallaría cada test si se rompe la emisión?) y coherencia con el diseño; corregir hallazgos confirmados antes del PR
