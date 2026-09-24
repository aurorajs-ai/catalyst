# custom-fields Specification

## Purpose
TBD - created by archiving change add-custom-fields. Update Purpose after archive.
## Requirements

### Requirement: El grupo de campos personalizados es una sección visual y una unidad de reutilización

Un `custom_field_group` SHALL representar tanto una sección visual del formulario como la unidad de reutilización de sus campos entre entidades. Un grupo SHALL asociarse a N entidades mediante el array de valores `entity_types` en el propio grupo, donde cada valor es el `aggregateName` de la entidad consumidora (p. ej. `IamTag`); una misma definición de campo, al pertenecer a un grupo compartido, queda disponible para todas las entidades asociadas a ese grupo sin duplicar su definición. La resolución SHALL ser fail-closed: un grupo aflora a una entidad si y sólo si el `aggregateName` de esa entidad está contenido en `entity_types` (array-contains, Postgres `@>`); un `entity_types` NULL o vacío significa "asociado a ninguna entidad". La asociación ya NO SHALL modelarse con la tabla pivote `custom_field_group_entity`.

#### Scenario: Un grupo se asocia a varias entidades

- **WHEN** un administrador asigna `entity_types = ['IamTag', 'IamAccount']` a un `custom_field_group`
- **THEN** las definiciones del grupo quedan disponibles para ambas entidades sin crear una copia de la definición por entidad

#### Scenario: Eliminar la asociación de una entidad no afecta a otras entidades del mismo grupo

- **WHEN** se elimina un `aggregateName` de `entity_types` (p. ej. se pasa de `['IamTag', 'IamAccount']` a `['IamAccount']`)
- **THEN** las demás entidades cuyo `aggregateName` sigue en el array continúan viendo las definiciones del grupo sin cambios

#### Scenario: Un grupo sin entidades asociadas no aflora a ninguna (fail-closed)

- **WHEN** un `custom_field_group` tiene `entity_types` NULL o vacío
- **THEN** la resolución por array-contains no devuelve ese grupo para ninguna entidad, y sus definiciones no afloran en ningún formulario consumidor

### Requirement: Una definición de campo personalizado pertenece a exactamente un grupo y declara un tipo del conjunto soportado

A `custom_field_definition` SHALL belong to exactly one `custom_field_group` (BR-TOOLS-CUSTOM-FIELD-001) and SHALL declare a `type` from the supported set: `text`, `number`, `date`, `boolean`, `select`, `multiselect`, `encrypted`. A type outside that set MUST be rejected when the definition is created.

`type` is fixed at creation and immutable afterward: an update carrying `type` MUST be rejected, and the stored type MUST NOT change. Changing it would leave existing rows in the old value column, unreadable under the new one.

`encrypted` is the type for a value that must be stored as ciphertext and never returned by the API, such as a credential. Its storage and read contract is owned by `custom-field-value-generation`, and its capture by `custom-field-value-frontend`.

#### Scenario: Crear una definición sin grupo se rechaza

- **WHEN** an administrator tries to create a `custom_field_definition` without `groupId`
- **THEN** the admin API rejects the operation with a validation error

#### Scenario: Crear una definición con un tipo fuera del conjunto soportado se rechaza

- **WHEN** an administrator tries to create a definition with `type: 'json'` (outside the supported set)
- **THEN** the admin API rejects the operation with a validation error

#### Scenario: An encrypted definition is accepted

- **WHEN** an administrator creates a definition with `type: ENCRYPTED` in a group
- **THEN** the admin API creates it, and reading it back returns `type: ENCRYPTED`

#### Scenario: Updating a definition's type is rejected

- **WHEN** an administrator tries to update an existing definition's `type`
- **THEN** the admin API rejects the operation, and reading the definition back still returns its original `type`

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

Una `custom_field_definition` de `type: select` o `type: multiselect` SHALL respaldarse en un catálogo de `custom_field_option` propio de esa definición. Cada opción SHALL declarar un `code` máquina y una etiqueta traducible declarada como `label` con `isI18n: true`, de la que el generador deriva `label_i18n` y `label_i18n_search_text` (texto plano para búsqueda). El valor de una definición `select` SHALL referenciar una única opción (`value_option_id`); el de `multiselect` SHALL referenciar un array de opciones (`value_option_ids`).

#### Scenario: Una opción se crea con code, label_i18n y label_i18n_search_text

- **WHEN** un administrador crea una opción para una definición `select`
- **THEN** la opción persiste `code`, `label_i18n` (mapa por locale) y `label_i18n_search_text` (texto plano)

#### Scenario: Un valor multiselect referencia múltiples opciones

- **WHEN** se guarda un valor para una definición `multiselect` seleccionando dos opciones
- **THEN** `value_option_ids` persiste ambos identificadores como array

### Requirement: La administración de campos personalizados usa los permisos por-agregado que emite el generador

Cada agregado de la capacidad (`custom_field_group`, `custom_field_definition`, `custom_field_option`, `custom_field_entity`) SHALL gobernar sus operaciones con los permisos por-agregado que el CLI genera por defecto — `tools.customFieldGroup.<op>`, `tools.customFieldDefinition.<op>`, `tools.customFieldOption.<op>`, `tools.customFieldEntity.<op>` — donde `<op>` es `create` para crear (singular y bulk), `update` para editar, `delete` para eliminar, y `get` para leer (`find`/`find-by-id`/`get`/`paginate`). NO SHALL existir un permiso unificado `customField.manage` (retirado: la administración se gobierna con los permisos que el generador ya emite y siembra, sin override a mano). Su asignación a un rol sigue el flujo manual estándar del panel IAM (sin grant automático).

#### Scenario: Un usuario sin el permiso de escritura del agregado no puede administrarlo

- **WHEN** un usuario sin `tools.customFieldDefinition.create` intenta crear un `custom_field_definition`
- **THEN** la operación se rechaza por autorización insuficiente

#### Scenario: Los permisos son por-agregado, no transversales

- **WHEN** un usuario con `tools.customFieldDefinition.create` intenta crear un `custom_field_option`
- **THEN** la operación se rechaza: el permiso de un agregado no autoriza otro

### Requirement: La lectura de definiciones/grupos/opciones requiere el permiso `get` por-agregado

La **lectura** (`find`/`find-by-id`/`get`/`paginate`) de cada agregado de la capacidad SHALL requerir su permiso `get` por-agregado (`tools.customFieldDefinition.get`, `tools.customFieldOption.get`, `tools.customFieldGroup.get`) — el default del generador. La lectura ya NO está abierta a cualquier cuenta autenticada; un consumidor que necesite renderizar formulario o columnas de campos personalizados SHALL tener el permiso `get` del agregado correspondiente.

#### Scenario: Un usuario sin el permiso get no puede leer las definiciones

- **WHEN** un usuario autenticado sin `tools.customFieldDefinition.get` lista las definiciones
- **THEN** la operación se rechaza por autorización insuficiente

#### Scenario: Un usuario con el permiso get lee las definiciones para consumirlas

- **WHEN** un usuario con `tools.customFieldDefinition.get` lista las definiciones asociadas a una entidad
- **THEN** obtiene las definiciones (para renderizar formulario/columnas) sin error de autorización

### Requirement: Convención de i18n de datos para label_i18n, label_i18n_search_text y translated_locales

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

### Requirement: La asociación grupo↔entidad se administra desde el formulario del grupo con un catálogo curado autorregistrado

El formulario de `custom_field_group` (alta y edición) SHALL exponer un control de selección múltiple para administrar `entity_types`, sin requerir una pantalla CRUD separada. Las opciones del control SHALL alimentarse de un catálogo de entidades habilitadas para campos personalizados modelado como un agregado propio, `ToolsCustomFieldEntity` (`entityType` varchar único, `label` opcional, `isActive` booleano), y no como una entrada key-value. Cada BC consumidor SHALL autorregistrarse en dicho catálogo al arrancar, a través de un puerto cross-BC de escritura (`IToolsCustomFieldEntityRegistrar`), de modo que ningún humano deba mantener sincronizado un seed manual. El registro SHALL ser idempotente (encontrar por `entityType`; crear si falta; si ya existe, actualizar el `label` solo si cambió) y NUNCA SHALL sobrescribir el `isActive` de una fila ya existente, de modo que una desactivación manual del operador sobreviva a los reinicios del BC registrador. La lectura del catálogo desde el formulario SHALL filtrar por `isActive: true`. La escritura del array `entity_types` en el grupo SHALL ser atómica: el valor entrante reemplaza por completo al persistido (no se hace un diff por índice), preservando la semántica de un array GIN.

#### Scenario: El administrador asocia entidades desde el formulario del grupo

- **WHEN** un administrador abre `/tools/custom-field-group/edit/:id`, selecciona `Tags` y `Accounts` en el control de selección múltiple y guarda
- **THEN** el grupo persiste `entity_types = ['IamTag', 'IamAccount']` en una sola operación, sin pasar por ninguna pantalla de asociaciones

#### Scenario: Un nuevo BC consumidor se autorregistra en el catálogo al arrancar

- **WHEN** un BC implementa su propio seeder de arranque (`OnApplicationBootstrap`) que invoca `IToolsCustomFieldEntityRegistrar.register('BusinessPartnerPortalBusinessPartner', 'Business Partners')`
- **THEN** la entidad aparece como opción en el control de selección múltiple del formulario del grupo sin que un humano añada una fila de catálogo a mano

#### Scenario: Guardar el array reemplaza el valor completo, no un diff por índice

- **WHEN** un grupo con `entity_types = ['IamTag', 'IamAccount']` se guarda con `entity_types = ['IamAccount']`
- **THEN** la columna persiste exactamente `['IamAccount']` (el handler trata el array como valor atómico y no deja índices huérfanos del array anterior)

#### Scenario: El registro en el arranque nunca reactiva una entidad desactivada por el operador

- **WHEN** un operador desactiva `IamTag` en la pantalla de administración de `custom-field-entity` y el BC registrador (`iam`) se reinicia
- **THEN** el registro de arranque encuentra la fila existente, actualiza el `label` si cambió, pero NO sobrescribe `isActive`, de modo que `IamTag` sigue inactivo y fuera del selector del formulario del grupo

### Requirement: Every hasCustomFields module registers its entity type at boot

For every module that declares `hasCustomFields: true`, the generator SHALL emit a boot-time provider. It registers the module's `entityType` (its `aggregateName`) in `tools`' custom-field entity registry through `IToolsCustomFieldEntityRegistrar`, following that port's contract: idempotent, and never overwriting `isActive`. No hand-written seeder is needed. A module without the flag SHALL NOT emit this provider. The registration SHALL reach `tools` only through the registrar token (HR-BRIDGES-002).

#### Scenario: A generated custom-field entity appears in the group selector

- **WHEN** the application boots with a generated `hasCustomFields` module
- **THEN** its `aggregateName` exists as an active row of the custom-field entity registry, and it is offered in the `entity_types` selector of the custom-field group form

#### Scenario: Registration survives an operator deactivation

- **WHEN** an operator deactivates the registered entity type and the application reboots
- **THEN** the boot registration leaves `isActive` false

#### Scenario: A module without the flag registers nothing

- **WHEN** a module does not declare `hasCustomFields`
- **THEN** no registration provider is generated for it and its `aggregateName` is not added to the registry

### Requirement: Groups and definitions carry the layout attributes the administrator controls

A `custom_field_group` SHALL declare:

- `isTab`, a non-null boolean whose column default is `false`: when `true`, the group renders in its own tab of the consuming entity's form (placement is owned by `custom-field-value-frontend`). The YAML declares `nullable: false`, so the generated create input requires it explicitly (`isTab: GraphQLBoolean!`) — the column default only reaches a row created outside that input (a migrated pre-existing row, a direct insert);
- `headerClasses`, a nullable string of CSS utility classes applied to the group's section header when the group is not a tab;
- `icon`, a nullable image URL of up to 2046 characters, shown next to the group's label. It is no longer an icon-set name;
- `sort`, whose NULL value places the group after every group with a `sort`, ties broken by `rowId`.

A `custom_field_definition` SHALL declare:

- `sort`, a nullable small unsigned integer that orders the definition inside its group, ascending, NULLs last, ties broken by `rowId`;
- `classes`, a nullable string of CSS utility classes merged over the definition's default width (merge owned by `custom-field-value-frontend`).

All five attributes SHALL be editable from the admin screens of their aggregate and SHALL be returned by the admin read API. Existing rows SHALL keep working after the change: `isTab` is `false` and every other new attribute is NULL.

#### Scenario: isTab must be sent explicitly on create

- **WHEN** an administrator opens the admin create form for a new `custom_field_group`
- **THEN** the `isTab` control starts unchecked (`false`), and submitting the form sends `isTab: false` explicitly — the generated create input declares `isTab: GraphQLBoolean!`, so a create call that omits `isTab` is rejected

#### Scenario: A group icon accepts an image URL

- **WHEN** an administrator saves a group with `icon` set to an `https://` image URL of 300 characters
- **THEN** the group is persisted and reading it back returns the same URL

#### Scenario: A definition is saved with its order and classes

- **WHEN** an administrator saves a definition with `sort: 2` and `classes: 'md:col-span-4 mb-4'`
- **THEN** reading the definition back returns `sort: 2` and `classes: 'md:col-span-4 mb-4'`

#### Scenario: Existing rows survive the migration

- **WHEN** the migration runs on a database with existing groups and definitions
- **THEN** every existing group has `isTab: false` and NULL `headerClasses`, and every existing definition has NULL `sort` and NULL `classes`
