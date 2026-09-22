---
bounded_contexts:
  - tools
aggregates:
  - tools/custom-field-definition
  - tools/custom-field-group
  - tools/custom-field-option
last_updated: 2026-08-05
keywords:
  - campos personalizados
  - custom fields
  - custom_field_definition
  - custom_field_group
  - custom_field_option
  - key inmutable
  - immutable key
  - code inmutable
  - immutable code
paths:
  - cliter/tools/custom-field-definition.aurora.yaml
  - cliter/tools/custom-field-group.aurora.yaml
  - cliter/tools/custom-field-option.aurora.yaml
  - backend/src/@app/tools/custom-field-definition/**
  - backend/src/@app/tools/custom-field-group/**
  - backend/src/@app/tools/custom-field-option/**
---

# Reglas de Custom Field

> **Glosario**:
>
> - **`custom_field_group`**: sección visual y unidad de reutilización de campos personalizados; se asocia a N entidades listando su `aggregateName` en el array `entity_types` del propio grupo (resuelto por array-contains; el M2M `custom_field_group_entity` fue retirado).
> - **`custom_field_definition`**: definición de un campo personalizado (`type`, `scale`, `required`, `searchable`); pertenece a exactamente un `custom_field_group`.
> - **`custom_field_option`**: catálogo de opciones propio de una definición `select`/`multiselect`.
> - **campo generado de valores**: la tabla `<entidad>_custom_field_value` que genera el agregado consumidor al activar el flag opt-in (fuera del BC `tools`).

---

## BR-TOOLS-CUSTOM-FIELD-001 — Una definición de campo personalizado pertenece a un grupo y su key es inmutable

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

### Enunciado

Una `custom_field_definition` pertenece a exactamente un `custom_field_group` (FK `groupId` no nulo) y su `key` es el identificador máquina, fijado en la creación e **inmutable** durante toda su vida. El update handler rechaza con `BadRequestException` cualquier payload que traiga un `key` distinto al persistido; sólo el resto de atributos (label, flags) son editables. La creación no ofrece vía para reescribir el `key` después.

### Casos exhaustivos

| # | `payload.key`            | `key` persistido | Resultado                                      |
| - | ------------------------ | ---------------- | ---------------------------------------------- |
| 1 | ausente (`undefined`)    | `color`          | Update procede; `key` intacto                  |
| 2 | `color` (igual)          | `color`          | Update procede                                 |
| 3 | `colour` (distinto)      | `color`          | `BadRequestException` — `key` es inmutable     |

### Implementa

- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.ts:52` — rechaza con `BadRequestException` si el payload de update trae un `key` distinto al persistido; la creación (`tools-create-custom-field-definition.handler.ts`) no ofrece vía para reescribirlo después.

### Tests

- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.spec.ts:67` — `'rejects a payload that changes the immutable key'`
- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.spec.ts:79` — `'allows updating labelI18n without changing the key'`


## BR-TOOLS-CUSTOM-FIELD-004 — Un grupo aflora sólo a las entidades listadas en `entity_types` (resolución fail-closed)

| Campo      | Valor                                                                          |
| ---------- | ------------------------------------------------------------------------------ |
| Estado     | `active`                                                                       |
| Severidad  | `blocking`                                                                     |
| Origen     | openspec/changes/archive/2026-07-20-remodel-custom-field-group-association/spec.md |
| Efecto en  | tools/custom-field-group — campo `entity_types`                                |

### Enunciado

La asociación grupo↔entidad se resuelve por array-contains sobre `custom_field_group.entity_types`: un grupo aflora a una entidad consumidora sólo si el `aggregateName` de esa entidad está contenido en el array. La semántica es **fail-closed**: un grupo con `entity_types` NULL o vacío no aflora a ninguna entidad, y NUNCA se añade una rama `IS NULL OR` (invertiría el sentido, haciendo que un grupo sin asociaciones aflorase en todas partes). Un grupo soft-deleted (`deletedAt`) tampoco aflora, comprobado explícitamente porque la capa de repositorio no filtra `deletedAt` en el criterio.

### Casos exhaustivos

| # | `entity_types` del grupo | `deletedAt` | Consulta de `IamTag`  | Resultado                              |
| - | ------------------------ | ----------- | --------------------- | -------------------------------------- |
| 1 | `['IamTag']`             | NULL        | `contains 'IamTag'`   | Aflora                                 |
| 2 | `['IamAccount']`         | NULL        | `contains 'IamTag'`   | No aflora                              |
| 3 | `NULL`                   | NULL        | `contains 'IamTag'`   | No aflora (fail-closed)                |
| 4 | `[]` (vacío)             | NULL        | `contains 'IamTag'`   | No aflora (fail-closed)                |
| 5 | `['IamTag']`             | con fecha   | `contains 'IamTag'`   | No aflora (guard `deletedAt` explícito) |

### Implementa

- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts:83` — `resolveDefinition`: comprueba la asociación con `{ entityTypes: { contains: entityType } }`, sin rama `IS NULL OR`; guard `deletedAt` explícito en la línea 90.
- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts:126` — `listRequiredDefinitions`: mismo `{ entityTypes: { contains: entityType } }`, filtro `deletedAt` explícito en la línea 129.

### Tests

- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.spec.ts:143` — `'checks the association by groupId + entityTypes array-contains via ToolsFindCustomFieldGroupService — plain `contains`, no `IS NULL OR` branch (fail-closed, design.md D2)'` (asevera además que no hay clave `isNull`/`or` hermana en el `where`).

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-001** — la definición pertenece a un grupo; este invariante gobierna a qué entidades aflora ese grupo.


## BR-TOOLS-CUSTOM-FIELD-005 — El `code` de una opción es inmutable tras la creación

| Campo     | Valor                                          |
| --------- | ---------------------------------------------- |
| Tipo      | `validation`                                   |
| Estado    | `active`                                       |
| Severidad | `blocking`                                     |
| Origen    | retro-documentada desde código existente       |

### Enunciado

El `code` de una `custom_field_option` es su identificador máquina dentro del catálogo de opciones de una definición `select`/`multiselect`: se fija en la creación y es **inmutable** durante toda su vida (los valores ya guardados en las entidades consumidoras lo referencian; reescribirlo los dejaría huérfanos). El update handler rechaza con `BadRequestException` traducida (`translation: 'tools.error.customFieldOptionCodeImmutable'`, con `statusCode` en el cuerpo para que el error llegue al usuario) cualquier payload cuyo `code` difiera del persistido; sólo el resto de atributos (label, orden, flags) son editables.

### Casos exhaustivos

| # | `payload.code`        | `code` persistido | Resultado                                      |
| - | --------------------- | ----------------- | ---------------------------------------------- |
| 1 | ausente (`undefined`) | `red`             | Update procede; `code` intacto                 |
| 2 | `red` (igual)         | `red`             | Update procede                                 |
| 3 | `red-changed`         | `red`             | `BadRequestException` — `code` es inmutable    |

### Implementa

- `backend/src/@app/tools/custom-field-option/application/update/tools-update-custom-field-option-by-id.handler.ts:63` — guard hand-written (región `#region customizations`, el template del CLI no lo conoce): rechaza con `BadRequestException` traducida si el payload de update trae un `code` distinto al persistido; la creación no ofrece vía para reescribirlo después.

### Tests

- `backend/src/@app/tools/custom-field-option/application/update/tools-update-custom-field-option-by-id.handler.spec.ts:72` — `'rejects a payload that changes the immutable code'`
- `backend/src/@app/tools/custom-field-option/application/update/tools-update-custom-field-option-by-id.handler.spec.ts:80` — `'throws the FULL translated-error body, statusCode included'`

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-001** — el invariante análogo sobre `definition.key`; `main` llegó a citar esa regla en este guard y el change `2026-08-05-align-custom-field-option-i18n` retiró la cita por incorrecta, dejando esta regla como follow-up (tasks 10.3).

---

## BR-TOOLS-CUSTOM-FIELD-006 — Obligatoriedad de los campos personalizados al guardar la entidad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-22-complete-custom-fields-capability/proposal.md` |

### Enunciado

Al guardar una entidad que declara `hasCustomFields`, el handler generado comprueba las definiciones
`required` contra el **estado resultante**, no contra el payload. En un alta ese estado son solo los
valores enviados; en una edición es la unión de los valores persistidos y los enviados. Un valor
enviado como `null` (o como array vacío en MULTISELECT) borra su fila, de modo que sale del estado
resultante. Si falta algún obligatorio, la operación completa se rechaza con `BadRequestException`
(400, `tools.error.customFieldValueRequired`) ANTES de abrir la transacción: no se escribe la fila
padre, ni su fila de traducción compañera, ni ningún valor.

Consecuencia aceptada: si alguien marca como obligatoria una definición después de que existan
registros, esos registros antiguos no se pueden actualizar hasta que alguien rellene ese campo.

### Casos exhaustivos

| # | Operación | Enviado para la definición obligatoria | Persistido | Resultado |
| - | --------- | -------------------------------------- | ---------- | --------- |
| 1 | create    | ausente                                | —          | 400; nada escrito |
| 2 | create    | `null` o `[]`                          | —          | 400; nada escrito |
| 3 | create    | valor válido                           | —          | Se guardan padre y valor en una transacción |
| 4 | update    | ausente                                | existe     | Procede; el valor persistido queda intacto |
| 5 | update    | ausente                                | no existe  | 400; el padre no se modifica |
| 6 | update    | `null` o `[]`                          | existe     | 400; la fila no se borra |
| 7 | update    | valor válido                           | existe o no | Procede con upsert por `(padre, definición)` |

### Implementa

- `backend/src/@app/fixture/custom-field-parent/application/custom-field-value/fixture-custom-field-parent-custom-field-value.service.ts:104` — los valores persistidos solo se leen en modo `update`.
- `.../fixture-custom-field-parent-custom-field-value.service.ts:105,124,129` — el conjunto `resultingDefinitionIds`: parte de lo persistido, quita lo borrado con `null` y añade lo enviado.
- `.../fixture-custom-field-parent-custom-field-value.service.ts:137-150` — `listRequiredDefinitions` por el puerto `IToolsCustomFieldDefinitionReader` y el rechazo 400 con las claves que faltan.
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/custom-field-value/__bounded_context_name__-__module_name__-custom-field-value.service.ts.eta` — la plantilla que emite ese servicio en cada módulo con `hasCustomFields`.
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{create,update}/…handler.ts.eta` — llaman a `buildWritePlan` antes de `db.transaction`, con el modo `create` o `update`.

### Tests

- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:939` — `create: missing required value is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:951` — `create: a required definition explicitly sent as value: null is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:963` — `create: a required definition explicitly sent as value: [] is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:803,818` — un update que solo toca un campo estático, sin `customFieldValues`, procede cuando el obligatorio ya está persistido (padre e hija).
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:915` — añadir una traducción a un padre que ya tiene su obligatorio, sin reenviarlo, procede.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:711,778` — el upsert, el borrado con `null` y lo no enviado que queda intacto.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-004** — la resolución fail-closed de qué definiciones aflora a cada entidad decide qué obligatorios entran en esta comprobación.
