# custom-field-value-generation Specification

## Purpose
TBD - created by archiving change add-custom-fields. Update Purpose after archive.
## Requirements

### Requirement: Activar el flag opt-in genera una tabla de valores propia con relación de primera clase

Un agregado consumidor que activa el flag opt-in de campos personalizados SHALL obtener, mediante generación, una tabla de valores propia (`<entidad>_custom_field_value`) con una fila por (entidad, definición) y una relación `customFieldValues` de primera clase, consumible por el Query DSL como cualquier otra relación `to-many` generada (EXISTS-style en `where`, carga en `relations`). Un agregado que NO activa el flag NO SHALL ver ningún cambio en su esquema, código generado o comportamiento de consulta.

#### Scenario: Activar el flag genera la relación customFieldValues

- **WHEN** un agregado activa el flag opt-in y se regenera
- **THEN** el agregado expone una relación `customFieldValues` consultable con `where: { customFieldValues: { ... } }` y `relations: { customFieldValues: true }`

#### Scenario: No activar el flag no cambia nada

- **WHEN** un agregado no activa el flag opt-in
- **THEN** su esquema, código generado y comportamiento de consulta permanecen idénticos a los de antes de introducir la capacidad

### Requirement: La tabla de valores tiene una FK real al agregado padre

La tabla `<entidad>_custom_field_value` generada SHALL declarar una foreign key real de tipo `uuid` hacia la fila padre de la entidad que activó el flag, garantizando integridad referencial nativa de Postgres (a diferencia de un modelo polimórfico sin FK). Borrar la fila padre SHALL comportarse según la política de borrado estándar del agregado (soft-delete vía `deletedAt`, sin huérfanos accesibles por el Query DSL).

#### Scenario: Un valor sin fila padre válida es rechazado

- **WHEN** se intenta persistir una fila de `<entidad>_custom_field_value` referenciando un `parentId` inexistente
- **THEN** la operación falla por violación de integridad referencial

#### Scenario: Borrar (soft-delete) el padre no deja valores huérfanos accesibles

- **WHEN** se hace soft-delete de una fila padre que tiene valores de campos personalizados asociados
- **THEN** esos valores dejan de ser accesibles a través de las consultas estándar del agregado padre, igual que el resto de sus relaciones

### Requirement: El tipo de la definición determina la columna de valor tipada usada

Cada valor persistido en la tabla de valores SHALL almacenarse en la columna tipada correspondiente al `type` de su `custom_field_definition`: `text→value_text`, `number→value_number`, `date→value_date`, `boolean→value_boolean`, `select→value_option_id`, `multiselect→value_option_ids`. Un valor NO SHALL persistirse en más de una columna de valor simultáneamente para la misma fila.

#### Scenario: Un valor de tipo boolean se persiste en value_boolean

- **WHEN** se guarda un valor `true` para una definición de `type: boolean`
- **THEN** el valor persiste en `value_boolean` y las demás columnas de valor de esa fila permanecen `null`

#### Scenario: Un valor de tipo date se persiste en value_date

- **WHEN** se guarda un valor de fecha para una definición de `type: date`
- **THEN** el valor persiste en `value_date` y las demás columnas de valor permanecen `null`

### Requirement: Una sola fila de valor por (padre, definición)

La tabla `<entidad>_custom_field_value` SHALL declarar una restricción **UNIQUE (`<padre>Id`, `definitionId`)**: existe como máximo una fila de valor por cada par (entidad padre, definición). Reenviar un valor para el mismo par SHALL actualizar la fila existente (upsert), nunca insertar una fila duplicada. Esto preserva la semántica funcionalmente `to-one` de la que dependen el filtrado EXISTS y la resolución.

#### Scenario: Reenviar un valor para el mismo par actualiza, no duplica

- **WHEN** se guarda un segundo valor para la misma (entidad, definición) que ya tenía un valor
- **THEN** la fila existente se actualiza y no se crea una segunda fila para ese par

### Requirement: Los campos `required` se validan al enviar los valores de la entidad

Una `custom_field_definition` con `required: true` SHALL exigir un valor no nulo al **enviar los valores** de campos personalizados de una entidad: un envío que deje sin valor una definición `required` de los grupos asociados a esa entidad MUST rechazarse. La obligatoriedad NO se exige atómicamente dentro del handler de creación del agregado padre (generado y ajeno a los campos personalizados); la consistencia cruzada entre alta del padre y envío de valores queda fuera de v1.

#### Scenario: Falta un valor requerido en el envío

- **WHEN** se envían los valores de campos personalizados de una entidad omitiendo (o enviando null) una definición `required` de un grupo asociado
- **THEN** el envío se rechaza indicando el campo requerido faltante

#### Scenario: Un campo no requerido puede omitirse

- **WHEN** se envían los valores omitiendo una definición con `required: false`
- **THEN** el envío se acepta

### Requirement: Los valores heredan los permisos de la entidad padre

Ningún valor de campo personalizado SHALL tener control de acceso propio (ACL por campo). El acceso de lectura/escritura a una fila de `<entidad>_custom_field_value` SHALL depender exclusivamente del permiso que el usuario ya tiene sobre la entidad padre: quien puede leer/editar la entidad puede leer/editar sus campos personalizados, y quien no puede, no accede a ninguno de sus valores.

#### Scenario: Quien no tiene permiso sobre la entidad padre no ve sus valores personalizados

- **WHEN** un usuario sin permiso de lectura sobre una entidad consulta esa entidad (o intenta acceder a sus valores de campos personalizados directamente)
- **THEN** la petición se rechaza igual que se rechazaría el acceso a cualquier otro campo de esa entidad, sin excepción para los campos personalizados

#### Scenario: Quien tiene permiso de edición sobre la entidad padre puede editar sus valores personalizados

- **WHEN** un usuario con permiso de edición sobre una entidad actualiza uno de sus valores de campo personalizado
- **THEN** la operación se acepta sin requerir un permiso adicional específico del campo

### Requirement: La definición de campo personalizado es resoluble desde el agregado consumidor sin acoplar sus capas internas

Un agregado consumidor SHALL poder resolver los metadatos de una `custom_field_definition` (para validar el tipo del valor entrante, fusionar columnas de búsqueda, etc.) sin que su capa `@app` importe directamente la capa `@app` del BC `tools` (HR-BRIDGES-001). El mecanismo concreto de materialización de esa referencia cross-BC es una decisión de diseño; el requisito observable es que la resolución exista y sea correcta, no roto el aislamiento entre BCs.

#### Scenario: El agregado consumidor valida un valor entrante contra la definición

- **WHEN** el agregado consumidor recibe un valor para persistir en su tabla de campos personalizados
- **THEN** puede resolver el `type`/`scale`/`required` de la definición correspondiente para validar el valor, sin que su código de aplicación importe módulos internos de `tools`

#### Scenario: Una definición desactivada o inexistente es detectada

- **WHEN** el agregado consumidor intenta resolver una `definitionId` que no existe (o pertenece a un grupo no asociado a esa entidad)
- **THEN** la resolución falla de forma explícita en lugar de asumir un valor por defecto silencioso

### Requirement: Los cambios de metadatos no destruyen valores existentes (lifecycle)

Ningún cambio de metadatos SHALL destruir valores ya persistidos. Hacer soft-delete de una definición con valores vivos SHALL retener los valores y marcar la definición inactiva (dejan de aflorar en consultas/formularios, pero no se borran). Desasociar un `custom_field_group` de una entidad (`custom_field_group_entity`) SHALL retener los valores existentes de esa entidad para las definiciones del grupo y dejar de aflorarlos; re-asociar el grupo SHALL volver a mostrarlos. La destrucción de valores huérfanos es una acción administrativa deliberada y separada, fuera de v1.

#### Scenario: Soft-delete de una definición con valores retiene los valores

- **WHEN** se hace soft-delete de una definición que tiene valores persistidos
- **THEN** los valores no se borran; la definición queda inactiva y sus valores dejan de aflorar en formularios/consultas

#### Scenario: Desasociar un grupo de una entidad no borra sus valores

- **WHEN** se desasocia un grupo de la entidad A que tenía valores para definiciones de ese grupo
- **THEN** los valores de A se retienen (no se borran) y dejan de aflorar; re-asociar el grupo vuelve a mostrarlos
