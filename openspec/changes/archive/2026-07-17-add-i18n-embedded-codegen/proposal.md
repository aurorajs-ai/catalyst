# Proposal: add-i18n-embedded-codegen

## Why

El generador perdió el codegen de traducciones de datos al migrar del CLI legacy. Hoy `Property.isI18n` sobrevive en el modelo y los filtros pero está **muerto**: marcar un campo `isI18n: true` no cambia el schema emitido — el campo queda en la tabla principal, solo se excluye de índices y añade sufijo `I18n` a nombres de fichero (asumía una tabla companion que nunca se emite). En paralelo, el patrón i18n real en producción (`tools/custom-field-group`) es **manual**: un jsonb plano `labelI18n` más campos `searchText`/`translatedLocales` escritos a mano, que además dispara un bug de naming — `lodash.snakeCase('labelI18n')` produce la columna `label_i_18_n`. El change `centralize-langs` (repo `aurora-catalyst`) definió el contrato de cómo debe ser; su briefing es el input de esta propuesta.

## What Changes

- **Propiedad `i18nStrategy` a nivel aggregate** (`embedded | table`, default `embedded`) en el modelo del generador. Este change implementa SOLO `embedded`; `table` queda reconocida en el modelo pero su emisión es un change posterior.
- **Emisión embedded**: cuando un aggregate con `i18nStrategy: embedded` (o sin declararla, por defecto) tiene campos `isI18n: true`, el generador emite por cada campo traducible DOS columnas — `<campo>_i18n` (`jsonb`) y `<campo>_i18n_search_text` (`text`) — con el nombre **construido deliberadamente por el generador** (`<snake(campoBase)>_i18n`), NO pasando `<campo>I18n` por `lodash.snakeCase` (evita `label_i_18_n`). Más una columna `translated_locales` a nivel de fila (unión de locales presentes en cualquier campo i18n). El campo traducible original deja de emitirse como columna escalar en la tabla principal.
- **Recálculo generado en handlers**: los handlers create/update generados recalculan `<campo>_i18n_search_text` (concatenación de los valores del mapa) y `translated_locales` (unión de claves) en cada escritura, vía un partial/servicio de framework generalizado (N campos i18n → N `search_text` + 1 `translated_locales`).
- **Acotar el test-candado**: `test/codegen/backend/i18n-dead-branches-removed.test.ts` afirma hoy "cero referencias i18n en el output"; se reduce su regex a las clases legacy realmente muertas (companion Sequelize-style), permitiendo las columnas embedded nuevas.

Sin cambios **BREAKING**: `i18nStrategy` es opcional con default `embedded`; los aggregates sin campos `isI18n` no cambian su output. `tools/custom-field-group` (patrón manual actual) NO se migra ni se toca — su adopción del mecanismo nuevo es fuera de alcance.

## Capabilities

### New Capabilities

- `data-i18n-embedded-codegen`: reconocimiento de `i18nStrategy` a nivel aggregate y emisión embedded (columnas `<campo>_i18n` + `<campo>_i18n_search_text` con naming deliberado, columna `translated_locales`, y recálculo generado en los handlers create/update) para campos marcados `isI18n: true`.

### Modified Capabilities

- `db-naming-convention`: el naming de las columnas i18n embedded es una excepción deliberada al paso genérico por `lodash.snakeCase` — el generador construye `<snake(campoBase)>_i18n` en lugar de `snakeCase('<campo>I18n')`, cerrando el bug `label_i_18_n`.

## Impact

- **Modelo**: `src/generator/domain/model.ts` (`i18nStrategy` en `ModuleDefinitionSchema`), `src/generator/handlers/handler-utils.ts` (`buildOptions` propaga `i18nStrategy` al template data).
- **Naming/columnas**: nuevo helper (p. ej. `src/generator/domain/i18n-embedded.ts`) para construir las columnas derivadas; el builder genérico `DRIZZLE_COLUMNS.jsonb` (`config.ts`) NO se toca (sigue sirviendo jsonb normales como `settings`).
- **Templates**: el loop del schema Drizzle (`…/infrastructure/drizzle/…-drizzle-…schema.ts.eta`) separa los campos `isI18n` y emite sus columnas derivadas; nuevo partial de recálculo consumido por los handlers create/update (`…/application/{create,update}/…handler.ts.eta`).
- **Tests**: acotar `i18n-dead-branches-removed.test.ts`; nuevo fixture/schema con `i18nStrategy: embedded` + campo `isI18n:true` para verificar la emisión (Mocha+Chai, patrón render-and-assert).
- **Dependencia**: la propiedad `i18nStrategy` se añade en paralelo a `aurora-json-schema` (aurora-2.0.json) — ya realizada; el CLI lee el YAML directamente, así que no hay acoplamiento de runtime con el schema JSON (solo autocompletado del editor).
- **Fuera de alcance**: estrategia `table` (companion), la UI de gestión de traducciones, y la migración de `tools/custom-field-group`. El precedente idiomático para `table` (change futuro) es clonar el patrón `hasCustomFields`/`custom-field-value.ts`, NO portar el `.eta` legacy de Sequelize.
