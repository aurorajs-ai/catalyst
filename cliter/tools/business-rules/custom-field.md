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

### Tests

- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1769` — el valor guardado es texto cifrado que se descifra al original.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1788,1941` — ninguna lectura GraphQL ni REST devuelve el valor.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1979,1995,2005,2026` — el guard rechaza `aggregation`, `order` y `where`.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:1925,2074` — un valor que no es cadena se rechaza sin escribir nada.
- `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts:2036` — un update sin el valor lo conserva.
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

- `cliter/tools/custom-field-definition.aurora.yaml:71` — `createOnly: true` en la propiedad `type`.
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
