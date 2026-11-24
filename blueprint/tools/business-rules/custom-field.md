---
bounded_contexts:
  - tools
aggregates:
  - tools/custom-field-definition
  - tools/custom-field-group
  - tools/custom-field-option
last_updated: 2026-11-01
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
  - blueprint/tools/custom-field-definition.module.yaml
  - blueprint/tools/custom-field-group.module.yaml
  - blueprint/tools/custom-field-option.module.yaml
  - backend/src/@app/tools/custom-field-definition/**
  - backend/src/@app/tools/custom-field-group/**
  - backend/src/@app/tools/custom-field-option/**
  - backend/src/@bridges/tools/custom-field/**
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

- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.ts:210` — `assertAssociated`, que usan `resolveDefinition` y `resolveDefinitionByKey`: comprueba la asociación con `{ entityTypes: { contains: entityType } }`, sin rama `IS NULL OR`; guard `deletedAt` explícito en la línea 226.
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.ts:193` — `listAssociatedGroupIds`, que usan `listRequiredDefinitions` y `listDefinitions`: mismo `{ entityTypes: { contains: entityType } }`, filtro `deletedAt` explícito en la línea 203.

### Tests

- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.spec.ts:167` — `'checks the association by groupId + entityTypes array-contains via ToolsFindCustomFieldGroupService — plain `contains`, no `IS NULL OR` branch (fail-closed, design.md D2)'` (asevera además que no hay clave `isNull`/`or` hermana en el `where`).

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
(400, `tools.error.customFieldValueRequired`) dentro de la misma transacción que escribe la fila
padre, y la transacción se revierte entera: no queda escrita la fila padre, ni su fila de
traducción compañera, ni ningún valor.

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

- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-value-store.adapter.ts:144` — los valores persistidos solo se leen en modo `update`, dentro de la transacción.
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:74,98,103` — el conjunto `resultingDefinitionIds`: parte de lo persistido, quita lo borrado con `null` y añade lo enviado.
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:110-122` — `listRequiredDefinitions` y el rechazo 400 con las claves que faltan.
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/custom-field-value/__bounded_context_name__-__module_name__-custom-field-value.service.ts.eta` — la plantilla del servicio de cada módulo con `hasCustomFields`, que delega en `IToolsCustomFieldValueStore.saveByDefinitionId`.
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{create,update}/…handler.ts.eta` — guardan los valores dentro de `db.transaction`, después de la fila padre, con el modo `create` o `update`.

### Tests

- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:990` — `create: missing required value is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1002` — `create: a required definition explicitly sent as value: null is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1014` — `create: a required definition explicitly sent as value: [] is rejected (400), nothing persisted`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:803,818` — un update que solo toca un campo estático, sin `customFieldValues`, procede cuando el obligatorio ya está persistido (padre e hija).
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:915` — añadir una traducción a un padre que ya tiene su obligatorio, sin reenviarlo, procede.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:711,778` — el upsert, el borrado con `null` y lo no enviado que queda intacto.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-004** — la resolución fail-closed de qué definiciones aflora a cada entidad decide qué obligatorios entran en esta comprobación.

---

## BR-TOOLS-CUSTOM-FIELD-007 — Un valor de campo personalizado ENCRYPTED se guarda cifrado, ninguna lectura de la API lo devuelve y el formulario de captura no puede vaciarlo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-24-add-encrypted-custom-field-type/proposal.md`                |

### Enunciado

El valor de una definición `ENCRYPTED` se guarda en su propia columna `value_encrypted` de la tabla
satélite, cifrado una sola vez con `Crypt.encryptWithAuroraPublicKey`. Ninguna lectura de la API lo
devuelve: el `FieldSchema` lo tipa como `encrypted`, `@Format` lo omite en todas las lecturas
(incluidas las cargas de `customFieldValues`) y el guard de propiedades enmascaradas rechaza con 403
cualquier `where`, `order` o `aggregation` que lo referencie. Solo el código de servidor lo recupera,
leyendo la fila por repositorio y descifrándola con `Crypt.decryptWithAuroraPrivateKey`. En el
formulario de captura, un campo vacío o con solo espacios no se envía, así que el valor guardado se
conserva, y desde el formulario no se puede borrar.

### Casos exhaustivos

| # | Operación | Valor enviado | Resultado |
| - | --------- | ------------- | --------- |
| 1 | create/update | cadena no vacía | Se guarda el texto cifrado en `value_encrypted`; las demás columnas de valor quedan en `null` |
| 2 | create/update | valor que no es cadena (número, objeto) | 400 `tools.error.customFieldValueInvalidType`; no se escribe nada |
| 3 | cualquier lectura (GraphQL o REST, padre o hijo) | — | `valueEncrypted` nulo o ausente; `id` y `definitionId` sí llegan |
| 4 | `where`, `order` o `aggregation` sobre `customFieldValues.valueEncrypted` | — | 403 `Errors.MaskedPropertyNotQueryable` |
| 5 | edición en el formulario, campo vacío o solo espacios | no se envía | Se conserva el valor guardado |
| 6 | edición en el formulario, obligatorio con fila guardada | vacío | El obligatorio se da por cumplido; Guardar no se bloquea |

### Implementa

- `packages/cli/src/generator/domain/custom-field-value.ts:199` — la columna `valueEncrypted` de tipo `encrypted` en la tabla satélite de todo módulo con `hasCustomFields`.
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:219-225` — el caso `ENCRYPTED` de `routeValue`: exige una cadena y la cifra una vez.
- `backend/src/@app/fixture/custom-field-parent/domain/fixture-custom-field-parent.field-schema.ts:120-122` — el `FieldSchema` que enmascara la columna en lectura y la registra en el guard.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/build-custom-field-submission.ts:46-54` — un valor ENCRYPTED solo se envía si es una cadena no vacía.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-entry-schema.ts:45` — el obligatorio ENCRYPTED se cumple con la fila guardada.
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/declared-relation-query.guard.ts:55` — rechaza con 400 toda relación que el `FieldSchema` no declara (p. ej. `customFieldValues.<padre>`), para que ninguna lectura salte `@Format` ni el guard; se invoca en `drizzle-base.repository.ts:149`.

### Tests

- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1769` — el valor guardado es texto cifrado que se descifra al original.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1788,1941` — ninguna lectura GraphQL ni REST devuelve el valor.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1979,1995,2005,2026` — el guard rechaza `aggregation`, `order` y `where`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1925,2074` — un valor que no es cadena se rechaza sin escribir nada.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:2036` — un update sin el valor lo conserva.
- `backend/test/acceptance/fixture/relation-query-guard.e2e-spec.ts:263,271,279,293,305` — una lectura REST o GraphQL que atraviesa `customFieldValues.customFieldParent` se rechaza con 400 sin devolver el valor cifrado.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/build-custom-field-submission.fixtures.ts` — los casos de campo vacío y de solo espacios en edición.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-006** — el obligatorio se comprueba contra el estado resultante; la fila ENCRYPTED guardada lo satisface.

---

## BR-TOOLS-CUSTOM-FIELD-008 — El `type` de una definición de campo personalizado es inmutable tras la creación

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-24-add-encrypted-custom-field-type/proposal.md`                |

### Enunciado

El `type` de una `custom_field_definition` se fija al crearla y no cambia nunca. Se declara con
`createOnly: true` en el YAML: no aparece en los inputs ni en los DTO de actualización, y el
formulario de administración lo muestra deshabilitado en edición y no lo envía. Si un update lo trae
(por REST, donde no hay validación del esquema GraphQL), la canalización de escritura lo rechaza con
400 y el tipo guardado no cambia. Cambiar el tipo dejaría los valores ya guardados en la columna del
tipo anterior; de TEXT a ENCRYPTED, esos valores quedarían en claro y legibles.

### Casos exhaustivos

| # | Operación | `type` en el payload | Resultado |
| - | --------- | -------------------- | --------- |
| 1 | create | presente | Se acepta y se guarda |
| 2 | update por GraphQL | presente | Rechazado por el esquema: el input no declara `type` |
| 3 | update por REST | presente, distinto | 400; el tipo guardado no cambia |
| 4 | update | ausente | Procede; `type` intacto |

### Implementa

- `blueprint/tools/custom-field-definition.module.yaml:71` — `createOnly: true` en la propiedad `type`.
- `backend/src/@app/tools/custom-field-definition/domain/tools-custom-field-definition.field-schema.ts:48` — la entrada `createOnly` que lee la canalización de escritura.
- `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:152-154` — rechaza la propiedad en una operación `update`.
- `frontend/src/app/domains/admin/apps/tools/custom-field-definition/features/custom-field-definition-form.component.ts:315,327-329` — el campo deshabilitado en edición y omitido del payload.

### Tests

- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1880` — un update GraphQL con `type` se rechaza y el tipo guardado no cambia.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1906` — un update REST con `type` devuelve 400 y el tipo guardado no cambia.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-001** — la `key` de la definición también es inmutable.
- **BR-TOOLS-CUSTOM-FIELD-005** — el `code` de una opción también es inmutable.
- **BR-TOOLS-CUSTOM-FIELD-007** — la fuga de valores en claro que esta regla evita.

---

## BR-TOOLS-CUSTOM-FIELD-009 — Los grupos, las pestañas-grupo y los campos de un grupo se ordenan por `sort` ascendente, con los nulos al final y el empate resuelto por `rowId`

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-09-24-add-custom-field-layout/proposal.md`                |

### Enunciado

Los grupos de campos personalizados de una entidad, y las definiciones dentro de cada grupo, se
pintan en orden ascendente de `sort`. Un `sort` nulo va detrás de todos los que tienen valor, y el
empate (dos nulos o dos valores iguales) se resuelve por `rowId` ascendente, es decir, por orden de
creación. Las pestañas-grupo siguen el mismo orden de `group.sort`. La API no ordena: el orden lo
aplica el formulario al recibir el catálogo.

### Casos exhaustivos

| # | `sort` de A | `sort` de B | `rowId` | Resultado |
| - | ----------- | ----------- | ------- | --------- |
| 1 | 10 | 20 | cualquiera | A antes que B |
| 2 | 5 | NULL | cualquiera | A antes que B |
| 3 | NULL | NULL | A=3, B=7 | A antes que B |
| 4 | 1 | 1 | A=2, B=9 | A antes que B |

### Implementa

- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.ts:14` — el comparador `sort` ascendente, nulos al final, empate por `rowId`.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.ts:29` — `orderCustomFieldGroups` ordena los grupos y las definiciones de cada grupo sin mutar la entrada.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:604` — el formulario generado ordena el catálogo con esa función.

### Tests

- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.spec.ts:41` — orden ascendente por `sort`.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.spec.ts:68` — nulos al final, empate por `rowId`.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.spec.ts:82` — empate entre `sort` iguales no nulos por `rowId`.
- `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.spec.ts:102` — la entrada no se muta.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-010** — dónde se colocan los grupos ya ordenados.

---

## BR-TOOLS-CUSTOM-FIELD-010 — Un grupo con `isTab` se pinta en su propia pestaña, después de las pestañas del YAML; los grupos que no son pestaña van en la primera pestaña bajo los campos estáticos; sin pestañas en el YAML la primera pestaña lleva el nombre singular del módulo; en un diálogo el grupo-pestaña se pinta como sección

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-09-24-add-custom-field-layout/proposal.md`                |

### Enunciado

Un grupo con `isTab: true` se pinta en su propia pestaña, con su label y su icono, y sus campos
solo aparecen en ella. Las pestañas-grupo van después de las pestañas del YAML; si el YAML no
declara pestañas, la primera pestaña lleva el nombre singular del módulo
(`<bc>.<módulo>.<ModuloPascal>`). Los grupos que no son pestaña van en la primera pestaña, debajo
de los campos estáticos. En modo `dialog` y en el form-embed no hay pestañas: cada grupo se pinta
como sección, `isTab` incluido.

### Casos exhaustivos

| # | Formulario | ¿Hay grupo con `isTab`? | Resultado |
| - | ---------- | ----------------------- | --------- |
| 1 | vista, sin pestañas YAML | no | Formulario plano en una sola tarjeta |
| 2 | vista, sin pestañas YAML | sí | 1.ª pestaña con el nombre del módulo (estáticos y grupos normales) y una pestaña por grupo |
| 3 | vista, con pestañas YAML | sí | Pestañas YAML y después las pestañas-grupo; grupos normales en la 1.ª pestaña YAML |
| 4 | `dialog` o form-embed | sí | Sin pestañas; todos los grupos como secciones ordenadas |
| 5 | cualquiera con pestañas | campo inválido y tocado en una pestaña-grupo | La pestaña muestra `!` |

### Implementa

- `packages/cli/src/generator/domain/custom-field-layout.ts:26` — `hasCustomFieldGroupTabs`: solo el formulario standalone en modo vista crea pestañas-grupo.
- `packages/cli/src/templates/codegen/partials/form/form-body.eta:194,217` — el trigger (label e icono) y el panel de cada pestaña-grupo.
- `packages/cli/src/templates/codegen/partials/form/form-body.eta:328` — pestañas-grupo después de las pestañas YAML.
- `packages/cli/src/templates/codegen/partials/form/form-body.eta:332,358,369` — sin pestañas YAML: primera pestaña `main` con el nombre del módulo y pestañas-grupo detrás.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:762,765` — reparto de los grupos entre secciones y pestañas por `isTab`.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:932` — `findFirstTabWithErrors` recorre también las pestañas-grupo.

### Tests

- `packages/cli/test/codegen/frontend/custom-field-layout-form.test.ts:107` — vista sin pestañas YAML.
- `packages/cli/test/codegen/frontend/custom-field-layout-form.test.ts:225` — vista con pestañas YAML.
- `packages/cli/test/codegen/frontend/custom-field-layout-form.test.ts:304` — modo `dialog`.
- `packages/cli/test/codegen/frontend/custom-field-layout-form.test.ts:343` — form-embed.
- Comprobación en la app registrada en la tarea 8.3 de `openspec/changes/archive/2026-09-24-add-custom-field-layout/tasks.md`.

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-009** — orden de los grupos y de las pestañas-grupo.
- **BR-TOOLS-CUSTOM-FIELD-006** — un campo obligatorio de una pestaña-grupo bloquea el guardado.

---

## BR-TOOLS-CUSTOM-FIELD-011 — Cada valor de campo personalizado se valida contra su definición al guardarse: una definición desconocida o no asociada a la entidad se rechaza, el valor debe ser del tipo de la definición, un NUMBER se redondea a su `scale` y las opciones de SELECT y MULTISELECT deben estar entre las activas de la definición

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `blocking`                                                                                |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                  |
| Trigger en | entidad consumidora con `hasCustomFields` — create/update generados y `IToolsCustomFieldValueStore` |
| Efecto en  | tabla `<entidad>_custom_field_value` de la entidad consumidora                            |

Severidad `blocking`: un valor que no encaja con su definición se guardaría en una columna equivocada o apuntaría a una opción ajena, y las lecturas tipadas y los filtros devolverían datos incorrectos.

### Enunciado

Toda escritura de valores pasa por un único validador, `ToolsCustomFieldValueValidatorService.buildWritePlan`, que construye el plan de upserts y borrados o rechaza la petición entera. Cada definición se resuelve por id (formulario generado) o por `key` (escritores programáticos), y debe existir, no estar borrada y pertenecer a un grupo cuyo `entity_types` contenga la entidad; cada valor no vacío debe ser del tipo de su definición, un NUMBER se guarda redondeado con `toFixed(scale)` y las opciones de SELECT y MULTISELECT deben ser opciones no borradas de esa misma definición.

### Casos exhaustivos

| #  | Situación                                                                 | Resultado                                                                                   |
| -- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1  | el mismo identificador aparece dos veces en el envío                      | 400 `tools.error.customFieldValueDuplicateDefinition`, antes de resolver nada                |
| 2  | definición inexistente o borrada (por id)                                 | 404 `tools.error.customFieldDefinitionNotFound`; nada escrito                                |
| 3  | definición inexistente o borrada (por `key`)                              | 404 `tools.error.customFieldDefinitionKeyNotFound`; nada escrito                             |
| 4  | definición cuyo grupo no lista la entidad en `entity_types`, o grupo borrado | 404 `tools.error.customFieldDefinitionNotAssociated`; nada escrito                        |
| 5  | valor `null`, ausente o array vacío                                       | No se valida el tipo: se planifica el borrado de la fila (ver BR-TOOLS-CUSTOM-FIELD-006)     |
| 6  | TEXT con un objeto o un array                                             | 400 `tools.error.customFieldValueInvalidType`                                                |
| 7  | TEXT con un primitivo                                                     | Se guarda `String(valor)` en `valueText`                                                     |
| 8  | NUMBER con un valor que no convierte a número                             | 400 `tools.error.customFieldValueInvalidType`                                                |
| 9  | NUMBER con número o texto numérico                                        | Se guarda `toFixed(scale ?? 0)` en `valueNumber` (`3.14159` con escala 2 → `3.14`)          |
| 10 | DATE con algo que no es un texto parseable como fecha (incluido un `Date`) | 400 `tools.error.customFieldValueInvalidType`                                               |
| 11 | BOOLEAN con algo que no es booleano (incluido el texto `'true'`)          | 400 `tools.error.customFieldValueInvalidType`                                                |
| 12 | SELECT con algo que no es texto, o MULTISELECT con algo que no es un array de textos | 400 `tools.error.customFieldValueInvalidType`                                     |
| 13 | SELECT o MULTISELECT con una opción borrada o de otra definición          | 400 `tools.error.customFieldValueInvalidOption`, nombrando solo las opciones desconocidas    |
| 14 | ENCRYPTED con algo que no es texto                                        | 400 `tools.error.customFieldValueInvalidType` (cifrado: BR-TOOLS-CUSTOM-FIELD-007)          |
| 15 | cualquier rechazo durante un create/update generado                       | Se revierte la transacción entera: ni la fila padre ni ningún valor quedan escritos          |

### Implementa

- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:61-72` — rechazo de identificadores duplicados (caso 1).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:78-108` — resolución por id o por `key`, borrado de valores vacíos y enrutado del resto (casos 2 a 5).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:155-231` — `routeValue`: guarda de tipo por definición y redondeo de NUMBER (casos 6 a 12, 14).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.ts:233-250` — `assertKnownOptionIds` contra las opciones activas de la definición (caso 13).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.ts:46-99` — `resolveDefinition` y `resolveDefinitionByKey`, fail-closed ante inexistentes o borradas (casos 2, 3).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.ts:243-266` — `assertAssociated`: grupo con `entity_types` que contiene la entidad y no borrado (caso 4).
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.ts:187-198` — `listActiveOptionIds`: opciones no borradas de la definición.
- `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-value-store.adapter.ts:146` — único punto donde la escritura llama a `buildWritePlan`, dentro de la transacción (caso 15).

### Tests

- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > definition resolution > rejects a duplicated identifier with a 400 before resolving anything'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > definition resolution > propagates the reader rejection for an unknown key — nothing is planned'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > type routing — each type lands in its own column > %s'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > type routing — each type lands in its own column > rejects %s with tools.error.customFieldValueInvalidType'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > option membership > rejects a SELECT option that is not active for THIS definition'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.spec.ts:'ToolsCustomFieldValueValidatorService > option membership > rejects a MULTISELECT naming only the unknown option ids'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.spec.ts:'ToolsCustomFieldDefinitionResolverService > resolveDefinition — array-contains group association > rejects with statusCode: 404 when the definition exists but its group is NOT associated with entityType (entityTypes does not contain it) — would pass silently if the association check were missing'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.spec.ts:'ToolsCustomFieldDefinitionResolverService > resolveDefinition — DTO mapping > throws NotFoundException when the definition is soft-deleted (deletedAt set) — the base repository does NOT auto-exclude soft-deleted rows, so this check would silently return stale/inactive metadata if removed'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.spec.ts:'ToolsCustomFieldDefinitionResolverService > listActiveOptionIds > excludes soft-deleted options — the base repository does NOT auto-exclude deletedAt'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: an unknown definitionId is rejected (404), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: a definition from a group not associated with the entity is rejected (404), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: a NUMBER value of the wrong type is rejected (400), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: a TEXT definition receiving an object is rejected (400), nothing persisted (T-163 fix 6d)'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: an option id belonging to a DIFFERENT definition is rejected (400), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'create: a duplicated definitionId in the payload is rejected (400), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'FixtureCustomFieldParent: create with values, then find-by-id returns typed rows (NUMBER rounded)'`

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-004** — la resolución fail-closed por `entity_types` decide el caso 4.
- **BR-TOOLS-CUSTOM-FIELD-006** — la obligatoriedad se comprueba en el mismo plan, después de esta validación.
- **BR-TOOLS-CUSTOM-FIELD-007** — el tipo ENCRYPTED se cifra en el mismo enrutado (caso 14).

---

## BR-TOOLS-CUSTOM-FIELD-012 — `createBatch` y `upsert` rechazan cualquier elemento que traiga valores de campos personalizados

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `blocking`                                                                                |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                  |
| Trigger en | entidad consumidora con `hasCustomFields` — handlers generados de creación masiva y `upsert` |

Severidad `blocking`: estos dos handlers no escriben valores; aceptar el campo sin rechazarlo los descartaría en silencio y el llamante creería guardado lo que se perdió.

### Enunciado

En un módulo con `hasCustomFields: true`, el handler generado de creación masiva rechaza el lote entero con 400 `tools.error.customFieldValueBulkNotAllowed` si algún elemento trae un `customFieldValues` no vacío, y el handler de `upsert` hace lo mismo con su único elemento. Un `customFieldValues` ausente o vacío se elimina del payload y la operación sigue sin comprobar obligatorios; los valores se escriben solo por el create y el update individuales generados.

### Casos exhaustivos

| # | Operación   | `customFieldValues`                              | Resultado                                                                          |
| - | ----------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 1 | createBatch | no vacío en al menos un elemento                 | 400 `tools.error.customFieldValueBulkNotAllowed`; no se escribe ningún elemento    |
| 2 | createBatch | ausente o vacío en todos los elementos           | Se quita del payload y se crean los elementos, sin comprobar obligatorios          |
| 3 | upsert      | no vacío                                         | 400 `tools.error.customFieldValueBulkNotAllowed`; no se escribe nada               |
| 4 | upsert      | ausente o vacío                                  | Se quita del payload y el upsert procede, sin comprobar obligatorios               |
| 5 | cualquiera  | módulo sin `hasCustomFields`                     | El generador no emite la comprobación                                              |

### Implementa

- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_names__.handler.ts.eta:62-79` — rechazo del lote y eliminación del campo vacío (casos 1, 2, 5).
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/upsert/__bounded_context_name__-upsert-__module_name__.handler.ts.eta:68-81` — rechazo en `upsert` y eliminación del campo vacío (casos 3, 4, 5).
- `backend/src/@app/fixture/custom-field-parent/application/create/fixture-create-custom-field-parents.handler.ts:39`, `backend/src/@app/fixture/custom-field-child/application/create/fixture-create-custom-field-children.handler.ts:33` y `backend/src/@app/fixture/custom-field-child/application/upsert/fixture-upsert-custom-field-child.handler.ts:36` — código generado de referencia en el BC fixture.

### Tests

- `packages/cli/test/codegen/backend/custom-field-value-bulk-rejection.test.ts:'backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true) > createBatch handler > rejects with 400 any item carrying a non-empty customFieldValues'`
- `packages/cli/test/codegen/backend/custom-field-value-bulk-rejection.test.ts:'backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true) > createBatch handler > strips an empty or absent customFieldValues before the parent service runs, no required check'`
- `packages/cli/test/codegen/backend/custom-field-value-bulk-rejection.test.ts:'backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true) > createBatch handler > does not touch a module without hasCustomFields'`
- `packages/cli/test/codegen/backend/custom-field-value-bulk-rejection.test.ts:'backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true) > upsert handler > rejects with 400 a non-empty customFieldValues'`
- `packages/cli/test/codegen/backend/custom-field-value-bulk-rejection.test.ts:'backend codegen — createBatch/upsert reject custom-field values (hasCustomFields: true) > upsert handler > strips an empty or absent customFieldValues before the parent service runs, no required check'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'createBatch: an item carrying non-empty customFieldValues rejects the WHOLE batch (400), nothing persisted'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'createBatch: an item WITHOUT customFieldValues succeeds even though a required definition exists (T-163 fix 6c)'`
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:'upsert: non-empty customFieldValues is rejected (400), nothing persisted — design.md D8 (no upsert on the parent)'`

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-006** — la obligatoriedad que estos dos handlers no comprueban.
- **BR-TOOLS-CUSTOM-FIELD-011** — la validación que solo recorren el create y el update individuales.
