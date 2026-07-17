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

- [x] 4.1 `test/codegen/backend/i18n-recompute-handlers.test.ts` — 13 tests (create y update computan `<campo>I18nSearchText` por campo + `translatedLocales` unión, null-safe). RED verificado → GREEN
- [x] 4.2 `partials/i18n-recompute.eta` inline (sin dep nueva de core-back, D4 resuelta), incluido condicional en handlers create/update; usa `it.i18nEmbedded` para alinear claves con el schema (`payload.labelI18n`); `?? {}` null-safe

## 5. Test-candado

- [x] 5.1 NO-OP verificado: el test-candado sigue VERDE sin tocarlo — los identificadores nuevos (`i18nRecompute`, `I18nSearchText`, `translatedLocales`) no matchean el regex de clases legacy muertas. No hizo falta acotar

## 6. Verificación end-to-end y gate

- [x] 6.1 `pnpm build` limpio; la emisión end-to-end está cubierta por los 32 tests de render (schema + handlers + helper) que ejercitan las plantillas reales vía el pipeline de template-data. Generate-a-disco real diferido al regenerar un módulo i18n (country) en el repo consumidor — el wiring de escritura/oclif no se tocó
- [x] 6.2 Suite completa 1436 passing (baseline 1404 + 32 nuevos, 0 regresiones); `pnpm lint` 0 errores (58 warnings preexistentes)
- [x] 6.3 `judgment-day` (2×opus, 4 rondas). R1: CRITICAL casing de clave + input sin tipar mapa + update parcial destructivo + tests tautológicos → arreglado (D7/D8). R2: recompute faltaba en batch/bulk/upsert → arreglado. R3: OR en guarda de translated_locales borraba locales en bulk parcial multi-campo → arreglado (OR→AND). R4: ambos APPROVED. Superficie de seguridad no tocada (codegen) → sin /security-review
