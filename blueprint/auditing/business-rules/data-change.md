---
bounded_contexts:
  - auditing
aggregates:
  - auditing/data-change
last_updated: 2026-12-26
keywords:
  - auditoría de datos
  - data change auditing
  - registro de cambios
  - data-change record
  - enmascarado
  - masked field
  - campo excluido
  - excluded field
  - retención
  - retention purge
  - registro inmutable
  - immutable audit log
  - AUDITING_DATA_CHANGE_ENABLED
  - impersonación
  - impersonation
paths:
  - blueprint/auditing/data-change.module.yaml
  - backend/src/@app/auditing/**
  - backend/src/@api/auditing/**
  - backend/src/@bridges/auditing/**
  - backend/src/@bridges/providers/auditing-data-change-writer.bridge.ts
  - backend/test/acceptance/auditing/**
  - frontend/src/app/domains/admin/apps/auditing/**
---

# Reglas de Data-Change

> **Glosario**:
>
> - **Registro de cambio (`auditing/data-change`)**: fila inmutable del log de auditoría; una por fila afectada por una escritura auditada, con los valores antes y después de las columnas que cambiaron.
> - **Entidad auditada**: la que declara `auditing.isActive: true` en su YAML.
> - **Enmascarado**: el valor aparece como `"[masked]"` en vez de su contenido.

---

## BR-AUDITING-DATA-CHANGE-001 — Cada escritura de una entidad auditada deja su registro en la misma transacción, con actor, impersonador y tenants del contexto de petición; un rollback no deja registro

| Campo      | Valor                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                                         |
| Severidad  | `blocking`                                                                                       |
| Origen     | `openspec/changes/archive/2026-12-17-add-transactional-data-auditing/proposal.md`                |
| Trigger en | repositorios Drizzle de cualquier agregado con `auditing.isActive: true` (`packages/core-back`)  |
| Efecto en  | auditing/data-change — una fila por registro                                                     |

Severidad `blocking`: un cambio sin registro (o un registro sin cambio) rompe la trazabilidad que justifica la auditoría, y un registro atribuido a otro actor o a un tenant ajeno la falsea.

### Enunciado

Toda escritura de una entidad cuyo YAML declara `auditing.isActive: true` inserta un registro por fila afectada en la misma transacción que el cambio, con el actor, el impersonador, los tenants y el identificador de correlación leídos del contexto de petición; si la transacción se revierte, o si el registro no se puede insertar, tampoco queda el cambio. Sin contexto de petición abierto la escritura falla antes de escribir nada: el framework no inventa una identidad.

### Casos exhaustivos

| #  | Situación                                                                                                 | Resultado                                                                                                                  |
| -- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1  | Escritura auditada con transacción del llamante, que luego se revierte                                    | La escritura y sus registros se unen a esa transacción (sin savepoint); al revertir no queda ni el cambio ni el registro   |
| 2  | Escritura auditada con transacción del llamante, que se confirma                                          | Persisten el cambio y su registro                                                                                          |
| 3  | Escritura auditada sin transacción del llamante                                                           | El repositorio abre una transacción que envuelve la lectura previa, la escritura, los enlaces de relaciones y los registros |
| 4  | Escritura auditada sin transacción del llamante, y la inserción del registro falla                        | El cambio se revierte y el error llega al llamante                                                                         |
| 5  | Cuenta autenticada en una petición con tenants `[t1]` y correlación `c1`                                  | El registro lleva `actorKind = ACCOUNT`, el id de la cuenta, `tenantIds = [t1]` y `correlationId = c1`                     |
| 6  | Sesión impersonada                                                                                        | El registro lleva la cuenta impersonada como actor y el id del operador en `impersonatedBy`                                |
| 7  | Proceso de sistema (cron) sin tenants                                                                     | `actorKind = SYSTEM`, el id de sistema declarado y `tenantIds = []`, nunca un elemento nulo                                |
| 8  | Contexto abierto sin actor (anónimo)                                                                      | `actorKind` y `actorId` son `null` y la escritura se completa                                                              |
| 9  | Escritura auditada sin contexto de petición abierto                                                       | Falla con `RequestContextNotOpenError` antes de abrir transacción ni tocar la tabla; no se escribe nada                    |
| 10 | Emisión de token (`refresh_token`, `client_credentials`) que reescribe el snapshot `dPermissions`         | El registro lleva `ACCOUNT` y la cuenta que nombra la credencial (la cuenta SERVICE en `client_credentials`)               |
| 11 | Emisión de token con credencial inválida                                                                  | No se fija actor ni se escribe registro                                                                                    |
| 12 | Escritura sobre una entidad sin declaración de auditoría y sin pivotes auditados                          | No se abre transacción ni se escribe registro, y no hace falta contexto de petición                                        |
| 13 | Actualización que solo cambia `updatedAt` o campos excluidos (delta vacío)                                | No se escribe registro                                                                                                     |
| 14 | Escritura masiva (insert, update o delete de varias filas)                                                | Un registro por fila afectada, cada uno con su `auditableId`                                                               |
| 15 | Padre que añade o quita enlaces de un pivote m2m con `auditing.isActive: true`                            | Un `BULK_CREATED` o `BULK_DELETED` por enlace, con el nombre del pivote, en la transacción de la escritura del padre      |

### Asunciones a verificar

- **[ASUNCIÓN]**: la declaración de auditoría la decide solo el YAML de la entidad (`auditing.isActive`, vía el repositorio generado); ninguna opción que pase el llamante la activa o desactiva.

### Implementa

- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:128` — `runAuditedWrite`: sin declaración de auditoría ni pivotes auditados es una llamada normal (`:140`); si no, lee la identidad antes de abrir transacción (`:144`) y ejecuta cuerpo, lectura previa, hooks y registros en una sola transacción: la del llamante o una propia (`:162-165`).
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:173` — `readMetaOnWriteTransaction`: la lectura previa corre en la transacción de la escritura.
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:188` — `recordPivotLinks`: registra los enlaces del pivote en la transacción del padre y falla si no hay transacción.
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:428` — `create`, `insert`, `updateById`, `update`, `updateAndIncrement`, `upsert`, `deleteById` y `delete` (`:428-817`) llaman a `runAuditedWrite` y registran con `audit(...)`.
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:71` — `readIdentity`: actor, impersonador, tenants (copia mutable) y correlación del `RequestContext`; lanza `RequestContextNotOpenError` fuera de contexto.
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:82` — `registerSideEffect`: un registro por fila (`:93-125`) y entrega al `AuditingWriter` con la transacción (`:129`).
- `packages/core-back/src/domain/request-context/request-context.errors.ts:6` — `RequestContextNotOpenError`.
- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-writer.adapter.ts:32` — inserta los registros en la transacción recibida (`:33-36`); un fallo de inserción se propaga y aborta la escritura auditada.

### Tests

- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'joins the caller transaction: no new transaction, no savepoint, everything on it'`
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'opens one transaction and runs pre-read, write, hook and records on it'`
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'a writer failure rejects the write and rolls the transaction back'`
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'opens no transaction and writes no record'`
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'outside a request context fails before opening a transaction or touching the table'`
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.auditing.spec.ts:'records the links on the transaction of the parent write, one record per link, under the pivot name'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'reads actor, impersonator, tenants and correlation id from the open context'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'returns an empty tenant list, never null, for a system actor without tenants'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'returns a null actor kind and id for an anonymous context'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'throws RequestContextNotOpenError outside a context'`
- `backend/test/acceptance/auditing/data-change-atomicity.e2e-spec.ts:'leaves neither the change nor its record when the caller transaction is rolled back'`
- `backend/test/acceptance/auditing/data-change-atomicity.e2e-spec.ts:'persists the change and its record when the same transaction commits (control)'`
- `backend/test/acceptance/auditing/data-change-atomicity.e2e-spec.ts:'rolls the change back when the record insert fails and no caller transaction exists'`
- `backend/test/acceptance/auditing/data-change-identity.e2e-spec.ts:'records the actor, the tenants and the correlation id sent with a GraphQL update'`
- `backend/test/acceptance/auditing/data-change-identity.e2e-spec.ts:'records the impersonator of an impersonated session'`
- `backend/test/acceptance/auditing/data-change-identity.e2e-spec.ts:'records a scheduled job as the declared system actor with no tenants'`
- `backend/test/acceptance/auditing/data-change-token-grant-identity.e2e-spec.ts:'a refresh grant that rewrites dPermissions records the account as the actor'`
- `backend/test/acceptance/auditing/data-change-token-grant-identity.e2e-spec.ts:'a client_credentials grant that rewrites dPermissions records the SERVICE account as the actor'`
- `backend/test/acceptance/auditing/data-change-token-grant-identity.e2e-spec.ts:'a failed grant (unknown refresh token) writes no record'`
- `backend/test/acceptance/auditing/data-change-pivot-links.e2e-spec.ts:'records one BULK_DELETED for the removed permission and one BULK_CREATED for the added one'`

### Reglas relacionadas

- **BR-AUDITING-DATA-CHANGE-002** — qué valores de las columnas llegan al registro.
- **BR-AUDITING-DATA-CHANGE-005** — con `AUDITING_DATA_CHANGE_ENABLED=false` el escritor no inserta registros.

---

## BR-AUDITING-DATA-CHANGE-002 — Los campos excluidos nunca aparecen en el registro; los enmascarados y los de tipo `secret`, `password` o `encrypted` aparecen como `[masked]`; no se guarda el cuerpo de la petición

| Campo      | Valor                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                                         |
| Severidad  | `blocking`                                                                                       |
| Origen     | `openspec/changes/archive/2026-12-17-add-transactional-data-auditing/proposal.md`                |
| Trigger en | repositorios Drizzle de cualquier agregado con `auditing.isActive: true` (`packages/core-back`)  |
| Efecto en  | auditing/data-change — `oldValue` y `newValue`                                                   |

Severidad `blocking`: el registro es legible por quien tenga `auditing.dataChange.get`; un secreto, un hash o un dato excluido en claro dentro de `oldValue` o `newValue` lo expondría a un lector que no debía verlo.

### Enunciado

Una propiedad listada en `auditing.excludedFields` (y siempre `createdAt`, `updatedAt` y `deletedAt`) no aparece en `oldValue` ni en `newValue`, ni con su valor ni como clave. Una propiedad listada en `auditing.maskedFields`, o de tipo `secret`, `password` o `encrypted`, aparece solo con el literal `"[masked]"`. El registro no tiene columnas para el cuerpo de la petición, la IP ni el user agent, y no los guarda.

### Casos exhaustivos

| #  | Situación                                                                                        | Resultado                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| 1  | Cambia un campo excluido junto a otro campo                                                      | El registro lleva el otro campo y ninguna clave del excluido                                               |
| 2  | `createdAt`, `updatedAt` o `deletedAt` en cualquier entidad auditada                             | Nunca aparecen                                                                                             |
| 3  | La actualización cambia solo campos excluidos o `updatedAt`                                      | No se escribe registro                                                                                     |
| 4  | Create o delete con un campo excluido                                                            | El campo no aparece en `newValue` / `oldValue`                                                             |
| 5  | Update que cambia un campo enmascarado                                                           | `"[masked]"` en `oldValue` y en `newValue`; los demás campos cambiados siguen legibles                     |
| 6  | Update que no toca un campo enmascarado                                                          | El campo no aparece en ningún valor                                                                        |
| 7  | Create o delete con un campo enmascarado que tiene valor                                         | `"[masked]"`, nunca el valor almacenado                                                                    |
| 8  | Create o delete con un campo enmascarado nulo                                                    | El campo se omite                                                                                          |
| 9  | Propiedad de tipo `secret`, `password` o `encrypted` no declarada en `maskedFields`              | Se enmascara igual: el generador une el tipo con la lista declarada                                        |
| 10 | Propiedad en `excludedFields` y también enmascarada por tipo o por declaración                   | Se excluye (gana la exclusión); nunca aparece ni como `"[masked]"`                                         |
| 11 | Valor de un custom field `ENCRYPTED` de una entidad auditada (`valueEncrypted`)                  | Aparece solo como `"[masked]"`                                                                             |
| 12 | Fila `SECRET` de `tools/key-value` (el cifrado vive en la columna `value`)                       | `value` se declara en `maskedFields`: el registro lleva `"[masked]"`, nunca el valor                       |
| 13 | Petición con cuerpo, IP y user agent                                                             | La tabla no tiene columnas para ellos y el registro no contiene su texto                                   |

### Implementa

- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:14` — `ALWAYS_EXCLUDED_FIELDS` (`createdAt`, `updatedAt`, `deletedAt`).
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:84` — une exclusiones fijas y declaradas, y quita de los enmascarados los excluidos (`:85`).
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:170` — `snapshot` (create/delete): omite excluidos, sustituye por `"[masked]"` el enmascarado con valor y omite el nulo.
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:190` — `delta` (update): solo columnas que difieren por igualdad profunda; enmascara por columna; devuelve `null` si no queda nada.
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.ts:16` — `AUDITING_MASKED_VALUE = '[masked]'`.
- `packages/cli/src/generator/domain/auditing.ts:22` — `resolveEffectiveAuditing`: lista enmascarada = declarada unida a toda propiedad `secret`/`password`/`encrypted`, menos las excluidas; `:60` y `:65` aplican lo mismo a las filas de i18n y de valores de custom fields.
- `backend/src/@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.ts:39` — declaración generada con `maskedFields: ['value']`.
- `blueprint/tools/key-value.module.yaml:8` — `auditing.maskedFields: [value]`.
- `blueprint/auditing/data-change.module.yaml:14` — columnas del registro: ninguna para cuerpo, IP, user agent, parámetros, método ni URL.

### Tests

- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'never carries createdAt, updatedAt or deletedAt'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'drops a declared excluded field from create and delete payloads'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'drops an excluded field that changed together with another field, even as a key'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'writes nothing when the only change is an excluded field'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'shows a changed masked field as "[masked]" on both sides'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'does not report an unchanged masked field'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'masks a field that holds a value on create, never leaking the stored value'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'masks a field on delete and omits a masked field that holds no value'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'keeps a masked field that is also excluded out of the record'`
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-auditing-agent.spec.ts:'masks per column on update, leaving the other changed columns readable'`
- `packages/cli/test/codegen/backend/auditing-repository-templates.test.ts:'merges typed masked properties into the declared list and drops excluded ones'`
- `packages/cli/test/codegen/backend/auditing-repository-templates.test.ts:'injects the writer and always masks the encrypted value column'`
- `backend/test/acceptance/auditing/data-change-masking.e2e-spec.ts:'records an iam/user password change as "[masked]", never the hash'`
- `backend/test/acceptance/auditing/data-change-masking.e2e-spec.ts:'records a tools/key-value SECRET update as "[masked]", never the value'`
- `backend/test/acceptance/auditing/data-change-masking.e2e-spec.ts:'never shows the excluded fields of a module that declares them'`
- `backend/test/acceptance/auditing/data-change-masking.e2e-spec.ts:'has no column for a request body, an ip or a user agent, and stores none of them'`
- `backend/test/acceptance/fixture/custom-field-value-auditing.e2e-spec.ts:'records the upsert and the delete of a value with the encrypted column masked'`

### Reglas relacionadas

- **BR-TOOLS-KEY-VALUE-001** — un valor SECRET se cifra en `value`; por eso `value` va enmascarado en el registro.
- **BR-AUDITING-DATA-CHANGE-001** — cuándo se escribe un registro y con qué identidad.

---

## BR-AUDITING-DATA-CHANGE-003 — El registro de auditoría es inmutable: la API solo lee, y solo la purga por retención borra

| Campo      | Valor                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                                         |
| Severidad  | `blocking`                                                                                       |
| Origen     | `openspec/changes/archive/2026-12-17-add-transactional-data-auditing/proposal.md`                |
| Trigger en | auditing/data-change — API REST y GraphQL                                                        |

Severidad `blocking`: si una operación de escritura de la API pudiera alterar o borrar registros, la auditoría dejaría de servir como evidencia.

### Enunciado

El módulo `auditing/data-change` solo expone operaciones de lectura (buscar por id, buscar, obtener, paginar, contar) por REST y GraphQL: no existe ninguna operación de alta, modificación ni borrado. Los registros los escribe solo el escritor de auditoría, y solo los borra la purga por retención. Toda lectura exige el permiso `auditing.dataChange.get`.

### Casos exhaustivos

| #  | Situación                                                                                           | Resultado                                                                                          |
| -- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1  | Mutación GraphQL de alta, modificación, upsert o borrado de `data-change`                           | No existe en el esquema (`Cannot query field`), ni con permisos de escritura                       |
| 2  | `POST` de alta, `PUT` de modificación o upsert, o `DELETE` sobre `auditing/data-change(s)`          | 404: la ruta no existe                                                                             |
| 3  | Lectura (find, get, paginate, count) con el permiso `auditing.dataChange.get`                       | Devuelve los registros, incluidos los de sistema sin tenants                                       |
| 4  | Lectura de una cuenta sin `auditing.dataChange.get`                                                 | 403 y ningún registro                                                                              |
| 5  | Inserción de registros                                                                              | Solo por el escritor de auditoría, en la transacción de la escritura auditada                      |
| 6  | Borrado de registros                                                                                | Solo por la purga por retención (BR-AUDITING-DATA-CHANGE-004)                                      |

### Implementa

- `blueprint/auditing/data-change.module.yaml:119` — `excludedOperations`: create, createBatch, delete, deleteById, update, updateAndIncrement, updateById y upsert (más `getRaw`, `max`, `min`, `sum`) no se generan.
- `backend/src/@api/auditing/data-change/controllers/auditing-paginate-data-changes.controller.ts:13` — `@Auth('auditing.dataChange.get')` en cada lectura REST (`controllers/`: count, find, find-by-id, get, paginate).
- `backend/src/@api/auditing/data-change/resolvers/auditing-paginate-data-changes.resolver.ts:12` — `@Auth('auditing.dataChange.get')` en cada lectura GraphQL (`resolvers/`: las mismas cinco).
- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-writer.adapter.ts:32` — única vía de inserción de registros.
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:96` — único `DELETE` sobre la tabla.

### Tests

- `backend/test/acceptance/auditing/data-change-read-only.e2e-spec.ts:'GraphQL has no %s mutation, even for a holder of write permissions'`
- `backend/test/acceptance/auditing/data-change-read-only.e2e-spec.ts:'REST has no %s %s route'`
- `backend/test/acceptance/auditing/data-change-read-only.e2e-spec.ts:'control: a mutation that does exist reports a missing argument, not a missing field'`
- `backend/test/acceptance/auditing/data-change-read-only.e2e-spec.ts:'refuses a read without auditing.dataChange.get (403)'`
- `backend/test/acceptance/auditing/data-change-read-only.e2e-spec.ts:'shows a system record to a reader with the permission'`

### Reglas relacionadas

- **BR-AUDITING-DATA-CHANGE-004** — la única vía de borrado.

---

## BR-AUDITING-DATA-CHANGE-004 — Los registros se borran de forma definitiva al superar la retención configurada (`auditing.retentionDays`); un valor ausente o inválido no borra nada

| Campo      | Valor                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                                         |
| Severidad  | `blocking`                                                                                       |
| Origen     | `openspec/changes/archive/2026-12-17-add-transactional-data-auditing/proposal.md`                |
| Trigger en | auditing/data-change — purga diaria y clave `auditing.retentionDays` de `tools/key-value`        |

Severidad `blocking`: una retención mal leída que borrara por defecto destruiría el historial; una que no se ejecutara haría crecer la tabla sin límite.

### Enunciado

Una vez al día se borran definitivamente los registros cuya fecha de creación es anterior a `auditing.retentionDays` días. Si la clave falta, está inactiva o su valor no es un entero de 1 o más, no se borra nada y se registra un aviso que nombra la clave: el framework no elige un periodo por su cuenta. La clave se siembra con 365 y un reinicio no pisa el valor que un operador haya puesto.

### Casos exhaustivos

| #  | Situación                                                                                | Resultado                                                                                       |
| -- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1  | Retención 30; registro de hace 31 días                                                   | Se borra                                                                                        |
| 2  | Retención 30; registro de hace 29 días                                                   | Se conserva                                                                                     |
| 3  | Más registros caducados que el tamaño de lote (5000)                                     | Se borran en varios lotes, cada uno en su transacción, hasta que un lote devuelve menos del tamaño |
| 4  | Otra instancia tiene el bloqueo advisory                                                 | Esta instancia no borra nada y termina; si lo pierde entre lotes, conserva lo ya borrado        |
| 5  | Clave inexistente, inactiva (la lectura devuelve `null`) o no numérica                   | No se borra nada; aviso que nombra `auditing.retentionDays`                                     |
| 6  | Valor `0`, negativo, no entero, `NaN` o infinito                                         | No se borra nada; aviso que nombra la clave                                                     |
| 7  | Primer arranque sin la clave                                                             | Se crea con tipo `NUMBER` y valor `365`                                                         |
| 8  | Reinicio con la clave modificada por un operador                                         | El valor del operador se conserva                                                               |
| 9  | `AUDITING_DATA_CHANGE_ENABLED=false`                                                                 | La purga se ejecuta igual (BR-AUDITING-DATA-CHANGE-005)                                         |
| 10 | Borrado                                                                                  | Definitivo, en la base de datos, sin cargar las filas en la aplicación                          |

### Implementa

- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:56` — `@Cron('0 4 * * *')` en UTC, con nombre `auditing-data-change-retention`.
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:59` — lee `auditing.retentionDays` antes de abrir transacción; `:61` rechaza lo que no sea entero de 1 o más (`:62-65` aviso y `null`).
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:71` — bucle de lotes hasta que uno sea menor que `AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE` (`:13`).
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:85` — `purgeBatch`: transacción con `pg_try_advisory_xact_lock` (`:87-94`) y `DELETE ... WHERE id IN (SELECT ... LIMIT)` sin `RETURNING` (`:96-101`).
- `backend/src/@app/auditing/auditing.seed.ts:41` — siembra `auditing.retentionDays`, `NUMBER`, `365`.
- `backend/src/@api/auditing/auditing.seeder.ts:20` — `seedAll` sin `value` en `conflictUpdateFields`, así que un reinicio no pisa el valor del operador (`:22`).
- `backend/src/@api/auditing/auditing.module.ts:36` — registra el servicio de retención.

### Tests

- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'deletes nothing and warns naming the key when the value is %s'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'runs daily, in UTC, under its own name'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'reads the key before opening any transaction'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'stops without deleting when another instance holds the lock'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'deletes in batches, one transaction each, until a batch is smaller than the batch size'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'stops mid-way when the lock is lost between batches, keeping what was deleted'`
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.spec.ts:'binds the cutoff and the batch size as parameters and never uses RETURNING'`
- `backend/src/@api/auditing/auditing.seeder.spec.ts:'seeds the retention key-value through the tools port, keyed by id'`
- `` backend/src/@api/auditing/auditing.seeder.spec.ts:'never updates `value` on conflict, so a retention an operator set survives every boot' ``
- `backend/test/acceptance/auditing/data-change-retention.e2e-spec.ts:'seeds auditing.retentionDays as 365 and keeps an operator value across a reboot of the seeder'`
- `backend/test/acceptance/auditing/data-change-retention.e2e-spec.ts:'purges the records older than the retention and keeps the newer ones'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-CONVERSATION-001** — misma semántica de retención (días configurados, borrado definitivo, valor inválido no borra); aquí un valor válido es un entero de 1 o más.
- **BR-TOOLS-KEY-VALUE-001** — una clave inactiva leída por el puerto devuelve `null`, y la purga la trata como valor inválido.
- **BR-AUDITING-DATA-CHANGE-003** — la purga es la única vía de borrado.

---

## BR-AUDITING-DATA-CHANGE-005 — La auditoría solo se desactiva desde el servidor con `AUDITING_DATA_CHANGE_ENABLED=false`, leída al arrancar: ningún repositorio escribe registros, el arranque lo indica en el log y la purga por retención sigue ejecutándose; ningún administrador de la aplicación puede desactivarla

| Campo      | Valor                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                                         |
| Severidad  | `blocking`                                                                                       |
| Origen     | `openspec/changes/archive/2026-12-17-add-transactional-data-auditing/proposal.md`                |
| Trigger en | arranque del backend — variable de entorno `AUDITING_DATA_CHANGE_ENABLED`                                    |
| Efecto en  | auditing/data-change — el escritor que reciben todos los repositorios auditados                  |

Severidad `blocking`: una auditoría que se apaga en silencio por un valor mal escrito, o desde una pantalla, deja un hueco en la traza sin que nadie lo vea.

### Enunciado

El backend lee `AUDITING_DATA_CHANGE_ENABLED` una sola vez al arrancar: ausente o `true` activa la auditoría; `false` la desactiva y escribe una única línea de aviso en el log de arranque; cualquier otro valor aborta el arranque con un error que nombra la variable y el valor. Desactivada, las escrituras de las entidades auditadas se completan pero ningún repositorio guarda registros, y la purga por retención sigue ejecutándose. Ningún ajuste en tiempo de ejecución (por ejemplo una clave de key-value) puede desactivarla.

### Casos exhaustivos

| #  | Situación                                                          | Resultado                                                                                        |
| -- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 1  | `AUDITING_DATA_CHANGE_ENABLED` ausente                                         | Auditoría activa: se escribe un registro por cada escritura auditada                             |
| 2  | `AUDITING_DATA_CHANGE_ENABLED=true`                                            | Auditoría activa                                                                                 |
| 3  | `AUDITING_DATA_CHANGE_ENABLED=false`                                           | Se enlaza el escritor vacío; alta, modificación y borrado de entidades auditadas no dejan registro |
| 4  | `AUDITING_DATA_CHANGE_ENABLED=false` en el arranque                            | El log de arranque contiene exactamente un aviso que lo indica                                   |
| 5  | `AUDITING_DATA_CHANGE_ENABLED` con cualquier otro valor (`yes`, vacío, `TRUE`, `1`) | El arranque falla con un error que nombra `AUDITING_DATA_CHANGE_ENABLED` y el valor                     |
| 6  | `AUDITING_DATA_CHANGE_ENABLED=false` con registros caducados                   | La purga por retención sigue borrándolos                                                         |
| 7  | `AUDITING_DATA_CHANGE_ENABLED=false`                                           | Las declaraciones `auditing.isActive` de los YAML no cambian; solo deja de persistirse el registro |
| 8  | Un administrador intenta desactivar la auditoría desde la aplicación (API, key-value) | No existe esa vía: el único lector del interruptor es el arranque del backend            |
| 9  | Cambio de `AUDITING_DATA_CHANGE_ENABLED` con el backend en marcha              | No tiene efecto hasta el siguiente arranque                                                      |

### Implementa

- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-enabled.function.ts:8` — `parseAuditingDataChangeEnabled`: ausente o `'true'` → activa; `'false'` → desactivada; otro valor lanza `AUDITING_DATA_CHANGE_ENABLED must be 'true' or 'false', got '<valor>'`.
- `backend/src/@bridges/providers/auditing-data-change-writer.bridge.ts:14` — `createAuditingWriter`: decide una vez, al arrancar, qué escritor reciben los repositorios (`:15` lee la variable); con `false` escribe un único aviso (`:17-19`) y enlaza el adaptador vacío (`:20`).
- `backend/src/@bridges/providers/auditing-data-change-writer.bridge.ts:23` — proveedor de `AuditingWriter` por fábrica; `backend/src/@bridges/bridges.module.ts:139` lo registra.
- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-writer-disabled.adapter.ts:9` — adaptador vacío: `write` no hace nada.
- `backend/src/@app/auditing/data-change/shared/services/auditing-data-change-retention.service.ts:56` — la purga no depende del escritor, así que sigue activa con la auditoría desactivada.

### Tests

- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-enabled.function.spec.ts:'maps %s to %s'`
- `backend/src/@bridges/auditing/data-change/adapters/auditing-data-change-enabled.function.spec.ts:'throws naming the variable and the value for %j'`
- `backend/src/@bridges/providers/auditing-data-change-writer.bridge.spec.ts:'binds the disabled adapter and logs exactly one warning when the variable is false'`
- `backend/src/@bridges/providers/auditing-data-change-writer.bridge.spec.ts:'fails the boot on an invalid value'`
- `backend/test/acceptance/auditing/data-change-disabled.e2e-spec.ts:'lets create, update and delete of an audited entity succeed and leaves no record'`
- `backend/test/acceptance/auditing/data-change-disabled.e2e-spec.ts:'still purges the expired records'`
- `backend/test/acceptance/auditing/data-change-disabled.e2e-spec.ts:'records the same lifecycle, attributed to the account'` (control con la variable en `true`)

Los casos 8 y 9 se derivan de que `AUDITING_DATA_CHANGE_ENABLED` solo se lee en `auditing-data-change-writer.bridge.ts:15` (búsqueda en `backend/src` y `packages/core-back/src`); ningún test los comprueba de forma directa.

### Reglas relacionadas

- **BR-AUDITING-DATA-CHANGE-001** — el registro que deja de escribirse cuando está desactivada.
- **BR-AUDITING-DATA-CHANGE-004** — la purga que sigue ejecutándose.
