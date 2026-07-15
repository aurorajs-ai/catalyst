# data-i18n-embedded-codegen

## ADDED Requirements

### Requirement: Reconocimiento de i18nStrategy a nivel aggregate

El generador SHALL reconocer una propiedad opcional `i18nStrategy` a nivel de aggregate con valores `embedded` o `table` y default `embedded`. El valor SHALL propagarse al template data (`buildOptions`) de modo que los templates puedan ramificar por estrategia. Un aggregate sin `i18nStrategy` declarada SHALL tratarse como `embedded`.

#### Scenario: Default embedded cuando no se declara

- **WHEN** un aggregate no declara `i18nStrategy`
- **THEN** el template data expone `i18nStrategy === 'embedded'`

#### Scenario: Valor explícito propagado

- **WHEN** un aggregate declara `i18nStrategy: table`
- **THEN** el template data expone `i18nStrategy === 'table'`

### Requirement: Emisión de columnas embedded para campos i18n

Para un aggregate con `i18nStrategy: embedded`, por cada propiedad marcada `isI18n: true` el generador SHALL emitir en el schema Drizzle de la tabla principal DOS columnas derivadas — `<campo>_i18n` de tipo `jsonb` y `<campo>_i18n_search_text` de tipo `text` — y NO SHALL emitir la columna escalar original del campo traducible. El generador SHALL emitir además una única columna `translated_locales` a nivel de fila.

#### Scenario: Un campo i18n emite sus columnas derivadas

- **WHEN** un aggregate `embedded` tiene una propiedad `label` con `isI18n: true`
- **THEN** el schema Drizzle contiene `label_i18n: jsonb('label_i18n')` y `label_i18n_search_text: text('label_i18n_search_text')`, no contiene una columna escalar `label`, y contiene una columna `translated_locales`

#### Scenario: Aggregate sin campos i18n no cambia

- **WHEN** un aggregate no tiene ninguna propiedad `isI18n: true`
- **THEN** el schema Drizzle emitido es idéntico al que se emitía antes de este cambio (sin columnas `_i18n` ni `translated_locales`)

### Requirement: Recálculo de search_text y translated_locales en escritura

Los handlers create y update generados para un aggregate `embedded` con campos i18n SHALL recalcular, antes de persistir, el `<campo>_i18n_search_text` de cada campo traducible (concatenación de los valores del mapa del campo) y `translated_locales` (unión de las claves de locale presentes en todos los campos i18n de la fila).

#### Scenario: Create recalcula search_text por campo

- **WHEN** se genera el handler create de un aggregate `embedded` con campos i18n `label` y `description`
- **THEN** el handler, antes de llamar al service, computa `label_i18n_search_text` y `description_i18n_search_text` a partir de sus respectivos mapas

#### Scenario: translated_locales es la unión de locales

- **WHEN** una fila tiene `label_i18n` con claves `{es, en}` y `description_i18n` con claves `{es, fr}`
- **THEN** el valor recalculado de `translated_locales` es la unión `[es, en, fr]`

### Requirement: La estrategia table queda reconocida pero no emitida

El modelo SHALL aceptar `i18nStrategy: table` como valor válido, pero este change NO SHALL emitir la tabla companion ni ninguna columna para esa estrategia. Un aggregate `table` con campos i18n SHALL excluir esos campos de la tabla principal sin emitir todavía su destino companion (emisión diferida a un change posterior).

#### Scenario: table no emite companion en este change

- **WHEN** un aggregate declara `i18nStrategy: table` con un campo `isI18n: true`
- **THEN** el generador no emite una tabla `<agregado>_i18n` (la emisión companion es de un change posterior) y no falla la generación
