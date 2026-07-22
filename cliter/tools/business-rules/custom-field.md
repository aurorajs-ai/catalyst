---
bounded_contexts:
  - tools
aggregates:
  - tools/custom-field-definition
  - tools/custom-field-group
  - tools/custom-field-option
last_updated: 2026-07-22
keywords:
  - campos personalizados
  - custom fields
  - custom_field_definition
  - custom_field_group
  - key inmutable
  - immutable key
  - redondeo de escala
  - scale rounding
  - permisos heredados
  - inherited permissions
  - ACL por campo
  - field-level ACL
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

- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.ts:46` — rechaza con `BadRequestException` si el payload de update trae un `key` distinto al persistido; la creación (`tools-create-custom-field-definition.handler.ts`) no ofrece vía para reescribirlo después.

### Tests

- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.spec.ts:67` — `'rejects a payload that changes the immutable key'`
- `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.spec.ts:79` — `'allows updating labelI18n without changing the key'`

---

## BR-TOOLS-CUSTOM-FIELD-002 — El valor se persiste en la columna tipada correspondiente al type, redondeado a la escala

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

### Enunciado

El valor enviado para un campo personalizado se enruta puramente por `definition.type` a EXACTAMENTE una columna tipada `value_*` de la fila, dejando el resto en `null`. Para `NUMBER`, el valor se redondea a `definition.scale` (o `0` si es null) con `toFixed` ANTES de persistir, evitando el fallo de precisión del type-handler decimal sobre floats no redondeados (p. ej. `100 / 3`); un valor no numérico se rechaza con `BadRequestException`. Un valor `null`/`undefined` deja todas las columnas vacías.

### Casos exhaustivos

| # | `type`        | valor de entrada     | `scale` | Resultado                                      |
| - | ------------- | -------------------- | ------- | ---------------------------------------------- |
| 1 | `TEXT`        | `"hola"`             | —       | `valueText = "hola"`                           |
| 2 | `NUMBER`      | `100 / 3`            | `2`     | `valueNumber = "33.33"` (redondeado)           |
| 3 | `NUMBER`      | `10.5`               | `2`     | `valueNumber = "10.50"` (pad, no trunca)       |
| 4 | `NUMBER`      | `5`                  | `null`  | `valueNumber = "5"` (escala 0 por defecto)     |
| 5 | `NUMBER`      | `"abc"` (NaN)        | —       | `BadRequestException`                          |
| 6 | `BOOLEAN`     | truthy/falsy         | —       | `valueBoolean`                                 |
| 7 | `SELECT`      | optionId             | —       | `valueOptionId`                                |
| 8 | `MULTISELECT` | `[id1, id2]`         | —       | `valueOptionIds` (array)                       |
| 9 | cualquiera    | `null` / `undefined` | —       | todas las columnas `value_*` vacías            |
| 10 | `TEXT`       | `{ foo: 1 }` / `[1, 2]` (no primitivo) | — | `BadRequestException` — sólo primitivos; nunca persiste `"[object Object]"` |
| 11 | `DATE`       | ISO string válido    | —       | `valueDate = String(value)` verbatim (sin normalizar a `Date`/ISO — columna `timestamp` mode `'string'`) |
| 12 | `DATE`       | `true` / `'not-a-date'` (no parseable) | — | `BadRequestException` — validado con `Date.parse` antes de persistir (400, no cast error 500 de Postgres) |
| 13 | `MULTISELECT` | `[]` (definición `required`) | — | `BadRequestException` — un array vacío NO satisface un campo requerido (equivale a ausente) |
| 14 | `MULTISELECT` | `[]` (definición no `required`) | — | `valueOptionIds = []` (vacía la selección; sigue siendo valor presente para el routing) |

> Filas 10-14 añadidas el 2026-07-22 (hardening post-restauración del pilot, TDD): cubren espacio no
> enumerado sin contradecir los casos 1-9. La detección de `[]`-como-ausente (filas 13-14) vive en el
> check de requeridos del submit handler, no en el routing.

### Implementa

- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.ts:46` — routing puro por `definition.type`: cada `type` mapea a exactamente una columna `value_*`, el resto queda `null` en la misma fila. `TEXT` (línea 50) rechaza no-primitivos; `NUMBER` (línea 58) redondea con `numeric.toFixed(definition.scale ?? 0)` antes de devolver el valor, evitando el fallo de precisión del decimal type-handler (`catalyst-field-schema`) sobre floats sin redondear (p. ej. `100 / 3`); `DATE` (línea 76) valida `Date.parse` y persiste el string verbatim.
- `backend/src/@app/iam/tag/application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler.ts:112` — el check de definiciones requeridas trata `[]` como ausente (`Array.isArray && length === 0`), sin afectar a `0`/`false`/`''`, que siguen contando como presentes.

### Tests

- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:154` — `'rounds 100/3 to "33.33" for a scale: 2 definition'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:163` — `'leaves 10.5 unchanged as "10.50" for a scale: 2 definition (pad, do not truncate)'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:172` — `'rounds to 0 decimals when scale is null (defaults to integer)'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:41` — `'rejects a non-primitive (object) value for a TEXT definition'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:105` — `'rejects an unparseable string for a DATE definition'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/route-custom-field-value-to-column.spec.ts:123` — `'keeps a valid ISO date string unchanged (String(value), no Date/ISO normalization)'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler.spec.ts:199` — `'rejects a submission that sends [] for a required MULTISELECT definition'`
- `backend/src/@app/iam/tag/application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler.spec.ts:213` — `'accepts a submission that sends [] for a non-required MULTISELECT definition (clears the selection)'`

---

## BR-TOOLS-CUSTOM-FIELD-003 — Los valores de campo personalizado heredan los permisos de la entidad padre, sin ACL por campo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

### Enunciado

Los valores de campo personalizado de una entidad heredan los permisos de la entidad padre, sin ACL por campo ni permiso dedicado: LEER los valores usa la misma guarda que leer la propia entidad (`@Auth('iam.tag.get')`) y ESCRIBIRLOS usa la misma que editarla (`@Auth('iam.tag.update')`). El permiso de lectura no concede escritura ni viceversa (son permisos distintos del propio agregado padre).

### Casos exhaustivos

| # | Operación sobre los valores        | Permiso de la cuenta         | Resultado |
| - | ---------------------------------- | ---------------------------- | --------- |
| 1 | Leer (`get-custom-field-values`)   | `iam.tag.get`                | Aceptado (misma guarda que leer el tag) |
| 2 | Escribir (`submit`)                | `iam.tag.update`             | Aceptado (misma guarda que editar el tag) |
| 3 | Leer                               | sólo `iam.tag.update`        | 403 — escritura no concede lectura |
| 4 | Escribir                           | sólo `iam.tag.get`           | 403 — lectura no concede escritura |

### Implementa

- `backend/src/@api/iam/tag/controllers/iam-get-custom-field-values-tag.controller.ts:18` — `@Auth('iam.tag.get')`, la MISMA guarda que el read del propio `tag`, sin permiso adicional para leer sus valores de campo personalizado.
- `backend/src/@api/iam/tag/controllers/iam-submit-custom-field-values-tag.controller.ts:19` — `@Auth('iam.tag.update')`, la MISMA guarda que el edit del propio `tag`, sin permiso adicional para escribir valores.

### Tests

- `backend/test/acceptance/iam/tag-custom-field-values-permissions.e2e-spec.ts:172` — `'rejects an account with ONLY iam.tag.update (write perm does not grant read)'`
- `backend/test/acceptance/iam/tag-custom-field-values-permissions.e2e-spec.ts:181` — `'accepts an account with iam.tag.get — no separate custom-field permission needed'`
- `backend/test/acceptance/iam/tag-custom-field-values-permissions.e2e-spec.ts:200` — `'rejects an account with ONLY iam.tag.get (read perm does not grant write)'`
- `backend/test/acceptance/iam/tag-custom-field-values-permissions.e2e-spec.ts:209` — `'accepts an account with iam.tag.update — no additional permission required to write values'`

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

- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts:82` — `resolveDefinition`: comprueba la asociación con `{ entityTypes: { contains: entityType } }`, sin rama `IS NULL OR`; guard `deletedAt` explícito en la línea 89.
- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts:125` — `listRequiredDefinitions`: mismo `{ entityTypes: { contains: entityType } }`, filtro `deletedAt` explícito en la línea 128.

### Tests

- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.spec.ts:143` — `'checks the association by groupId + entityTypes array-contains via ToolsFindCustomFieldGroupService — plain `contains`, no `IS NULL OR` branch (fail-closed, design.md D2)'` (asevera además que no hay clave `isNull`/`or` hermana en el `where`).

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-001** — la definición pertenece a un grupo; este invariante gobierna a qué entidades aflora ese grupo.
