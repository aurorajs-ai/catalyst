---
bounded_contexts:
  - tools
aggregates:
  - tools/table-view
last_updated: 2026-12-01
keywords:
  - vista guardada
  - saved view
  - table view
  - tableView
  - tableId
  - vista compartida
  - shared view
  - vista predeterminada
  - default view
  - compartir vista
  - tools.tableView.share
  - dAncestorTenants
paths:
  - blueprint/tools/table-view.module.yaml
  - backend/src/@app/tools/table-view/**
  - backend/src/@api/tools/table-view/**
  - frontend/src/app/domains/admin/apps/tools/table-view/**
---

# Reglas de Table View

> **Glosario**:
>
> - **Vista (`tools/table-view`)**: configuración guardada de un listado, identificado por su `tableId` (`<bc>.<módulo>.<variante>[.<dataKey>]`). Guarda filtros, columnas y ordenación; nunca búsqueda, página ni tamaño.
> - **Vista personal**: vista con `isShared = false`; solo la ve su propietario.
> - **Vista compartida**: vista con `isShared = true` y un `tenantId`; la ven las cuentas de ese tenant y de sus tenants hijos.
> - **Vista predeterminada**: vista personal con `isDefault = true`, una por cuenta y `tableId`; guarda solo las columnas.
> - **Tenant directo**: tenant de `AuthenticatedAccount.tenants`, nunca de `dTenants`.

---

## BR-TOOLS-TABLE-VIEW-001 — Una cuenta ve sus vistas personales y las compartidas de sus tenants directos o sus antecesores, solo con el permiso de lectura derivado del tableId

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |

### Enunciado

Toda operación sobre vistas exige el permiso de lectura del listado, derivado de los dos primeros segmentos del `tableId` (`<bc>.<módulo>.get`) y nunca enviado por el cliente; `iam.sudo` no exime. Listar las vistas de un `tableId` devuelve las vistas personales de la propia cuenta y las compartidas de ese `tableId` cuyo tenant sea un tenant directo de la cuenta o un antecesor de alguno; nunca los descendientes que `dTenants` pueda añadir ni las vistas personales de otras cuentas.

### Casos exhaustivos

| #  | Escenario                                                                                         | Resultado                                                              |
| -- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1  | Cuenta con `iam.tag.get` lista las vistas de `iam.tag.list`                                        | Permitido                                                              |
| 2  | Cuenta sin `iam.tag.get` lista, crea, edita o borra una vista de `iam.tag.list`                    | `403`; nada se lee ni se escribe                                       |
| 3  | Cuenta con `iam.sudo` pero sin el permiso derivado                                                 | `403`: `iam.sudo` no exime                                             |
| 4  | `tableId` con clave de datos (`reporting.report.viewer.<reportId>`), cuenta con `reporting.report.get` | Permitido: solo cuentan los dos primeros segmentos                  |
| 5  | `tableId` mal formado                                                                              | `400` antes de mirar permisos                                          |
| 6  | Vista compartida en el tenant padre P; cuenta cuyo tenant directo es el hijo C                     | La ve (antecesor)                                                      |
| 7  | Vista compartida en un tenant hermano; cuenta cuyo único tenant directo es el otro hermano        | No la ve                                                               |
| 8  | Vista compartida en el hijo C; cuenta cuyo tenant directo es P (aunque tenga `hasAddChildTenants`) | No la ve: los descendientes de `dTenants` no cuentan                   |
| 9  | Vista compartida en un tenant que es a la vez directo y antecesor de la cuenta                     | La ve, y el tenant se consulta una sola vez                            |
| 10 | Vista personal (`isShared = false`) de otra cuenta                                                 | Nunca se devuelve                                                      |
| 11 | Vistas de otro `tableId`                                                                           | Nunca se devuelven                                                     |
| 12 | Cuenta sin ningún tenant                                                                           | Solo sus vistas personales (la rama compartida se omite: fail-closed)  |
| 13 | Orden de la respuesta                                                                              | Predeterminada primero, después por nombre ascendente                  |

### Implementa

- `backend/src/@app/tools/table-view/application/get-visible/tools-get-visible-table-view.handler.ts:29` — exige la lectura derivada del `tableId` antes de leer.
- `backend/src/@app/tools/table-view/application/get-visible/tools-get-visible-table-view.handler.ts:32-48` — construye el `QueryStatement` desde el principal: ramas personal (`:37`) y compartida (`:40-44`, solo si hay tenants), tenants = directos (`account.tenants`) + `dAncestorTenants`; nada filtra después.
- `backend/src/@app/tools/table-view/domain/tools-assert-table-view-read-permission.function.ts:11-20` y `.../tools-table-view-read-permission.function.ts:5-9` — valida el `tableId` (400) y lanza 403 sin `<bc>.<módulo>.get`; sin bypass de `iam.sudo`.
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.ts:37`, `.../update-own/tools-update-own-table-view.handler.ts:45` y `.../delete-own/tools-delete-own-table-view.handler.ts:35` — la misma exigencia en el resto de operaciones (en update y delete sobre el `tableId` almacenado).
- `backend/src/@app/tools/table-view/domain/tools-table-view-account.types.ts:5-11` — el principal solo aporta `tenants` directos y `dAncestorTenants`; `tools` no importa nada de `@app/iam`.

### Tests

- `backend/src/@app/tools/table-view/application/get-visible/tools-get-visible-table-view.handler.spec.ts` — `'queries the tableId, the own personal views and the shared views of direct tenants and ancestors'`, `'never widens the shared branch with the descendants that dTenants may add'`, `'lists a tenant that is both direct and ancestor once'`, `'adds no shared branch when the account has no tenant at all'`, `'refuses with a 403 without the read permission derived from the tableId and reads nothing'`, `'refuses iam.sudo without the derived permission'`, `'refuses a malformed tableId with a 400 and reads nothing'`.
- `backend/src/@app/tools/table-view/domain/tools-assert-table-view-read-permission.function.spec.ts` — `'passes when the account holds the permission derived from the tableId'`, `'refuses with a 403 when the permission is missing'`, `'does not exempt iam.sudo'`, `'refuses a malformed tableId with a 400 before reading permissions'`.
- `backend/src/@app/tools/table-view/domain/tools-table-view-read-permission.function.spec.ts` — `describe('toolsTableViewReadPermission')` (caso 4, clave de datos).
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'a sibling tenant does not see the shared view of another sibling'`, `'a member of the same tenant sees the shared view'`, `'a child tenant sees the view shared in its parent, not the one of a sibling branch'`, `'the parent tenant does not see a view shared in its child'`, `'without the permission derived from the tableId the read is a 403'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-023** — define `dAncestorTenants`, el snapshot que esta regla lee para los antecesores (vive en `iam/business-rules/account.md`).
- **BR-TOOLS-TABLE-VIEW-002** — quién puede compartir y en qué tenant.
- **BR-TOOLS-TABLE-VIEW-003** — quién edita y borra.

---

## BR-TOOLS-TABLE-VIEW-002 — Compartir exige el permiso global y un tenant directo del propietario

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |

### Enunciado

Una vista solo pasa a compartida si su propietario tiene el permiso global `tools.tableView.share` y su `tenantId` es uno de los tenants DIRECTOS del propietario (nunca un antecesor ni un descendiente, y el servidor jamás elige tenant por él). Una vista personal no lleva tenant; sin el permiso, la cuenta solo crea y conserva vistas personales.

### Casos exhaustivos

| #  | Escenario                                                                                          | Resultado                                                          |
| -- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1  | Con `tools.tableView.share`, crea una vista compartida en uno de varios tenants directos           | Se guarda compartida en ese tenant                                 |
| 2  | Sin `tools.tableView.share`, crea una vista compartida                                             | `403`; nada se escribe                                             |
| 3  | Sin `tools.tableView.share`, crea una vista personal                                               | Se crea                                                            |
| 4  | Compartida sin `tenantId`                                                                          | `400`                                                              |
| 5  | Compartida en un antecesor del tenant directo, o en un tenant ajeno                                | `400`; nada se escribe                                             |
| 6  | Compartida en un descendiente que solo `dTenants` contiene                                         | `400`                                                              |
| 7  | Crea una vista no compartida enviando un `tenantId`                                                | El tenant se descarta: se guarda sin tenant                        |
| 8  | Update: el propietario comparte una vista personal sin el permiso                                  | `403`; nada se escribe                                             |
| 9  | Update: el propietario comparte en un tenant directo / la mueve a otro tenant directo              | Permitido (con el permiso)                                         |
| 10 | Update: la mueve a un antecesor, a un tenant ajeno o sin tenant                                    | `400`                                                              |
| 11 | Update: renombra una vista ya compartida, sin cambiar de tenant                                    | Permitido sin volver a exigir el permiso ni el tenant directo      |
| 12 | Update: deja de compartir                                                                          | `isShared = false` y `tenantId = null`, aunque el payload nombre un tenant |
| 13 | El permiso `tools.tableView.share` existe en el catálogo tras el arranque                          | Sembrado en el seed de `tools`                                     |

### Implementa

- `backend/src/@app/tools/table-view/domain/tools-assert-table-view-shareable.function.ts:14-25` — `403` sin el permiso global (`:18-20`); `400` si falta el tenant o no está entre `account.tenants` (`:22-24`).
- `backend/src/@app/tools/table-view/domain/tools-table-view-permissions.constant.ts:5` — `TOOLS_TABLE_VIEW_SHARE_PERMISSION = 'tools.tableView.share'` (cadena, sin dependencia de código con su dueño).
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.ts:35-52` — `isShared` solo si es `true`; valida con `toolsAssertTableViewShareable` (`:41`); `tenantId` nulo si no es compartida (`:52`).
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.ts:81-99` — `resolveOwnerSharing`: dejar de compartir limpia el tenant (`:88`), el permiso y el tenant directo se exigen solo al pasar a compartida o cambiar de tenant (`:94-96`).
- `backend/src/@app/tools/tools.seed.ts` — siembra `tools.tableView.share`.

### Tests

- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.spec.ts` — `'drops the tenant of a view that is not shared'`, `'shares in the direct tenant the owner chose among several'`, `'refuses to share without tools.tableView.share and writes nothing'`, `'still creates a personal view without the share permission'`, `'rejects a shared view without tenant with a 400'`, `it.each` `'rejects sharing in %s with a 400'`, `'rejects a descendant that only dTenants carries'`.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.spec.ts` — `'shares a personal view in one of its direct tenants'`, `'refuses to share without the share permission and writes nothing'`, `it.each` `'rejects sharing with %s with a 400'`, `'moves a shared view to another direct tenant'`, `'unsharing clears the tenant'`, `'unsharing clears the tenant even when the payload still names one'`, `'renames an already shared view without asking for the share permission again'`.
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'seeds the tools.tableView.share permission at boot (task 4.4)'`.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-001** — quién ve lo compartido.
- **BR-TOOLS-TABLE-VIEW-003** — `iam.sudo` no puede cambiar el reparto de una vista ajena.
- **BR-TOOLS-TABLE-VIEW-006** — la vista predeterminada nunca se comparte.

---

## BR-TOOLS-TABLE-VIEW-003 — Solo el propietario edita y elimina sus vistas; iam.sudo edita y elimina las compartidas ajenas y nunca las personales ajenas

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |

### Enunciado

Una cuenta edita y elimina solo las vistas que posee, y quien tenga `iam.sudo` además las compartidas de otras cuentas (incluidas las sin propietario), nunca las personales ajenas. Una vista fuera de ese alcance se responde como no encontrada, para no revelar su existencia; sobre una vista ajena, `iam.sudo` cambia el nombre y el estado pero no el reparto (ni `isShared` ni `tenantId`).

### Casos exhaustivos

| #  | Escenario                                                                                          | Resultado                                                          |
| -- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1  | El propietario renombra o borra su vista                                                           | Aplicado; el cambio va acotado por la restricción de propietario   |
| 2  | Otra cuenta sin `iam.sudo` edita o borra una vista ajena (personal o compartida)                   | `404`; la vista no cambia                                          |
| 3  | `iam.sudo` renombra o borra una vista compartida de otra cuenta                                    | Aplicado                                                           |
| 4  | `iam.sudo` edita o borra una vista compartida sin propietario                                      | Aplicado                                                           |
| 5  | `iam.sudo` edita o borra una vista PERSONAL de otra cuenta                                         | `404`; la vista no cambia                                          |
| 6  | `iam.sudo` cambia el tenant o hace personal una vista compartida ajena                             | `400`; la vista no cambia                                          |
| 7  | `iam.sudo` envía un payload que repite el reparto actual                                           | Aceptado (no es un cambio)                                         |
| 8  | `iam.sudo` sobre su propia vista                                                                   | Conserva todos los derechos de propietario                         |
| 9  | Edición/borrado de una vista sin el permiso de lectura de su `tableId` almacenado (también `iam.sudo`) | `403`                                                           |
| 10 | Payload de edición con `tableId`, propietario o `isDefault`                                        | Se ignoran: solo se leen `name`, `state`, `isShared` y `tenantId`  |
| 11 | Payload que no cambia nada                                                                         | No se escribe                                                      |
| 12 | Pantalla de administración generada | Solo lectura: toda escritura generada y `getRaw` están excluidas, y la mutación GraphQL solo expone las cuatro operaciones del propietario |

### Implementa

- `backend/src/@app/tools/table-view/domain/tools-table-view-ownership-constraint.function.ts:11-21` — restricción del repositorio: `ownerAccountId = cuenta`, más `isShared = true` si tiene `iam.sudo` (`:20`); nunca las personales ajenas.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.ts:39-43` — busca con la restricción; fuera de alcance es `toolsTableViewNotFound`; `:45` permiso sobre el `tableId` almacenado.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.ts:50-53` y `:105-115` — `assertForeignSharingUnchanged`: sobre vista ajena el reparto no puede cambiar (`toolsTableViewForeignSharingChange`, 400).
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.service.ts:15-25` — la restricción entra en el `find-first` propio del repositorio, así que fuera de alcance falla igual que un id inexistente.
- `backend/src/@app/tools/table-view/application/delete-own/tools-delete-own-table-view.handler.ts:29-37` — misma restricción, 404 y permiso sobre el `tableId` almacenado.
- `backend/src/@app/tools/table-view/domain/tools-table-view-errors.function.ts:56-71` — errores 400 / 404.
- `blueprint/tools/table-view.module.yaml:102-111` — `excludedOperations` excluye `create`, `createBatch`, `delete`, `deleteById`, `getRaw`, `update`, `updateAndIncrement`, `updateById` y `upsert` (caso 12).
- `backend/src/@api/tools/table-view/graphql/tools-table-view.graphql:150-160` — el bloque `Mutation` solo contiene las tres mutaciones del propietario (`toolsCreateOwnTableView`, `toolsUpdateOwnTableView`, `toolsDeleteOwnTableView`) y `toolsSetActiveTableView` (caso 12).

### Tests

- `backend/src/@app/tools/table-view/domain/tools-table-view-ownership-constraint.function.spec.ts` — `'limits an ordinary account to the views it owns'`, `'adds every shared view for iam.sudo, never the personal views of others'`.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.spec.ts` — `'renames the view writing only the changed column, scoped to the owner'`, `'writes nothing when the payload changes nothing'`, `'answers not found for a view outside its reach and writes nothing'`, `'does not let iam.sudo skip the stored tableId permission'`, `'ignores a tableId, owner or default flag in the payload'`; `describe('as iam.sudo on a view of another account')`: `'looks the view up with the sudo constraint'`, `'edits name and state of a shared view of another account'`, `'edits a shared view that has no owner'`, `'answers not found for a personal view of another account'`, `'accepts a payload that repeats the current sharing'`; `describe('as iam.sudo on its own view')`: `'keeps the full owner rights'`.
- `backend/src/@app/tools/table-view/application/delete-own/tools-delete-own-table-view.handler.spec.ts` — `'deletes an own view, scoped to the owner'`, `'answers not found for a view outside its reach and deletes nothing'`, `'deletes a shared view of another account as iam.sudo, with the sudo constraint'`, `'deletes a shared view that has no owner as iam.sudo'`, `'answers not found for a personal view of another account even as iam.sudo'`, `'checks the read permission against the stored tableId, sudo included'`.
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'another account cannot update the personal view of someone else'`, `'another account cannot delete the personal view of someone else'`, `'iam.sudo cannot update the personal view of another account'`, `'iam.sudo cannot delete the personal view of another account'`, `'iam.sudo renames a shared view of another account but cannot change its sharing'`, `'iam.sudo deletes a shared view of another account'`.

- Caso 12 no tiene test propio: se sostiene por lectura del YAML y del esquema GraphQL.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-001** — el permiso de lectura derivado se aplica también aquí.
- **BR-TOOLS-TABLE-VIEW-002** — el reparto lo decide el propietario.
- **BR-TOOLS-TABLE-VIEW-005** — las vistas compartidas sin propietario solo las gestiona `iam.sudo`.

---

## BR-TOOLS-TABLE-VIEW-004 — Hay una sola vista predeterminada personal por cuenta y tabla, y solo guarda columnas

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                    |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |

### Enunciado

Guardar las columnas por defecto de un `tableId` crea o reemplaza la única vista predeterminada personal de la cuenta para ese `tableId`, escribiendo solo su disposición de columnas; dos guardados concurrentes no producen dos vistas predeterminadas porque el id se deriva de forma determinista de la cuenta y el `tableId`. La vista predeterminada nunca se comparte y ninguna otra operación convierte una vista en predeterminada ni una predeterminada en normal.

### Casos exhaustivos

| #  | Escenario                                                                                          | Resultado                                                          |
| -- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1  | Primer guardado de columnas de `iam.tag.list`                                                      | Una vista personal, sin tenant, `isDefault = true`, nombre `default`, con esas columnas |
| 2  | Segundo guardado de la misma cuenta y `tableId`                                                    | La misma vista (mismo id) con las columnas nuevas; no hay segunda predeterminada |
| 3  | El `filter` o `sort` ya presentes en la fila                                                       | Se conservan; solo se reemplazan las columnas                      |
| 4  | Dos guardados concurrentes de la misma cuenta y `tableId`                                          | Exactamente una fila: el id determinista y el `INSERT ... ON CONFLICT (id) DO UPDATE` los hacen converger |
| 5  | Otra cuenta, o otro `tableId`                                                                      | Id distinto: una predeterminada por cuenta y tabla                 |
| 6  | El propietario intenta compartir su vista predeterminada                                           | `400` (`toolsTableViewDefaultNotShareable`)                        |
| 7  | Crear o editar con `isDefault` en el payload                                                       | Ignorado: `create-own` escribe `isDefault: false` y `update-own` no lee el campo |
| 8  | Guardar sin el permiso de lectura del `tableId`                                                    | `403`; no se escribe                                               |
| 9  | `columns` que no es una disposición de columnas válida                                             | `400` (se valida como la parte `columns` de un estado de vista)    |

### Implementa

- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.ts:90` — la predeterminada no puede compartirse.
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.ts:53` — `isDefault: false` en toda creación normal.

### Tests

- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.spec.ts` — `'never turns the default view into a shared one'`, `'ignores a tableId, owner or default flag in the payload'`.
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.spec.ts` — `'takes the owner from the token whatever the payload says and never writes isDefault'`.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-002** — la predeterminada queda fuera de lo compartible.
- **BR-TOOLS-TABLE-VIEW-005** — al borrar la cuenta, su predeterminada se borra con sus vistas personales.

---

### Derogación

Derogada el 2026-12-02 a partir del cambio archivado `openspec/changes/archive/2026-12-02-add-table-views-manager/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-TOOLS-TABLE-VIEW-005 — Al eliminar una cuenta se borran sus vistas personales y sus vistas compartidas quedan sin propietario

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |
| Trigger en | iam/account (`iamDeleteAccountById`, evento `iam.account.deleted`)                             |
| Efecto en  | tools/table-view — filas con `ownerAccountId` = cuenta borrada: las no compartidas se eliminan, las compartidas pasan a `ownerAccountId = null` |

### Enunciado

Cuando se elimina una cuenta, sus vistas personales (la predeterminada incluida) se borran y sus vistas compartidas se conservan sin propietario: siguen visibles para su tenant según BR-TOOLS-TABLE-VIEW-001 y solo `iam.sudo` puede editarlas o borrarlas (BR-TOOLS-TABLE-VIEW-003). La limpieza reacciona al evento `iam.account.deleted` fuera de la transacción del borrado, porque una clave foránea no puede borrar unas filas y anular otras.

### Diagrama de cascada

```
iamDeleteAccountById  (@EmitEvent 'iam.account.deleted')
  │
  ▼ ToolsTableViewAccountDeletedListener (tools; fire-and-forget, fuera de la transacción)
  │
  ├─▶ DELETE  vistas con ownerAccountId = id  AND isShared = false   (personales + predeterminada)
  │
  └─▶ UPDATE  vistas con ownerAccountId = id  AND isShared = true    →  ownerAccountId = null
```

### Casos exhaustivos

| #  | Escenario                                                                                          | Resultado                                                          |
| -- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1  | Cuenta con una vista personal y la predeterminada                                                   | Ambas se eliminan                                                  |
| 2  | Cuenta con una vista compartida en el tenant T                                                      | La vista sigue en T con `ownerAccountId = null`                    |
| 3  | Tras borrar la cuenta, otra cuenta cuyo tenant directo es T lista las vistas                        | Sigue viendo la vista compartida                                   |
| 4  | Las vistas de otras cuentas                                                                         | No se tocan: ambas sentencias se acotan a la cuenta borrada        |
| 5  | Una vista compartida, en cualquier orden de las dos escrituras                                      | Nunca se borra                                                     |
| 6  | Una vista compartida sin propietario                                                                | Solo `iam.sudo` la edita o borra (BR-TOOLS-TABLE-VIEW-003)         |
| 7  | Falla la limpieza después de borrar la cuenta                                                       | Las personales quedan huérfanas e invisibles (su dueña ya no puede entrar); el cargador de eventos registra el fallo; sin `try/catch` |

### Implementa

- `backend/src/@app/tools/table-view/shared/services/tools-table-view-account-deleted.listener.ts:24-42` — `@OnEvent('iam.account.deleted')`: `DELETE` de las no compartidas (`:28-32`) y `UPDATE ownerAccountId = null` de las compartidas (`:34-41`).
- `backend/src/@app/tools/table-view/shared/services/tools-table-view-account-deleted.listener.ts:6-9` — el contrato del evento se tipa localmente: importarlo de `@app/iam` sería un import entre BC (HR-BRIDGES-004).
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts:33` — `@EmitEvent('iam.account.deleted')`, el trigger.
- `backend/src/@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.schema.ts:23` — `owner_account_id uuid` nullable y sin clave foránea.

### Tests

- `backend/src/@app/tools/table-view/shared/services/tools-table-view-account-deleted.listener.spec.ts` — `'deletes the non-shared views of the account, personal and default alike'`, `'keeps the shared views of the account and clears their owner'`, `'scopes every statement to the deleted account, so no other account is touched'`, `'never deletes a shared view, whatever the order of the two writes'`.
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'deleting the owner account removes its personal view and leaves its shared view ownerless'`.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-001** — la vista sin propietario sigue visible para su tenant.
- **BR-TOOLS-TABLE-VIEW-003** — solo `iam.sudo` gestiona la vista sin propietario.
- **BR-TOOLS-TABLE-VIEW-006** — la predeterminada se borra con las personales.

---

## Cascadas que afectan a este agregado

- ← **BR-IAM-ACCOUNT-023** (vive en `iam/business-rules/account.md`): `dAncestorTenants`, el snapshot de antecesores que lee BR-TOOLS-TABLE-VIEW-001, lo deriva y refresca iam.
- ← **BR-IAM-ACCOUNT-015** (vive en `iam/business-rules/account.md`): `AuthenticatedAccount.tenants` (los tenants directos) es lo que BR-TOOLS-TABLE-VIEW-001 y -002 leen como tenants directos.

---

## BR-TOOLS-TABLE-VIEW-006 — Hay una sola vista predeterminada personal por cuenta y tabla, y solo guarda el puntero a la vista activa

| Campo     | Valor                                                                     |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                  |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-12-02-add-table-views-manager/proposal.md` |

### Enunciado

La vista predeterminada de una cuenta para un `tableId` es una fila personal, sin tenant y con `isDefault = true`, que guarda solo el puntero a la vista activa (`activeViewId`), sin columnas, filtro ni ordenación. Su id se deriva de forma determinista de la cuenta y el `tableId`, así que dos escrituras concurrentes convergen en una sola fila; nunca se comparte y ninguna otra operación crea una predeterminada ni convierte una vista en predeterminada.

### Casos exhaustivos

| #  | Escenario                                                        | Resultado                                                                                  |
| -- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1  | Primera vez que la cuenta fija la vista activa de `iam.tag.list` | Una fila personal, sin tenant, `isDefault = true`, `state: {}`, con el puntero              |
| 2  | Segunda vez, misma cuenta y `tableId`                            | La misma fila (mismo id); solo cambian `activeViewId` y `updatedAt`                         |
| 3  | Dos escrituras concurrentes de la misma cuenta y `tableId`       | Exactamente una fila: el id determinista y `INSERT ... ON CONFLICT (id) DO UPDATE` convergen |
| 4  | Otra cuenta, u otro `tableId`                                    | Id distinto: una predeterminada por cuenta y tabla                                          |
| 5  | El propietario intenta compartir su vista predeterminada         | `400` (`toolsTableViewDefaultNotShareable`)                                                 |
| 6  | Crear o editar con `isDefault` en el payload                     | Ignorado: `create-own` escribe `isDefault: false` y `update-own` no lee el campo            |
| 7  | Una fila anterior que aún tiene `state.columns`                  | Se conserva tal cual; nada la lee                                                           |

### Implementa

- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.ts:38` — id determinista a partir de la cuenta y el `tableId`.
- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.ts:45-51` — fila personal, sin tenant, `isDefault: true`, `state: {}`, con el puntero.
- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.ts:57` — el conflicto solo actualiza `activeViewId` y `updatedAt`.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.ts:97` — la predeterminada no puede compartirse.
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.ts:58` — `isDefault: false` en toda creación normal.

### Tests

- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.spec.ts` — `'upserts the default view of the token account once, personal and untenanted, with the pointer'`, `'limits the conflict update to the pointer and the update stamp'`.
- `backend/src/@app/tools/table-view/application/update-own/tools-update-own-table-view.handler.spec.ts` — `'never turns the default view into a shared one'`, `'ignores a tableId, owner or default flag in the payload'`.
- `backend/src/@app/tools/table-view/application/create-own/tools-create-own-table-view.handler.spec.ts` — `'takes the owner from the token whatever the payload says and never writes isDefault'`.
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'two sequential sets leave one default row with the last pointer'`, `'two concurrent sets leave exactly one default row'`.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-004** — derogada por esta regla: la predeterminada ya no guarda columnas.
- **BR-TOOLS-TABLE-VIEW-007** — la única operación que escribe el puntero.
- **BR-TOOLS-TABLE-VIEW-002** — la predeterminada queda fuera de lo compartible.
- **BR-TOOLS-TABLE-VIEW-005** — al borrar la cuenta, su predeterminada se borra con sus vistas personales.

---

## BR-TOOLS-TABLE-VIEW-007 — La vista activa de una cuenta para un tableId se fija solo desde la cuenta del token, con el permiso de lectura de la lista, y nunca afecta a otra cuenta

| Campo     | Valor                                                                     |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                  |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-12-02-add-table-views-manager/proposal.md` |

### Enunciado

Fijar la vista activa de un `tableId` exige el permiso de lectura derivado del `tableId` (`iam.sudo` no exime) y escribe solo la vista predeterminada de la cuenta del token: del payload solo se leen `tableId` y `viewId`, nunca una cuenta ni otros campos. Un `viewId` nulo devuelve la cuenta a «Vista predeterminada» y conserva la fila.

### Casos exhaustivos

| #  | Escenario                                                     | Resultado                                                                 |
| -- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1  | Con el permiso de lectura, `viewId = X`                       | El puntero de la cuenta del token pasa a X                                |
| 2  | `viewId = null` sobre una fila que ya tiene puntero           | Puntero nulo; la fila se conserva                                         |
| 3  | Sin el permiso de lectura del `tableId`, con `iam.sudo` o sin él | `403`; no se escribe                                                   |
| 4  | `tableId` mal formado                                         | `400`; no se escribe                                                      |
| 5  | El payload nombra otra cuenta u otros campos                  | Ignorados: la fila se construye campo a campo desde el token              |
| 6  | Una cuenta fija su vista activa                               | La fila de otra cuenta no cambia: su id es distinto                       |

### Implementa

- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.ts:35` — permiso de lectura derivado del `tableId` y validación del `tableId`.
- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.ts:38-51` — el id y la fila salen de la cuenta del token; del payload solo `tableId` y `viewId`.

### Tests

- `backend/src/@app/tools/table-view/application/set-active/tools-set-active-table-view.handler.spec.ts` — `'refuses with a 403 without the read permission of the list, iam.sudo included, and writes nothing'`, `'rejects a malformed tableId with a 400 and writes nothing'`.
- `backend/test/acceptance/tools/table-view.e2e-spec.ts` — `'a null viewId clears the pointer and keeps the row'`, `'without the permission derived from the tableId set-active is a 403'`.

### Reglas relacionadas

- **BR-TOOLS-TABLE-VIEW-001** — el mismo permiso de lectura derivado del `tableId`.
- **BR-TOOLS-TABLE-VIEW-006** — la fila que escribe.
