## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: La asociación grupo↔entidad se administra desde el formulario del grupo con un catálogo curado

El formulario de `custom_field_group` (alta y edición) SHALL exponer un control de selección múltiple para administrar `entity_types`, sin requerir una pantalla CRUD separada. Las opciones del control SHALL alimentarse de un catálogo curado de entidades habilitadas para campos personalizados, con forma `{ value: aggregateName, label: humanName }`. El catálogo SHALL residir en la capacidad key-value del BC `tools` (sembrado en el arranque vía `TOOLS_KEY_VALUE_SEEDER`), de modo que una entidad pueda habilitarse o deshabilitarse sin redesplegar. La escritura del array `entity_types` SHALL ser atómica: el valor entrante reemplaza por completo al persistido (no se hace un diff por índice), preservando la semántica de un array GIN.

#### Scenario: El administrador asocia entidades desde el formulario del grupo

- **WHEN** un administrador abre `/tools/custom-field-group/edit/:id`, selecciona `Tags` y `Accounts` en el control de selección múltiple y guarda
- **THEN** el grupo persiste `entity_types = ['IamTag', 'IamAccount']` en una sola operación, sin pasar por ninguna pantalla de asociaciones

#### Scenario: El catálogo de opciones proviene de key-value y es editable en runtime

- **WHEN** un operador añade una entrada `{ value: 'BusinessPartnerPortalBusinessPartner', label: 'Business Partners' }` al catálogo key-value
- **THEN** la nueva opción aparece en el control de selección múltiple del formulario sin necesidad de redesplegar la aplicación

#### Scenario: Guardar el array reemplaza el valor completo, no un diff por índice

- **WHEN** un grupo con `entity_types = ['IamTag', 'IamAccount']` se guarda con `entity_types = ['IamAccount']`
- **THEN** la columna persiste exactamente `['IamAccount']` (el handler trata el array como valor atómico y no deja índices huérfanos del array anterior)
