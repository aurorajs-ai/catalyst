## MODIFIED Requirements

### Requirement: Convención de i18n de datos para label_i18n, search_text y translated_locales

Todo recurso de dato traducible del dominio de campos personalizados (`custom_field_group`, `custom_field_definition`, `custom_field_option`) SHALL declarar su etiqueta traducible en el YAML como un campo `label` con `isI18n: true` — nunca enumerando a mano las columnas técnicas — y el generador SHALL derivar de esa declaración `label_i18n` (mapa jsonb por locale, solo para display), `label_i18n_search_text` (texto plano que concatena todos los locales presentes, usado en búsqueda general vía `iLike`; el sufijo `_i18n_search_text` es por campo, para evitar colisiones cuando un agregado tiene varios campos traducibles) y `translated_locales` (array `varchar(10)[]` de los locales efectivamente presentes en `label_i18n`). El naming físico de esas columnas es el que fija `data-i18n-conventions` y MUST NOT derivarse con un `snakeCase()` genérico, que produciría `label_i_18_n`. Leer un `label_i18n` en un locale ausente MUST hacer fallback a un locale disponible en lugar de devolver vacío. La validación de los locales contra el catálogo de idiomas activos y el recálculo de las columnas derivadas SHALL enrutarse por el servicio de framework `CoreI18nEmbeddedService`, no por servicios hand-written por agregado.

#### Scenario: Falta el label en el locale solicitado

- **WHEN** se solicita el `label` de una definición en un locale para el que no existe traducción
- **THEN** la resolución hace fallback a un locale disponible en `translated_locales` en lugar de devolver una cadena vacía

#### Scenario: search_text concatena todos los locales

- **WHEN** una definición tiene `label_i18n` con traducciones en `es` y `en`
- **THEN** su `label_i18n_search_text` contiene el texto de ambos locales, permitiendo que una búsqueda general en cualquiera de los dos idiomas encuentre el recurso

#### Scenario: La declaración es isI18n, no columnas a mano

- **WHEN** se inspecciona el YAML de cualquiera de los tres agregados del dominio
- **THEN** declara un campo `label` con `isI18n: true`
- **AND** NO declara `labelI18n`, `searchText` ni `translatedLocales` como propiedades del agregado

#### Scenario: El naming físico no descompone el número

- **WHEN** se inspecciona la tabla de cualquiera de los tres agregados
- **THEN** sus columnas son `label_i18n` y `label_i18n_search_text`
- **AND** ninguna se llama `label_i_18_n` ni `search_text`

#### Scenario: La validación de locales vive en el framework

- **WHEN** un handler de creación o actualización persiste un `label_i18n`
- **THEN** valida sus locales contra el catálogo activo mediante `CoreI18nEmbeddedService.assertActiveLocales`
- **AND** no existe en el repositorio ningún servicio i18n hand-written por agregado que duplique esa lógica

### Requirement: Las definiciones `select`/`multiselect` se respaldan en un catálogo de opciones propio

Una `custom_field_definition` de `type: select` o `type: multiselect` SHALL respaldarse en un catálogo de `custom_field_option` propio de esa definición. Cada opción SHALL declarar un `code` máquina y una etiqueta traducible declarada como `label` con `isI18n: true`, de la que el generador deriva `label_i18n` y `label_i18n_search_text` (texto plano para búsqueda). El valor de una definición `select` SHALL referenciar una única opción (`value_option_id`); el de `multiselect` SHALL referenciar un array de opciones (`value_option_ids`).

#### Scenario: Una opción se crea con code, label_i18n y label_i18n_search_text

- **WHEN** un administrador crea una opción para una definición `select`
- **THEN** la opción persiste `code`, `label_i18n` (mapa por locale) y `label_i18n_search_text` (texto plano)

#### Scenario: Un valor multiselect referencia múltiples opciones

- **WHEN** se guarda un valor para una definición `multiselect` seleccionando dos opciones
- **THEN** `value_option_ids` persiste ambos identificadores como array
