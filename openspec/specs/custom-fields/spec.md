# custom-fields Specification

## Purpose
TBD - created by archiving change add-custom-fields. Update Purpose after archive.
## Requirements

### Requirement: El grupo de campos personalizados es una sección visual y una unidad de reutilización

Un `custom_field_group` SHALL representar tanto una sección visual del formulario como la unidad de reutilización de sus campos entre entidades. Un grupo SHALL asociarse a N entidades mediante el M2M `custom_field_group_entity`; una misma definición de campo, al pertenecer a un grupo compartido, queda disponible para todas las entidades asociadas a ese grupo sin duplicar su definición.

#### Scenario: Un grupo se asocia a varias entidades

- **WHEN** un administrador asocia un `custom_field_group` a dos entidades distintas vía `custom_field_group_entity`
- **THEN** las definiciones del grupo quedan disponibles para ambas entidades sin crear una copia de la definición por entidad

#### Scenario: Eliminar la asociación de una entidad no afecta a otras entidades del mismo grupo

- **WHEN** se elimina la asociación `custom_field_group_entity` entre un grupo y una entidad
- **THEN** las demás entidades asociadas al mismo grupo siguen viendo sus definiciones sin cambios

### Requirement: Una definición de campo personalizado pertenece a exactamente un grupo y declara un tipo del conjunto soportado

Un `custom_field_definition` SHALL pertenecer a exactamente un `custom_field_group` y SHALL declarar un `type` de entre el conjunto soportado: `text`, `number`, `date`, `boolean`, `select`, `multiselect`. Un tipo fuera de ese conjunto MUST rechazarse en la creación o edición de la definición.

#### Scenario: Crear una definición sin grupo se rechaza

- **WHEN** un administrador intenta crear una `custom_field_definition` sin `groupId`
- **THEN** la API de administración rechaza la operación con un error de validación

#### Scenario: Crear una definición con un tipo fuera del conjunto soportado se rechaza

- **WHEN** un administrador intenta crear una definición con `type: 'json'` (fuera del conjunto soportado)
- **THEN** la API de administración rechaza la operación con un error de validación

### Requirement: Separación entre `key` (máquina) y `label` (humano), con `key` inmutable

Todo grupo, definición y opción SHALL distinguir explícitamente su `key`/`code` máquina (estable, usada para resolver valores y opciones) de su `label` humano (traducible, mostrado en UI). La `key`/`code` MUST fijarse en la creación y MUST permanecer inmutable durante toda la vida del recurso; solo el `label` (vía `label_i18n`) SHALL ser editable.

#### Scenario: Renombrar el label no altera la key ni los valores persistidos

- **WHEN** un administrador actualiza el `label_i18n` de una definición ya en uso
- **THEN** la `key` de la definición no cambia y los valores ya persistidos para esa definición siguen resolviendo correctamente

#### Scenario: Intentar modificar la key tras la creación se rechaza

- **WHEN** un administrador envía una actualización que incluye un nuevo valor de `key` para una definición existente
- **THEN** la API de administración rechaza el cambio de `key` (campo inmutable)

### Requirement: Los valores numéricos se redondean a la escala configurada antes de persistir

Una `custom_field_definition` de `type: number` SHALL declarar un `scale` (número de decimales). Todo valor numérico SHALL redondearse a ese `scale` **antes** de persistirse en `value_number`, evitando el fallo de precisión de comparar dígitos de `toString()` de un float nativo sin redondear.

#### Scenario: Un valor con más decimales que la escala se redondea antes de guardar

- **WHEN** se guarda un valor `100/3` para una definición numérica con `scale: 2`
- **THEN** el valor persistido en `value_number` es `33.33`, no un valor sin redondear que exceda la precisión esperada

#### Scenario: Un valor dentro de la escala se persiste sin cambios

- **WHEN** se guarda un valor `10.5` para una definición numérica con `scale: 2`
- **THEN** el valor persistido es `10.50` sin alteración de magnitud

### Requirement: Las definiciones `select`/`multiselect` se respaldan en un catálogo de opciones propio

Una `custom_field_definition` de `type: select` o `type: multiselect` SHALL respaldarse en un catálogo de `custom_field_option` propio de esa definición. Cada opción SHALL declarar un `code` máquina, un `label_i18n` traducible y un `search_text` (texto plano para búsqueda). El valor de una definición `select` SHALL referenciar una única opción (`value_option_id`); el de `multiselect` SHALL referenciar un array de opciones (`value_option_ids`).

#### Scenario: Una opción se crea con code, label_i18n y search_text

- **WHEN** un administrador crea una opción para una definición `select`
- **THEN** la opción persiste `code`, `label_i18n` (mapa por locale) y `search_text` (texto plano)

#### Scenario: Un valor multiselect referencia múltiples opciones

- **WHEN** se guarda un valor para una definición `multiselect` seleccionando dos opciones
- **THEN** `value_option_ids` persiste ambos identificadores como array

### Requirement: El permiso global `customField.manage` gobierna la administración de campos personalizados

Toda operación de creación, edición, eliminación o reordenación de `custom_field_group`, `custom_field_definition`, `custom_field_option` o `custom_field_group_entity` SHALL requerir el permiso global `customField.manage`. Este permiso SHALL registrarse en el catálogo de permisos de IAM; su asignación a un rol sigue el flujo manual estándar del panel IAM (sin grant automático).

#### Scenario: Un usuario sin el permiso no puede administrar campos personalizados

- **WHEN** un usuario sin `customField.manage` intenta crear un `custom_field_definition`
- **THEN** la operación se rechaza por autorización insuficiente

#### Scenario: Un usuario con el permiso administra campos personalizados

- **WHEN** un usuario con `customField.manage` crea un `custom_field_group`
- **THEN** la operación se acepta y el grupo se persiste

### Requirement: La LECTURA de definiciones/grupos/opciones no requiere `customField.manage`

El permiso `customField.manage` SHALL gobernar únicamente las operaciones de **escritura** (crear/editar/eliminar/reordenar). La **lectura** (`get`/`paginate`) de `custom_field_group`, `custom_field_definition` y `custom_field_option` — necesaria para que cualquier consumidor renderice el formulario y las columnas de sus campos personalizados — SHALL estar disponible para cualquier cuenta autenticada SIN requerir `customField.manage`. Restringir también la lectura a `customField.manage` MUST evitarse: dejaría a los usuarios no-admin sin poder ver sus propios campos personalizados.

#### Scenario: Un usuario sin manage puede LEER las definiciones para consumirlas

- **WHEN** un usuario autenticado sin `customField.manage` lista las definiciones asociadas a una entidad que puede ver
- **THEN** obtiene las definiciones (para renderizar formulario/columnas) sin error de autorización

#### Scenario: Un usuario sin manage NO puede escribir definiciones

- **WHEN** ese mismo usuario intenta crear o editar una definición
- **THEN** la operación se rechaza por falta de `customField.manage`

### Requirement: Convención de i18n de datos para label_i18n, search_text y translated_locales

Todo recurso de dato traducible del dominio de campos personalizados (`custom_field_group`, `custom_field_definition`, `custom_field_option`) SHALL exponer `label_i18n` (mapa jsonb por locale, solo para display), `search_text` (texto plano que concatena todos los locales presentes, usado en búsqueda general vía `iLike`, sin sufijo `_i18n` porque no es un mapa) y `translated_locales` (array de los locales efectivamente presentes en `label_i18n`). Leer un `label_i18n` en un locale ausente MUST hacer fallback a un locale disponible en lugar de devolver vacío.

#### Scenario: Falta el label en el locale solicitado

- **WHEN** se solicita el `label` de una definición en un locale para el que no existe traducción
- **THEN** la resolución hace fallback a un locale disponible en `translated_locales` en lugar de devolver una cadena vacía

#### Scenario: search_text concatena todos los locales

- **WHEN** una definición tiene `label_i18n` con traducciones en `es` y `en`
- **THEN** su `search_text` contiene el texto de ambos locales, permitiendo que una búsqueda general en cualquiera de los dos idiomas encuentre el recurso
