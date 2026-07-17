# Design: add-i18n-embedded-codegen

## Context

Grounded contra el código real del generador (worktree `feat-i18n-embedded-codegen`). El input de diseño es el briefing `aurora-catalyst/openspec/changes/centralize-langs/briefings/aurora-catalyst-cli.md`; la exploración lo aterrizó y corrigió dos supuestos. Hechos verificados:

- `Property.isI18n` existe (`src/generator/domain/model.ts:215`) con filtros/predicados (`property-filters.ts`, `property-predicates.ts`) pero HOY está muerto: no excluye el campo de la tabla principal, solo de índices y añade sufijo `I18n` a ficheros. `indexesManager` recibe `isI18n: false` hardcodeado (`code-gen.ts:206-215`, template schema línea 107).
- El bug `label_i_18_n` NO se dispara vía el predicado `isI18n`, sino nombrando un campo `<x>I18n` y pasándolo por `DRIZZLE_COLUMNS.jsonb` → `toSnakeCase(property.name)` (`config.ts:332`). El patrón real (`tools/custom-field-group`) es manual: jsonb plano + `searchText`/`translatedLocales` a mano, sin `isI18n:true`.
- No existe `i18nStrategy` en el modelo (grep cero). Precedente de flag aggregate: `hasCustomFields` (`model.ts:336`).
- El schema Drizzle se emite en `…/infrastructure/drizzle/…-drizzle-…schema.ts.eta` (loop columnas líneas 69-97, filtro `isDrizzleColumn` línea 6). Los handlers create/update tienen el punto de inyección del recálculo antes de llamar al service.
- Tests: Mocha+Chai, patrón `render(template, data)` + aserción de string. Existe `i18n-dead-branches-removed.test.ts` (candado que afirma cero referencias i18n).

## Goals / Non-Goals

**Goals:**

- Reconocer `i18nStrategy` (aggregate, `embedded|table`, default `embedded`) en el modelo y propagarla al template data.
- Emitir, para campos `isI18n:true` en estrategia `embedded`: `<campo>_i18n` (jsonb) + `<campo>_i18n_search_text` (text) con naming deliberado, y `translated_locales` a nivel fila.
- Generar el recálculo de `search_text`/`translated_locales` en los handlers create/update.
- Acotar el test-candado sin perder su valor (seguir bloqueando las clases legacy muertas).

**Non-Goals:**

- Estrategia `table` (companion) — change posterior (clonar patrón `custom-field-value.ts`).
- La UI de gestión de traducciones — change posterior.
- Migrar `tools/custom-field-group` al mecanismo nuevo.
- Tocar `DRIZZLE_COLUMNS.jsonb` genérico (sigue sirviendo jsonb normales).

## Decisions

### D1. `i18nStrategy` en el modelo, default `embedded` (espejo de `hasCustomFields`)

Añadir `i18nStrategy?: 'embedded' | 'table'` a `ModuleDefinitionSchema` (`model.ts`, junto a `hasCustomFields`). `buildOptions` (`handler-utils.ts`) propaga `it.i18nStrategy = schema.i18nStrategy ?? 'embedded'` al template data (igual que ya propaga `isI18n`). Alternativa descartada: inferir la estrategia de la forma de los campos — implícito y frágil; un flag explícito es el precedente del repo.

### D2. Naming deliberado en un helper nuevo, sin tocar el builder jsonb genérico

Nuevo módulo `src/generator/domain/i18n-embedded.ts` (análogo a `custom-field-value.ts`) que, dado un campo `isI18n`, construye los nombres físicos `<toSnakeCase(base)>_i18n` y `<toSnakeCase(base)>_i18n_search_text` — donde `base` es el nombre del campo SIN sufijo `I18n` si lo trae (p. ej. `label` de `labelI18n`, o `label` de `label`). NO se pasa `<campo>I18n` por `toSnakeCase` (produciría `label_i_18_n`). `DRIZZLE_COLUMNS.jsonb` (`config.ts:332`) queda intacto — sirve jsonb "normales" como `settings`. Precedente de mitigación del mismo bug ya en el repo: `property-mappers.ts:476-480` (forzó `toCamelCase` en vez del nombre crudo).

### D3. El loop del template separa los campos i18n embedded

En `…-drizzle-…schema.ts.eta` (líneas 69-97), cuando `it.i18nStrategy === 'embedded'`: los campos `isI18n:true` se excluyen de la emisión escalar normal y, en su lugar, se emiten sus dos columnas derivadas (via el helper D2); una sola columna `translated_locales` (array de varchar) se emite a nivel aggregate. Cuando `i18nStrategy === 'table'` (no implementado aquí) esos campos se excluyen por completo de esta tabla — el loop debe estar preparado para ambas ramas aunque solo embedded emita.

### D4. Recálculo generado vía partial en los handlers

Nuevo partial (p. ej. `partials/i18n-recompute.eta`) incluido condicionalmente (`it.i18nStrategy === 'embedded' && it.filters.hasI18nProperties(...)`) en los templates de handler create y update, ANTES de la llamada al service. Recalcula por cada campo i18n su `<campo>_i18n_search_text = Object.values(<campo>_i18n).join(' ')` y `translated_locales = unión de Object.keys de todos los campos i18n`. Referencia de la lógica (no del emplazamiento): `tools-custom-field-i18n.service.ts` en el consumidor — pero generalizada a N campos. Open question: si el recálculo se emite inline en el handler o se apoya en un servicio de framework de `@aurorajs.dev/core-back`; se decide al implementar el partial (preferencia: helper puro emitido, sin dependencia nueva de core-back salvo que ya exista).

### D5. Acotar el test-candado, no eliminarlo

`i18n-dead-branches-removed.test.ts` reduce su regex `DEAD_I18N_REFERENCE` a las clases legacy realmente muertas (`I18nModel|I18nRepository|AddI18nConstraintService|repositoryI18n|ByIdI18nService|I18nLangId` — companion Sequelize-style), permitiendo las columnas nuevas (`_i18n`, `_i18n_search_text`, `translated_locales`). Sigue bloqueando la reintroducción del código legacy.

### D6. Test strategy (TDD)

Runner: `pnpm exec mocha "test/**/*.test.ts"` (acotable por fichero). TDD red→green: primero el test que renderiza un schema con `i18nStrategy: embedded` + campo `isI18n:true` y afirma que el schema Drizzle contiene `label_i18n: jsonb('label_i18n')` y `label_i18n_search_text: text('label_i18n_search_text')` (y NO `label_i_18_n`, y NO el campo escalar original); luego el test del recálculo en el handler; luego implementar. Fixture nuevo bajo `test/codegen/backend/__fixtures__/` o schema inline (patrón `drizzle-schema-template.test.ts`).

### D7. Contrato de entrada consistente vía `it.i18nEmbedded` (añadido tras judgment-day Ronda 1)

Judgment-day encontró que la emisión de columnas de BD era correcta pero el CONTRATO DE ENTRADA no: (a) las capas DTO/GraphQL/field-schema usan `toCamelCase(prop.name)` crudo, y `lodash.camelCase('labelI18n') === 'labelI18N'` (N mayúscula) — divergente de la clave `labelI18n` (n minúscula) que el schema Drizzle y el recálculo usan; y (b) el input tipa el campo por su `type` escalar (varchar→String), no como el mapa por-locale.

Resolución: **el helper `it.i18nEmbedded` es la ÚNICA fuente de los nombres i18n, en el lado físico Y en el lógico**. `${base}I18n` (n minúscula) es el camelCase correcto; `toCamelCase` produce el `labelI18N` roto (mismo bug lodash que en snake_case). Todas las capas que hoy usan `toCamelCase(prop.name)` para un campo `isI18n` deben enrutar por el helper:

- **DTO** (create/update/read): rama `if (prop.isI18n)` → clave `i18nEmbedded…i18nName` (`labelI18n`), tipo = el mismo mapeo que `jsonb` (Swagger `Object` / TS `Record<string,string>`|`any`), NO el del `type` escalar.
- **GraphQL** (type + inputs create/updateById/update): misma rama → clave `labelI18n`, tipo `JSON` (el scalar que ya usa `jsonb` en `GRAPHQL_TYPES`).
- **FieldSchema** (`makeScalarEntry` en `property-mappers.ts`): si `prop.isI18n`, `name` = helper i18nName y `type: 'jsonb'`.
- **`search_text` y `translated_locales` NUNCA entran en el input** (no son props YAML; se computan server-side vía D4). Preservarlo explícitamente al arreglar el naming — el fix es por-campo-`isI18n`, no "cualquier columna derivada".

### D8. Update parcial no destruye columnas derivadas (añadido tras judgment-day Ronda 1)

`update-by-id` opera sobre un diff parcial (`Obj.diff`); el recálculo incondicional del D4 pondría `search_text=''`/`translated_locales=[]` cuando un update no reenvía el mapa i18n, mientras el jsonb conserva datos → corrupción. El partial de recálculo en update SHALL computar el `search_text`/`translated_locales` de un campo i18n SOLO si ese campo viene presente en el payload (o computar sobre el estado fusionado `{...entity, ...payload}`), nunca pisando con vacío un campo ausente. En create no aplica (sin estado previo).

## Risks / Trade-offs

- [Reactivar el pipeline `isI18n` muerto choca con supuestos legacy] → No se reactiva el pipeline legacy (companion Sequelize); se construye la emisión embedded nueva y se acota el test-candado para distinguir lo nuevo de lo muerto.
- [Tests tautológicos (Ronda 1): aseveraban contra la salida del helper, no contra el contrato real del DTO] → los tests DEBEN renderizar DTO/GraphQL desde el MISMO schema y cruzar que la clave del input coincide con la que lee el handler y la que emite el Drizzle schema (contrato end-to-end), no solo el string del helper.
- [El helper de naming diverge de `toSnakeCase` y crea inconsistencia] → El helper USA `toSnakeCase` sobre el nombre BASE y añade el sufijo `_i18n` literal; es una composición sobre el helper canónico, no una regla de naming paralela. Se documenta en el delta de `db-naming-convention`.
- [Detección del nombre base cuando el campo ya se llama `labelI18n` vs `label`] → Regla explícita en el helper: si el nombre termina en `I18n` (case-insensitive), se recorta para el base; si no, se usa tal cual. Cubierto por tests con ambos nombres.
- [`translated_locales` colisiona con un campo de negocio homónimo] → Nombre reservado del framework; si un aggregate ya declara `translatedLocales`, el generador debe detectarlo (fuera de alcance del piloto; anotar como validación futura si aparece).

## Migration Plan

1. Modelo + propagación (`i18nStrategy` en `model.ts`, `handler-utils.ts`).
2. Helper de naming/columnas (`i18n-embedded.ts`) + tests unitarios del helper.
3. Template schema Drizzle: emisión de columnas derivadas (TDD con el test de render).
4. Partial de recálculo + inclusión en handlers create/update (TDD).
5. Acotar `i18n-dead-branches-removed.test.ts`.
6. Fixture/schema de test embedded end-to-end.

**Rollback**: `i18nStrategy` es opcional; sin campos `isI18n` el output no cambia. Revertir = quitar el helper + las ramas condicionales del template.

## Open Questions

- Emplazamiento del recálculo: partial inline puro vs servicio de framework en `@aurorajs.dev/core-back` (se decide al implementar D4; preferencia por helper emitido sin dep nueva).
- Nombre reservado `translated_locales`: validación anti-colisión con campo de negocio homónimo — diferida salvo que aparezca en un aggregate real.
