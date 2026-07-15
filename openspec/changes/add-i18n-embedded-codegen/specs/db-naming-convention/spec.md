# db-naming-convention (delta)

## ADDED Requirements

### Requirement: i18n embedded columns emit deliberate physical names

Las columnas i18n embedded SHALL nombrarse componiendo el helper canónico `toSnakeCase()` sobre el nombre BASE del campo más el sufijo literal `_i18n` / `_i18n_search_text` — es decir `` `${toSnakeCase(base)}_i18n` `` y `` `${toSnakeCase(base)}_i18n_search_text` `` — donde `base` es el nombre del campo sin el sufijo `I18n` si lo trae. El generador SHALL NOT derivar estos nombres pasando el nombre completo del campo (p. ej. `labelI18n`) por `toSnakeCase()` directamente, porque `lodash.snakeCase('labelI18n')` produce `label_i_18_n` (trata la frontera dígito↔letra como palabra). Esta es una composición sobre el helper canónico, no una regla de naming paralela: el lado lógico permanece camelCase y el físico snake_case, consistente con el resto de la convención.

#### Scenario: labelI18n no produce label_i_18_n

- **WHEN** un campo se llama `labelI18n` (o `label`) y es `isI18n: true` en un aggregate `embedded`
- **THEN** las columnas físicas emitidas son `label_i18n` y `label_i18n_search_text`, nunca `label_i_18_n` ni `label_i_18_n_search_text`

#### Scenario: nombre base multi-palabra conserva snake_case

- **WHEN** un campo se llama `shortDescriptionI18n` y es `isI18n: true`
- **THEN** las columnas físicas son `short_description_i18n` y `short_description_i18n_search_text`
