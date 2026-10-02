---
bounded_contexts:
  - iam
  - o-auth
aggregates:
  - iam/account
  - iam/tenant
  - iam/tenant-account
  - o-auth/application
last_updated: 2026-10-02
keywords:
  - dTenants
  - hasAddChildTenants
  - alcance de tenants
  - tenant scope
  - subárbol
  - subtree
  - escalada de privilegios
  - privilege escalation
  - iamResolveAccountTenants
  - adopción de huérfanos
  - orphan adoption
  - re-parentar
  - re-parenting
  - refreshTenants
  - membresía directa
  - direct membership
  - dPermissions
  - permisos denormalizados
  - denormalized permissions
  - emisión de token
  - token issuance
  - recompute
  - recálculo de permisos
  - permission refresh
  - write-only-if-changed
  - fail-soft
  - snapshot
  - iamCreatePermissionsFromRoles
  - IAccountLoader
  - IamAccountLoaderAdapter
  - orphan key
  - clave huérfana
  - tipo de cuenta inmutable
  - immutable account type
  - USER vs SERVICE
  - cuenta de servicio
  - service account
  - fila de usuario huérfana
  - orphan user row
  - columnas derivadas
  - derived columns
  - solo lectura
  - readonly
  - dApplicationCodes
  - readonly-property-semantics
  - sanitizeRecord
  - contrato público de escritura
  - public write contract
  - managedBy
  - managed_by
  - registro gestionado
  - managed record
  - iamAssertManagedRecordWritable
  - iamForeignManagedWhere
  - iamCallerManagedBy
paths:
  - backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts
  - cliter/iam/account.aurora.yaml
  - backend/src/@app/iam/account/application/create/iam-create-account.handler.ts
  - backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
  - backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts
  - backend/src/@app/iam/account/domain/iam-account.field-schema.ts
  - frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
  - backend/src/@app/iam/shared/functions/iam-resolve-account-tenants.function.ts
  - backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts
  - backend/src/@app/iam/tenant/application/create/iam-create-tenants.handler.ts
  - backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts
  - backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.ts
  - backend/src/@app/iam/tenant-account/application/create/iam-create-tenant-account.handler.ts
  - backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts
  - backend/src/database/migrations/drizzle/20260915113209_add-iam-account-has-add-child-tenants/**
  - backend/src/@app/iam/shared/functions/iam-managed-by.function.ts
  - backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts
  - backend/src/@app/iam/account/application/delete/iam-delete-accounts.handler.ts
  - backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
---

# Reglas de IamAccount

> **Glosario**:
>
> - **dPermissions**: snapshot JSONB denormalizado del conjunto efectivo de permisos de una cuenta; tiene la forma `{ all: string[], [roleId]: string[] }`. Es la fuente de verdad en tiempo de request para `AuthorizationPermissionsGuard`.
> - **iamCreatePermissionsFromRoles**: función determinista (`backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts`) que, dada la lista de `IamRole` con sus `permissions` cargados, produce el objeto `dPermissions` completo.
> - **IAccountLoader**: puerto cross-BC (`@aurora/modules/authentication/domain/ports`) que desacopla a los grants de o-auth de los detalles de implementación de IAM.
> - **IamAccountLoaderAdapter**: adaptador en la slice bridge de IAM (`@bridges/iam/account/adapters/`) que implementa el puerto y es el único lugar donde reside el recompute.
> - **write-only-if-changed**: el recompute persiste el snapshot actualizado solo si difiere del almacenado; evita un `UPDATE` innecesario en cada login.
> - **fail-soft**: si el recompute falla por cualquier razón (lectura de roles con permisos, cómputo, persistencia), se registra el error y se devuelve la cuenta con el snapshot almacenado; la emisión de token nunca se bloquea por el recompute.
> - **clave huérfana**: entrada `[roleId]` en `dPermissions` cuyo rol ya no está asignado a la cuenta; solo detectable comparando el número de claves, no con `Obj.diff` en un sentido (que itera claves del recomputed, no del stored).

---

## BR-IAM-ACCOUNT-001 — `dPermissions` se recalcula en cada emisión de token

| Campo     | Valor                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| Estado    | `derogated`                                                                                                     |
| Severidad | `blocking`                                                                                                   |
| Origen    | openspec/changes/archive/2026-06-11-refresh-dpermissions-on-token-issuance/proposal.md                      |
| Trigger en | o-auth/application (los tres grant services)                                                                |
| Efecto en | iam/account — campo `dPermissions`                                                                           |

### Enunciado

En cada emisión exitosa de token — `password`, `authorization_code` y `refresh_token` — los tres grant services llaman al puerto `IAccountLoader.loadById` con el flag `{ refreshPermissions: true }`. El adaptador `IamAccountLoaderAdapter` intercepta ese flag para: (1) cargar los roles de la cuenta junto con sus permisos (`eager-load` profundo, solo en el camino de refresco), (2) recomputar el snapshot `dPermissions` vía `iamCreatePermissionsFromRoles`, (3) persistir el nuevo snapshot **solo si cambió** (detección simétrica: se compara el número de claves Y `Obj.diff`, para cubrir la revocación encogida y las claves huérfanas de roles desvinculados), y (4) devolver la cuenta con el snapshot fresco. Si algún paso falla, el adaptador registra el error y devuelve la cuenta con el snapshot almacenado — la emisión de token **nunca** se bloquea por un fallo del recompute. El camino por-request (cache-miss del guard JWT, sin flag) no realiza ningún recompute ni escritura.

### Diagrama de cascada

```
grant_type=password|authorization_code|refresh_token
  │
  ▼ accountLoader.loadById(accountId, { refreshPermissions: true })
  │
  ▼ IamAccountLoaderAdapter.loadById()
      │
      ├─ findAccount.main({ include: [roles+permissions, user, tenants] })
      │    → null → devuelve null (no refresh intentado)
      │
      ▼ account encontrado
      │
      ├─ [refreshPermissions=false o ausente]
      │     → devuelve snapshot almacenado sin write
      │
      └─ [refreshPermissions=true]
           │
           ▼ iamCreatePermissionsFromRoles(account.roles)
           │    → recomputed
           │
           ▼ hasChanges = (keys differ) || (Obj.diff(recomputed, stored) !== {})
           │
           ├─ sin cambios → devuelve snapshot almacenado sin write
           │
           ├─ con cambios → updateAccountById.main({ id, dPermissions: recomputed })
           │                → devuelve cuenta con snapshot fresco
           │
           └─ throw en cualquier paso → log error + devuelve snapshot almacenado (fail-soft)
```

### Casos exhaustivos

| # | Escenario                                                                   | `refreshPermissions` | Snapshot almacenado vs recomputed | `UPDATE` emitido | Snapshot devuelto    | Token emitido |
| - | --------------------------------------------------------------------------- | -------------------- | --------------------------------- | ---------------- | -------------------- | ------------- |
| 1 | Login/refresh normal; permisos no cambiaron desde última emisión            | `true`               | Igual                             | No               | Almacenado           | Sí            |
| 2 | Permiso añadido a un rol; snapshot stale                                    | `true`               | Diferente (snapshot crece)        | Sí (1 vez)       | Fresco (con nuevo permiso) | Sí       |
| 3 | Permiso quitado de un rol; snapshot más amplio que el real (revocación)     | `true`               | Diferente (snapshot encoge)       | Sí (1 vez)       | Fresco (sin permiso revocado) | Sí    |
| 4 | Rol quitado de la cuenta; `dPermissions` tiene clave huérfana `[roleId]`    | `true`               | Keys differ (stored tiene extra)  | Sí (1 vez)       | Fresco (sin clave huérfana) | Sí      |
| 5 | Recompute falla (error en roles load, compute o persist)                    | `true`               | N/A — throw capturado             | No               | Almacenado (fail-soft) | Sí          |
| 6 | Cuenta no encontrada                                                        | `true` o ausente     | N/A — account = null              | No               | `null`               | No (invalid_grant) |
| 7 | Request normal (cache-miss del guard JWT, no issuance)                      | ausente / `false`    | No se compara                     | No               | Almacenado           | N/A           |

### Implementa

- `backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts` — contrato del puerto `IAccountLoader.loadById(accountId, options?: IAccountLoaderOptions)`; la interfaz que desacopla los grants de IAM.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:21` — `async loadById(accountId, options?)`: punto de entrada del adaptador.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:22` — `const refreshPermissions = options?.refreshPermissions === true` — lectura del flag.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:27-29` — `rolesInclude` condicional: deepens a `{ association: 'roles', include: [{ association: 'permissions' }] }` solo en el camino de refresh (D-include).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:40-73` — bloque `if (refreshPermissions)`: recompute + detección simétrica de cambios + persist-if-changed + fail-soft catch.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:43` — `iamCreatePermissionsFromRoles(roles)` — función de cómputo de IAM, se ejecuta solo en IAM's slice.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:51-54` — detección simétrica: `Object.keys(recomputed).length !== Object.keys(stored).length || Object.keys(Obj.diff(recomputed, stored)).length > 0` — cubre claves huérfanas y revocación.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:56-63` — `updateAccountById.main({ id: accountId, dPermissions: recomputed }, ...)` + retorno del snapshot fresco.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:65-72` — catch fail-soft: log + fall-through a `mapToAuthenticatedAccount(account)` con snapshot almacenado.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts:59` — `accountLoader.loadById(verified.accountId, { refreshPermissions: true })` — password grant.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:105` — `accountLoader.loadById(authCode.accountId, { refreshPermissions: true })` — authorization_code grant.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:80` — `accountLoader.loadById(accountId, { refreshPermissions: true })` — refresh_token grant.

### Tests

- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — roles changed (stale snapshot) > recomputes via iamCreatePermissionsFromRoles and persists the new snapshot exactly once'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — snapshot already up-to-date (write-only-if-changed, D2) > does NOT call updateAccountById when the recomputed snapshot matches the stored one'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — fail-soft on persist error (D3) > returns the account with the STORED snapshot when updateAccountById throws, without rethrowing'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — fail-soft on persist error (D3) > confirms the test is non-tautological: without a catch, the error WOULD bubble'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions absent / false (today\'s baseline behavior) > calls findAccount.main without a nested permissions include when no options given'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > account not found > returns null when findAccount returns null, regardless of options'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — permission removed from live role (shrink / revocation) > persists and returns all=[p1] when stored had [p1,p2] but live role now only has [p1]'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'IamAccountLoaderAdapter > refreshPermissions: true — orphan role key in stored snapshot (key-only deletion) > fires a write and persists a snapshot without roleB key when roleB was removed from the account'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.spec.ts:'OAuthCreateTokenPasswordService > refreshPermissions flag > calls accountLoader.loadById with { refreshPermissions: true } at step 3'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'OAuthCreateTokenAuthorizationCodeService > refreshPermissions flag > calls accountLoader.loadById with { refreshPermissions: true } at step 7'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'OAuthCreateTokenRefreshService > refreshPermissions flag > calls accountLoader.loadById with { refreshPermissions: true } at step 5'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-001** — consumo atómico de código; esta regla añade el refresco de permisos después del canje, sin alterar el invariante de un solo uso.
- **BR-OAUTH-AUTHCODE-002** — expiración del código; el recompute ocurre después de todas las validaciones del código, nunca las altera.
- **BR-OAUTH-AUTHCODE-003** — binding de clientId y redirect_uri; el recompute es posterior y fail-soft, no puede afectarlo.
- **BR-OAUTH-AUTHCODE-004** — verificación PKCE S256; misma razón que BR-OAUTH-AUTHCODE-003.
- **BR-OAUTH-AUTHCODE-005** — validación en `/authorize`; el recompute vive en el canje (token endpoint), no en el authorize endpoint.
- **BR-HUB-APP-004** — los permisos que esta regla mantiene frescos incluyen `hub.launchpad.access`; los usuarios del launchpad siempre reciben el snapshot actualizado en su próximo login o renovación.

---

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-ACCOUNT-002 — El tipo de una cuenta no cambia después de crearla

| Campo     | Valor                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Estado    | `active`                                                                     |
| Severidad | `blocking`                                                                   |
| Origen    | retro-documentada (destapada por el bug T-18, 2026-09-09)                    |
| Trigger en | iam/account — actualización, tanto por id como masiva                       |
| Efecto en | iam/account — campo `type`; iam/user — la fila asociada a la cuenta          |

### Enunciado

El campo `type` de un `IamAccount` (`USER` | `SERVICE`) se elige **una sola vez, en la creación**, y
a partir de ahí es inmutable. Ninguna actualización puede cambiarlo: ni la mutación por id, ni la
mutación masiva, ni el formulario. **No existe camino de conversión, y no debe construirse.** Si una
cuenta se creó con el tipo equivocado, el remedio es borrarla y crear otra.

La razón es que el tipo no es una etiqueta, sino la naturaleza de la cuenta. Una cuenta `USER`
tiene una fila `iam_user` asociada con sus credenciales; una `SERVICE` no. Cambiar `type` **no crea
ni destruye esa fila**. Peor: el handler por id lee `existing.type` (el valor ANTIGUO) para decidir
si actualiza al usuario, así que en la misma petición todavía escribía en una fila que acababa de
quedar sin sentido. El resultado era una cuenta `SERVICE` arrastrando una fila de usuario viva: una
incoherencia de dominio silenciosa, sin error y sin rastro.

El bloqueo vive en el **backend**, no en la pantalla. Deshabilitar el selector es comodidad para el
usuario; la mutación GraphQL sigue siendo alcanzable por cualquier cliente. Los dos niveles existen,
pero solo el del handler es la regla.

### Casos exhaustivos

| #  | Escenario                                                    | Camino           | Comportamiento                                          | Resultado                                        |
| -- | ------------------------------------------------------------ | ---------------- | ------------------------------------------------------- | ------------------------------------------------ |
| 1  | Alta de cuenta; se elige `type`                              | create           | Sin restricción — es el único momento en que se decide  | Cuenta creada con su tipo definitivo             |
| 2  | Edición; el payload NO trae `type`                           | update-by-id     | La guarda no se activa (`payload.type === undefined`)   | Actualización normal                             |
| 3  | Edición; el payload trae el MISMO `type`                     | update-by-id     | La guarda compara y coinciden                           | Actualización normal — inmutable ≠ no enviable   |
| 4  | Edición; el payload trae un `type` DISTINTO                  | update-by-id     | `ConflictException` antes de cualquier escritura        | 409; nada persistido; fila `iam_user` intacta    |
| 5  | Pantalla de edición del formulario de cuenta                 | UI               | El selector Tipo se renderiza `disabled`                | El caso 4 no se puede provocar desde la pantalla |
| 6  | Actualización masiva; el payload NO trae `type`              | update-accounts  | La guarda no se activa                                  | Actualización normal                             |
| 7  | Masiva; `type` coincide en TODAS las filas del filtro        | update-accounts  | La guarda lee las filas y no halla discrepancia         | Actualización normal                             |
| 8  | Masiva; `type` difiere en ALGUNA fila del filtro             | update-accounts  | `ConflictException` antes de escribir                   | Lote entero abortado — no hay "todas menos esa"  |
| 9  | El usuario detecta que el tipo es erróneo                    | —                | No hay conversión ni la habrá                           | Borrar la cuenta y crear otra                    |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:69` — región `#region type immutability`: compara `payload.type` con `existing.type` y lanza `ConflictException` con `translation: 'iam.error.typeImmutable'`. Se coloca después del `NotFoundException` y ANTES de la validación de unicidad, de `Obj.diffAtomic` y de `updateByIdService.main`, de modo que un rechazo no deja escritura parcial.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts:70-100` — misma región en el camino masivo, partida en dos pasos porque hay DOS canales por los que el llamante puede inyectar paginación, no uno. DECIDE: `IamCountAccountService` (`$count`) sobre `{ where: <where del llamante AND type: { ne: payload.type } } }` — `$count` compila solo el `where`, así que no existe parámetro `limit`/`offset` que ningún canal pueda envenenar. Esto importa porque `constraint` no es puro alcance de servidor en este endpoint: el resolver/controller lo toma del llamante, y `mergeQueryConstraintStatement` lo fusiona SOBRE `queryStatement` (`merge({}, query, constraint)`, gana la última fuente) — así que `constraint: { offset: 999999 }`, o peor, `constraint: { limit: 0 }` (que pisa cualquier límite propio de la guarda), ciega igual de bien que paginar por `query`. DESCRIBE: solo si el conteo prueba que hay infractor, una segunda lectura acotada (`getService.main` con `limit: 1`) intenta nombrarlo para el mensaje — a esa lectura se le retira `limit`/`offset`/`order`/`aggregation` del `constraint` (nunca su `where`, que es alcance legítimo del llamante y la escritura lo respeta, así que la descripción también debe hacerlo). Si un `constraint` envenenado ciega igualmente esta segunda lectura, el mensaje omite el id en vez de inventarlo (clave `error.typeImmutableBulkUnidentified`, sin marcador) — el veredicto ya se decidió en el paso DECIDE y no depende de esta lectura.
- `backend/src/i18n/es/iam.json` y `backend/src/i18n/en/iam.json` — clave `error.typeImmutable`, con el marcador `{type}`.
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts:610` — `disabled(path.type, { when: () => this.mode() === 'edit' })`. GOTCHA registrado: aquí NO sirve `readonly()`. `hlm-select` es un control no nativo, y Signal Forms solo entrega una bandera si alguna directiva del anfitrión declara una entrada con ese nombre exacto; `HlmSelect` reenvía `disabled` desde `BrnSelect`, pero `readonly` no existe como entrada en ninguno de los dos, así que se descarta en silencio y el `<button>` queda habilitado.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects an update that changes the account type'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > allows an update that repeats the existing account type'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > rejects a bulk update that would change the type of a matched account'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > allows a bulk update that repeats the same type on every matched account'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'AccountFormComponent (Signal Forms) > Edit-mode type lock > disables the rendered type <button> in edit mode'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'AccountFormComponent (Signal Forms) > Edit-mode type lock > leaves the rendered type <button> enabled in new mode'`

Los seis se verificaron por mutación el 2026-09-09: al neutralizar cada guarda caen exactamente los
tests de rechazo y ninguno más. Los tests de "mismo tipo permitido" siguen verdes sin la guarda, que
es justo lo que deben hacer.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — recálculo de `dPermissions` en cada emisión de token. Independiente: opera
  sobre roles y permisos, nunca sobre `type`. Ambas comparten agregado y ninguna condiciona a la otra.

---

## BR-IAM-ACCOUNT-003 — Las columnas derivadas de cuenta son de solo lectura para el cliente

| Campo      | Valor                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                            |
| Severidad  | `blocking`                                                                                          |
| Origen     | openspec/changes/archive/2026-09-12-reject-client-supplied-derived-account-columns/proposal.md     |
| Trigger en | iam/account — cualquier escritura (create, update-by-id, update masivo) que incluya una de las tres columnas derivadas |
| Efecto en  | iam/account — contrato público de escritura (DTO REST y GraphQL input); ninguna, sobre la columna de persistencia |

### Enunciado

Las tres columnas derivadas de `IamAccount` — `dApplicationCodes`, `dPermissions` y `dTenants` — son
de solo lectura para cualquier cliente: están ausentes del contrato público de escritura en los tres
transportes y en las tres operaciones (create, update-by-id, update masivo), y un valor suministrado
por el cliente se rechaza siempre con `400`, nunca se descarta en silencio ni se persiste. El cómputo
server-side de las tres columnas sigue escribiéndolas en la misma operación, porque ese cómputo pasa
por un service sin el decorador de saneamiento, nunca por el contrato público.

### Casos exhaustivos

| #  | Operación                          | Origen del valor                              | Transporte | Resultado                                                                   |
| -- | ----------------------------------- | ---------------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| 1  | Create                              | Cliente suministra `dApplicationCodes`         | REST       | `400` nombrando el campo; no se crea la cuenta                              |
| 2  | Create                              | Cliente suministra `dPermissions`              | REST       | `400` nombrando el campo; no se crea la cuenta                              |
| 3  | Create                              | Cliente suministra `dTenants`                  | REST       | `400` nombrando el campo; no se crea la cuenta                              |
| 4  | Update-by-id                        | Cliente suministra `dApplicationCodes`         | REST       | `400` nombrando el campo; no se invoca al service de actualización         |
| 5  | Update-by-id                        | Cliente suministra `dPermissions`              | REST       | `400` nombrando el campo; no se invoca al service de actualización         |
| 6  | Update-by-id                        | Cliente suministra `dTenants` con un elemento `null` (incidente en producción) | REST | `400` nombrando `dTenants`; no se persiste nada |
| 7  | Update masivo                       | Cliente suministra `dApplicationCodes`, `dPermissions` o `dTenants` | REST | `400` nombrando el campo; no se invoca al service de actualización masiva |
| 8  | Update masivo                       | Cliente suministra `dTenants` con un elemento `null` | REST | `400` nombrando `dTenants`; no se persiste nada                            |
| 9  | Create, update-by-id o update masivo | Cliente incluye la columna en el input          | GraphQL    | Error de validación de documento (campo desconocido); la operación no se ejecuta |
| 10 | Recompute server-side (cambio de `clientId`/`roleIds`/`tenantIds`, o refresco de `dPermissions` en emisión de token) | Handler o service, nunca el cliente | interno (sin transporte) | Se persiste en la misma escritura, sin error de campo de solo lectura |
| 11 | Lectura por detalle, listado o valor de retorno de una escritura | —                          | REST/GraphQL | Las tres columnas se devuelven con su valor persistido, sin cambio          |

### Implementa

- `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:86-87` — si `field.readonly === true`, empuja `buildReadonlyFieldRejectedMessage(fieldPath)` al `errorSink` ANTES de mirar el type handler del campo; `:135` lanza `BadRequestException(errorSink)` con todos los rechazos acumulados. Mecanismo genérico de `readonly-property-semantics`, reutilizado aquí sin cambios.
- `backend/src/@app/iam/account/domain/iam-account.field-schema.ts:75-90` — las entradas `dApplicationCodes`, `dPermissions` y `dTenants` declaran `readonly: true`, generado desde `cliter/iam/account.aurora.yaml` por `packages/cli/src/generator/domain/property-mappers.ts:700`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:155-164` — construye `enrichedPayload: IamCreateAccountPayload` (tipo interno, no el input público) con `dApplicationCodes`, `dPermissions` y `dTenants` calculados server-side; el input público `IamCreateAccountInput` ya no declara las tres propiedades, así que un valor entrante nunca llega al cuerpo del handler.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:188-198` — construye `enrichedPayload: IamUpdateAccountByIdPayload` y solo escribe cada columna derivada si detecta el cambio correspondiente (`clientId`, `roleIds` o `tenantIds`); si nada cambia, las tres quedan ausentes del payload que llega al service.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts` — no computa ni escribe ninguna de las tres columnas; el rechazo de un valor entrante ocurre igualmente en el saneamiento del payload, antes de que el handler la vea.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts` — el recompute de `dPermissions` en cada emisión de token (BR-IAM-ACCOUNT-001) invoca al service de update-by-id directamente, sin pasar por `@ApplySchema`/saneamiento, por lo que esta regla no lo alcanza.

### Tests

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dApplicationCodes on create'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dPermissions on create'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dTenants on create'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dApplicationCodes when clientId does not change'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dPermissions when roleIds is not provided'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dTenants when tenantIds is not provided'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > rejects a client-supplied dApplicationCodes'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > rejects a client-supplied dPermissions'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > rejects a client-supplied dTenants'`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts:'IamUpdateAccountsHandler > rejects a client-supplied dTenants containing a null entry (production incident)'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — el recompute de `dPermissions` en cada emisión de token escribe la columna a través de un service sin saneamiento; esta regla es la razón por la que ningún service de escritura de `IamAccount` puede decorarse con `@ApplySchema`/`@Sanitize`.
- **BR-IAM-ACCOUNT-002** — inmutabilidad del tipo de cuenta; ambas reglas viven en los mismos handlers de update pero gobiernan campos distintos y no se condicionan entre sí.
- **BR-BPP-003** — el ciclo contacto→cuenta de BPP deja de enviar los tres placeholders (`dApplicationCodes: []`, `dPermissions: {}`, `dTenants: []`) que existían solo para satisfacer el input público; con las columnas fuera del input, sobraban.

---

## BR-IAM-ACCOUNT-004 — `dTenants` se recalcula desde la membresía directa y la jerarquía viva, y su ampliación está acotada al alcance EXPANDIDO del llamante

| Campo      | Valor                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                               |
| Severidad  | `blocking`                                                                             |
| Origen     | `openspec/changes/archive/2026-09-16-refresh-dtenants-on-token-issuance/proposal.md`   |
| Trigger en | iam/account (create, update, emisión de token); iam/tenant (create, update, membresía) |
| Efecto en  | iam/account — campo `dTenants` (y el flag persistido `hasAddChildTenants`)             |

### Enunciado

`dTenants` es el snapshot denormalizado de tenants de una cuenta: se deriva de su membresía
DIRECTA (`iam_tenant_account`, que ya NO congela descendientes) más, si el flag persistido
`hasAddChildTenants` está activo, los descendientes ACTUALES de cada tenant directo en la
jerarquía viva. Una única función compartida (`iamResolveAccountTenants`) hace esa derivación en
los tres puntos que la producen — create de cuenta, update de cuenta y el refresco en emisión de
token — así que los tres calculan siempre el mismo valor para el mismo estado de cuenta. El
refresco de emisión de token persiste solo si el valor cambió (comparando los dos conjuntos
ordenados, para no disparar un `UPDATE` por un mero reordenamiento) y es fail-soft por defecto: un
fallo se registra y se devuelve el snapshot almacenado sin bloquear la emisión del token; con
`'strict'` el fallo se relanza en vez de servir un alcance potencialmente obsoleto.

Como `hasAddChildTenants` permite que una cuenta reciba tenants que nunca se le asignaron
explícitamente, todo punto de escritura que pueda ampliar el alcance efectivo de una cuenta —
asignar tenants o activar el flag desde el lado de la cuenta, asignar cuentas o re-parentar un
tenant desde el lado del tenant, o crear una fila de membresía directamente — exige que el
llamante ya posea, en su PROPIO `dTenants` EXPANDIDO, todo lo que va a conceder. Poseer un tenant
no basta si el llamante no posee también su subárbol completo: la próxima emisión de token
expandiría igualmente hacia esos descendientes. `SUDO` está exento de todos estos chequeos. Los
caminos bulk no pueden verificar esto fila a fila, así que rechazan de plano el campo que no
pueden comprobar en vez de aplicarlo sin control.

### Casos exhaustivos

**Derivación y refresco de `dTenants`**

| # | Escenario                                                                          | Resultado                                                              |
| - | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| 1 | `hasAddChildTenants=false`, tenants directos `{T1,T2}`                               | `dTenants = {T1,T2}` exacto, sin descendientes                              |
| 2 | `hasAddChildTenants=true`, directo `{T1}`, `T1` tiene descendientes `{T1a,T1b}`      | `dTenants = {T1,T1a,T1b}`                                                    |
| 3 | Recompute en emisión de token; resultado ordenado igual al almacenado (ordenado)     | No se emite `UPDATE`; se devuelve el snapshot almacenado                    |
| 4 | Recompute en emisión de token; resultado distinto del almacenado                     | Se persiste una sola vez; se devuelve el valor recalculado                  |
| 5 | Recompute falla (lectura de tenants o persistencia lanzan), sin `'strict'`            | Error registrado, NO se relanza; se devuelve el snapshot almacenado (fail-soft) |
| 6 | Recompute falla con `refreshTenants: 'strict'`                                       | El error se relanza; NO se sirve un alcance potencialmente obsoleto         |
| 7 | Falla el refresco de `dPermissions` mientras el de `dTenants` tiene éxito (o viceversa) | Cada refresco resuelve de forma independiente; uno no suprime al otro     |
| 8 | Cuenta sin tenants directos                                                          | `dTenants` derivado es el conjunto vacío; deniega todo acceso tenant-scoped (no lo trata como "sin restricción") |

**Concesión de alcance desde el lado de la cuenta** (`iam-create-account.handler.ts`,
`iam-update-account-by-id.handler.ts`)

| #  | Escenario                                                                              | Resultado                                              |
| -- | ------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 9  | Llamante no-SUDO asigna un tenant fuera de su propio `dTenants` (expandido)            | `ConflictException 401 insufficientTenantScope`; nada persistido |
| 10 | Llamante no-SUDO asigna tenants íntegramente dentro de su propio `dTenants`            | Permitido                                                |
| 11 | Llamante no-SUDO activa `hasAddChildTenants=true` en la cuenta destino sin tener él mismo el flag activo | `ConflictException 401 insufficientHasAddChildTenantsScope`; nada persistido |
| 12 | Llamante SUDO activa `hasAddChildTenants=true` sin tenerlo él mismo                    | Permitido                                                |
| 13 | Update que vacía `tenantIds: []`                                                       | El chequeo también cubre la membresía directa ACTUAL que quedaría eliminada — un `Arr.contained([], callerTenants)` vacuamente cierto no basta para aprobarlo |

**Concesión de alcance desde el lado del tenant** (`iam-create-tenant(s).handler.ts`,
`iam-update-tenant(s)-by-id.handler.ts`, `iam-create-tenant-account.handler.ts`)

| #  | Escenario                                                                              | Resultado                                              |
| -- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 14 | Crear un tenant raíz (sin `parentId`) con `accountIds`, llamante no-SUDO                | Rechazado (un tenant raíz solo lo puebla SUDO)          |
| 15 | Crear un tenant con `accountIds` bajo un `parentId` que el llamante posee               | Permitido                                                |
| 16 | Crear un tenant cuyo `id` ya es el `parentId` de tenants existentes ("adopción de huérfanos"), llamante no posee el subárbol completo | Rechazado (`tenantIdReusedAsParent`); evita que un tenant recreado adopte silenciosamente hijos huérfanos que el llamante no controla |
| 17 | Mismo caso 16, llamante SUDO o llamante que posee el subárbol completo                  | Permitido                                                |
| 18 | Update de tenant que asigna `accountIds` (incluida una lista vacía, que borra membresías) sin poseer el subárbol COMPLETO del tenant | Rechazado — poseer solo el tenant no basta si no posee también sus descendientes |
| 19 | Update que re-parenta un tenant: llamante posee el tenant + su subárbol pero NO el nuevo `parentId`                | Rechazado                                                |
| 20 | Update que re-parenta un tenant: llamante posee el subárbol y el nuevo padre             | Permitido                                                |
| 21 | Crear una fila de membresía (`iam-create-tenant-account`) para un tenant fuera del `dTenants` expandido del llamante | Rechazado                                                |
| 22 | Crear una fila de membresía cuando el llamante posee el tenant Y todo su subárbol       | Permitido                                                |

**Caminos bulk — rechazan el campo que no pueden verificar fila a fila**

| #  | Escenario                                                                              | Resultado                                              |
| -- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 23 | Update masivo de cuentas (`iam-update-accounts.handler.ts`) que incluye `hasAddChildTenants` | Rechazado (`hasAddChildTenantsBulkNotAllowed`) — actualiza la cuenta individualmente |
| 24 | Update masivo de tenants (`iam-update-tenants.handler.ts`) que incluye `parentId`, llamante no-SUDO | Rechazado — un SUDO sí puede re-parentar en bloque       |
| 25 | Create masivo de tenants (`iam-create-tenants.handler.ts`) cuyo lote adopta huérfanos que el llamante no posee | Rechazado el lote entero — sin "todos menos ese"          |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-resolve-account-tenants.function.ts` — `iamResolveAccountTenants(tenantIds, tenants, hasAddChildTenants)`: derivación única compartida; BFS con set de visitados sobre `parentId` (protegido contra ciclos/auto-parentesco).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:114-171` — bloque `if (refreshTenants)`: lee la membresía directa (`account.tenants`), consulta la tabla de tenants solo si hace falta expandir, invoca la derivación compartida, compara conjuntos ORDENADOS (`Obj.diff` sobre copias `.sort()`), persiste solo si cambió, y captura el fallo con log + fallback (o rethrow en `'strict'`).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:122-186` — región `#region expand child tenants` (deriva `resolvedTenantIds`) y `#region escalation checks` (compara contra el `dTenants` EXPANDIDO del llamante; guarda de `hasAddChildTenants`).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:153-258` — mismas dos regiones en el camino de update; línea 226-241 cubre el caso 13 (`tenantIds: []` incluye la membresía directa actual en `requiredScope`).
- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts` — región `orphan-adoption integrity guard` (caso 16/17) y región `tenant-scope escalation guard` (caso 14/15).
- `backend/src/@app/iam/tenant/application/create/iam-create-tenants.handler.ts:29-66` — misma guarda de adopción de huérfanos en el camino bulk (caso 25).
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts` — región `tenant-scope escalation guard`: `resolveTenantSubtree()` memoizado, Regla 1 (asignar `accountIds`, caso 18) y Regla 2 (re-parentar, casos 19/20).
- `backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.ts:31-48` — rechazo de `parentId` en bulk para no-SUDO (caso 24).
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts:48-62` — rechazo de `hasAddChildTenants` en bulk (caso 23).
- `backend/src/@app/iam/tenant-account/application/create/iam-create-tenant-account.handler.ts` — región `tenant-scope escalation guard` (casos 21/22).
- `cliter/iam/account.aurora.yaml` — `hasAddChildTenants` (persistido, `defaultValue: false`) y `dTenants` (descripción alineada con esta regla).
- `backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts:33` — columna `has_add_child_tenants boolean not null default false`.
- `backend/src/database/migrations/drizzle/20260915113209_add-iam-account-has-add-child-tenants/migration.sql` — migración de la columna.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts:61-64`, `o-auth-create-token-authorization-code.service.ts:108-111`, `o-auth-create-token-refresh.service.ts:90-93` — los tres grants invocan `accountLoader.loadById(id, { refreshPermissions: true, refreshTenants: true })`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:58-61` — la impersonación pasa por la MISMA puerta con `refreshTenants: true`.

### Tests

- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts` — `'returns dTenants containing the newly discovered descendant'`, `'does not include the descendant when hasAddChildTenants is false'`, `'does not call IamGetTenantsService and returns the stored snapshot'` (write-only-if-changed), `'returns the stored snapshot without rethrowing when IamGetTenantsService throws'` (fail-soft), `'a failing tenant refresh does not suppress a successful permission refresh'` / `'a failing permission refresh does not suppress a successful tenant refresh'` (independencia).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'rejects when caller without SUDO assigns a tenant outside their dTenants'`, `'rejects when caller without SUDO widens hasAddChildTenants beyond their own dTenants'`, `'allows a SUDO caller to widen hasAddChildTenants beyond their own dTenants'`, `'persists only the direct tenantIds and expands descendants into dTenants when hasAddChildTenants is true'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'contracts dTenants back to the direct id when hasAddChildTenants turns false'`, `'persists the hasAddChildTenants flag itself, not only the tenant ids it derived'`, `'rejects when caller without SUDO assigns a tenant outside their dTenants'`.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts` — `'rejects a bulk update that carries hasAddChildTenants'` (caso 23).
- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.spec.ts` — `'rejects a caller without SUDO creating a root tenant (no parent) with accountIds'`, `'rejects a tenant id already referenced as the parentId of an existing tenant'`, `'allows a non-SUDO caller who holds the whole orphaned subtree to recreate the parent'`.
- `backend/src/@app/iam/tenant/application/create/iam-create-tenants.handler.spec.ts` — `'rejects the whole batch when one id is already referenced as the parentId of an existing tenant'` (caso 25).
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.spec.ts` — `'rejects adding an account to a tenant whose subtree the caller does not fully hold (exploit: T held, child F not)'`, `'rejects a caller without SUDO re-parenting a tenant they hold under a parent they do not hold'`.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.spec.ts` — `'rejects a bulk update carrying parentId from a caller without SUDO'` (caso 24).
- `backend/src/@app/iam/tenant-account/application/create/iam-create-tenant-account.handler.spec.ts` — `'rejects a caller without SUDO creating a membership for a tenant outside their dTenants'`, `'allows creating the membership when the caller holds T AND its entire subtree'`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.spec.ts:'calls accountLoader.loadById with refreshTenants: true at step 3'` (y equivalentes en `-authorization-code.service.spec.ts` step 7, `-refresh.service.spec.ts` step 5).
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'loads the target with refreshTenants: true, same door as the three grants'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — el mismo puerto `IAccountLoader.loadById` y el mismo adaptador refrescan `dPermissions`; ambos refrescos son independientes en fallo (caso 7).
- **BR-IAM-ACCOUNT-003** — `dTenants` y `hasAddChildTenants` no son parte del contrato público de escritura del cliente; esta regla gobierna cómo se computan y quién puede ampliarlos, no si el cliente puede enviarlos crudos (eso ya lo cubre BR-IAM-ACCOUNT-003).
- **BR-BPP-005** — el mismo principio de contención de alcance ("el llamante no puede conceder lo que no posee") se aplica, del lado de business-partner-portal, a la provisión de `partner-contact` contra el tenant autoritativo del business-partner destino.

---

## BR-IAM-ACCOUNT-005 — Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-27-add-iam-managed-by/proposal.md`   |

### Enunciado

`managedBy` identifica el módulo que gestiona la cuenta; `null` significa que la gestiona IAM. Si
tiene valor, solo un llamante que declare esa misma identidad en `HandlerMeta.meta.managedBy` puede
actualizarla o borrarla, por id o en masa; cualquier otro recibe 409
(`iam.error.managedRecordLocked` / `iam.error.managedRecordLockedBulk`). El valor solo se escribe al
crear, desde `meta`; el cliente nunca lo envía (400). Los transportes REST y GraphQL nunca escriben
`meta.managedBy`; solo lo hacen los adaptadores de `@bridges/iam` del módulo dueño.

### Casos exhaustivos

| # | `managedBy` del registro | `meta.managedBy` del llamante | Operación | Resultado |
| - | ------------------------- | ------------------------------ | --------- | --------- |
| 1 | `null`                     | cualquiera o ninguno            | actualizar o borrar | Se permite |
| 2 | `X`                        | ninguno (API de IAM)            | actualizar o borrar por id | 409 |
| 3 | `X`                        | `Y` distinto de `X`             | actualizar o borrar por id | 409 |
| 4 | `X`                        | `X`                              | actualizar o borrar por id | Se permite |
| 5 | el filtro incluye al menos un registro con `X` | distinto de `X` | actualizar o borrar en masa | 409, sin escribir nada |
| 6 | —                          | el cliente envía `managedBy`    | crear o actualizar | 400 |
| 7 | —                          | declara `X`                     | crear | Se guarda `managedBy = X` |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:22` — `iamCallerManagedBy`: extrae `handlerMeta.meta.managedBy` sin confiar en un valor no-string.
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:33` — `iamAssertManagedRecordWritable`: lanza 409 si el registro pertenece a un módulo distinto del llamante (casos 2, 3, 4).
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:54` — `iamForeignManagedWhere`: construye el WHERE que detecta registros ajenos dentro de un filtro masivo (caso 5).
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:71` — `iamStripWindowingKeys`: despoja `limit/offset/order/aggregation` de la lectura de guarda para que la paginación del llamante no oculte un infractor.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:204` — escribe `managedBy` desde `meta.managedBy` (o `null`) al crear (caso 7).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:81` — invoca la guarda antes de cualquier otro chequeo al actualizar por id.
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts:45` — invoca la guarda antes de borrar por id.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts:41` — compone el WHERE de detección de infractores en la actualización masiva.
- `backend/src/@app/iam/account/application/delete/iam-delete-accounts.handler.ts:37` — compone el WHERE de detección de infractores en el borrado masivo.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:158` — declara `business-partner-portal` como identidad que el portal pasa en cada escritura contra IAM.

### Tests

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.spec.ts` — `'throws a 409 ConflictException (iam.error.managedRecordLocked) when the caller declares a DIFFERENT identity'`, `'throws when the record is managed and the caller declares NO identity at all'`, `'matches managed records NOT owned by the caller when the caller declares an identity'`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'persists managedBy from handlerMeta.meta.managedBy when the caller declares one'`, `'persists managedBy = null when no caller identity is declared'`, `'rejects a client-supplied managedBy on create'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'rejects an update on a managed record when the caller declares a DIFFERENT identity'`, `'proceeds when the caller declares the SAME identity as the managed record'`, `'rejects a client-supplied managedBy on update'`.
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts` — `'rejects a delete on a managed record when the caller declares NO identity'`, `'proceeds when the record has managedBy = null, regardless of caller identity'`.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts` — `'rejects a bulk update whose filter matches a foreign-managed account'`, `'still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record'`, `'rejects a client-supplied managedBy on bulk update'`.
- `backend/src/@app/iam/account/application/delete/iam-delete-accounts.handler.spec.ts` — `'rejects a bulk delete whose filter matches a foreign-managed account'`, `'proceeds when the caller declares the SAME identity as every matched managed row'`.
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 9: `'the provisioned tenant is persisted with managedBy = business-partner-portal'`, `'the provisioned account is persisted with managedBy = business-partner-portal'`.

### Reglas relacionadas

- **BR-IAM-TENANT-001** — la misma regla aplicada a `iam/tenant`; vive en [`tenant.md`](./tenant.md).
- **BR-IAM-ACCOUNT-003** — mismo patrón de columna no escribible por el cliente (readonly en el field schema, asignada server-side en el payload interno); `managedBy` es una columna más que sigue ese contrato.

---

## BR-IAM-ACCOUNT-006 — Desactivar una cuenta o cambiar su contraseña revoca todos sus tokens y sesiones

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Dos escrituras terminan todas las sesiones de una cuenta: pasar `isActive` de `true` a `false`, y fijar una contraseña nueva (por la cuenta o por su usuario). Tras la escritura, en la misma petición, el handler de IAM llama al puerto `IAM_ACCOUNT_SESSION_REVOKER`; su adaptador de o-auth marca como revocados, en una sola transacción, los access tokens, los refresh tokens y las sesiones del hub de esas cuentas. La revocación va después de la escritura y no por evento: si falla, la petición falla y se ve; no queda silenciosa. No es transaccional con la escritura de IAM: si la revocación lanza, el cambio ya está aplicado y el cliente reintenta.

### Casos exhaustivos

| # | Escritura | Resultado |
| - | --- | --- |
| 1 | `updateAccountById` con `isActive: true → false` | Se revocan todos los tokens y sesiones de esa cuenta |
| 2 | `updateAccountById` con `isActive` ya `false` o sin cambio de `isActive` | No se revoca por esta causa |
| 3 | `updateAccountById` con `user.password` no vacío | Se revocan todos los tokens y sesiones de esa cuenta |
| 4 | `updateAccountById` con `user.password` vacío, nulo o ausente | La contraseña no se toca (se descarta del payload) y no se revoca por esta causa |
| 5 | `updateAccounts` (masivo) con `isActive: false` | Se revocan las cuentas que coincidían con el filtro, resuelto antes de escribir |
| 6 | `updateUserById` con `password` no vacío | Se revocan los tokens y sesiones de la cuenta del usuario |
| 7 | `updateUsers` (masivo) con `password` no vacío | Se revocan los de las cuentas de los usuarios coincidentes |
| 8 | El revocador lanza | La petición falla; la escritura de IAM ya está aplicada |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts`:307-331 — `isActive` y contraseña.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.ts`:160-179 — desactivación masiva.
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts`:55-59 — cambio de contraseña.
- `backend/src/@app/iam/user/application/update/iam-update-users.handler.ts`:36-53 — cambio de contraseña masivo.
- `backend/src/@bridges/providers/iam-account-session-revoker.bridge.ts` — enlace del puerto con el adaptador de o-auth.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-account-sessions.service.ts`:19-45 — transacción de revocación.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts`
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts`
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.spec.ts`
- `backend/src/@app/iam/user/application/update/iam-update-users.handler.spec.ts`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-account-sessions.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'deactivating an account kills its access token, refresh token and hub session'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'changing a password kills the tokens and the hub session; the new password logs in'

### Reglas relacionadas

- **BR-IAM-ACCOUNT-005** — una cuenta gestionada se desactiva a través de su dueño; la revocación sigue a esa escritura.
- **BR-OAUTH-ACCESSTOKEN-003** — las filas revocadas hacen que el token falle en la petición siguiente.
- **BR-OAUTH-ACCESSTOKEN-005** — ningún grant emite tokens para una cuenta inactiva.

---

## BR-IAM-ACCOUNT-007 — `dPermissions` se recalcula en cada emisión de token (authorization_code, refresh_token) (sucesora de BR-IAM-ACCOUNT-001)

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |
| Trigger en | o-auth/access-token (los grants `authorization_code` y `refresh_token`)                        |
| Efecto en  | iam/account — campo `dPermissions`                                                             |

### Enunciado

En cada emisión de token por los dos grants que quedan, `authorization_code` y `refresh_token`, el servicio llama al puerto `IAccountLoader.loadById` con `refreshPermissions: true`. El adaptador `IamAccountLoaderAdapter` carga los roles de la cuenta con sus permisos, recomputa el snapshot `dPermissions` con `iamCreatePermissionsFromRoles`, lo persiste **solo si cambió** (comparación simétrica: número de claves y `Obj.diff`, para cubrir la revocación y las claves huérfanas) y devuelve la cuenta con el snapshot fresco. Si algún paso falla, registra el error y devuelve el snapshot almacenado: la emisión nunca se bloquea por el recálculo. El camino por petición (sin el flag) no recalcula ni escribe.

### Diagrama de cascada

```
grant authorization_code | refresh_token
  │
  ▼ accountLoader.loadById(accountId, { refreshPermissions: true, refreshTenants: true })
  │
  ▼ IamAccountLoaderAdapter.loadById()
      │
      ├─ cuenta no encontrada → null → el grant responde invalid_grant
      │
      ├─ sin el flag → snapshot almacenado, sin escritura
      │
      └─ refreshPermissions
           │
           ▼ getRoles({ id in roleIds }, relations: permissions)   (solo si hay roles)
           ▼ iamCreatePermissionsFromRoles(roles) → recomputed
           ▼ hasChanges = nº de claves distinto || Obj.diff(recomputed, stored) no vacío
           │
           ├─ sin cambios → snapshot almacenado, sin escritura
           ├─ con cambios → updateAccountById({ id, dPermissions }) + evicción de la caché de autenticación
           │                → cuenta con snapshot fresco
           └─ error en cualquier paso → log + snapshot almacenado (fail-soft)
  │
  ▼ el grant comprueba account.isActive (BR-OAUTH-ACCESSTOKEN-006) y emite el token
```

### Casos exhaustivos

| #  | Escenario | `refreshPermissions` | Snapshot almacenado frente al recomputado | `UPDATE` | Snapshot devuelto | Token |
| -- | --------- | -------------------- | ----------------------------------------- | -------- | ----------------- | ----- |
| 1  | Canje o refresh normal; permisos sin cambios | `true` | Igual | No | Almacenado | Sí |
| 2  | Permiso añadido a un rol; snapshot obsoleto | `true` | Distinto (crece) | Sí, una vez | Fresco | Sí |
| 3  | Permiso quitado de un rol (revocación) | `true` | Distinto (encoge) | Sí, una vez | Fresco, sin el permiso | Sí |
| 4  | Rol quitado de la cuenta; clave huérfana `[roleId]` | `true` | Número de claves distinto | Sí, una vez | Fresco, sin la clave huérfana | Sí |
| 5  | Cuenta sin roles | `true` | Recomputado vacío | Solo si el almacenado no lo era | Fresco | Sí; no se consulta `IamGetRolesService` (evita `WHERE id IN ()`) |
| 6  | Falla la carga de roles, el cómputo o la escritura | `true` | No aplica | No | Almacenado (fail-soft) | Sí |
| 7  | Escritura correcta pero falla la evicción de caché | `true` | Distinto | Sí | Fresco | Sí; no se relanza el error |
| 8  | Cuenta no encontrada | `true` | No aplica | No | `null` | No (`invalid_grant`) |
| 9  | Petición normal (fallo de caché del guard JWT, sin emisión) | ausente o `false` | No se compara | No | Almacenado | No aplica |
| 10 | Impersonación (`impersonate-token`, fuera del título de la regla) | `'strict'` | Igual que arriba | Igual que arriba | Fresco | Un fallo del recálculo se relanza (fail-closed) y no se emite token |

### Implementa

- `backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts:74` — `refreshPermissions?: boolean | 'strict'` en `IAccountLoaderOptions`: contrato del puerto que desacopla los grants de IAM.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:36` — `loadById(accountId, options?)`; lectura de flags en `:40-42`.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:51` — consulta principal con roles sin permisos anidados (el producto cartesiano roles x tenants se evita cargando permisos aparte).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:67-86` — bloque de refresco: carga de roles con permisos solo si hay roles y `iamCreatePermissionsFromRoles`.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:97-101` — detección simétrica de cambios.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:103-115` — `updateAccountById` + evicción de la caché de autenticación (esta escritura no emite `iam.account.updated`).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:116-130` — catch: fail-soft por defecto; con `'strict'` relanza.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:110` — grant `authorization_code`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:100` — grant `refresh_token`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:59` y `.../impersonate-token/o-auth-create-impersonate-token.handler.ts:95` — tercer camino (caso 10).

### Tests

- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'recomputes via iamCreatePermissionsFromRoles and persists the new snapshot exactly once'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'does NOT call updateAccountById when the recomputed snapshot matches the stored one'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'persists and returns all=[p1] when stored had [p1,p2] but live role now only has [p1]'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'fires a write and persists a snapshot without roleB key when roleB was removed from the account'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'does NOT call IamGetRolesService when account has no roles (avoids WHERE id IN ())'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'returns the account with the STORED snapshot when IamGetRolesService throws, without rethrowing'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'returns the STORED snapshot without rethrowing when updateAccountById throws after a diff is detected'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'returns the freshened account without rethrowing when accountCacheInvalidator.invalidate rejects'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'returns null when findAccount returns null, regardless of options'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'does not call IamGetRolesService or updateAccountById when refreshPermissions is false'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'rejects with the original error and does NOT return the stale snapshot'` — modo `'strict'`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'calls accountLoader.loadById with { refreshPermissions: true } at step 7'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'calls accountLoader.loadById with { refreshPermissions: true } at step 5'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'loads the target with { refreshPermissions: true }'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:"loads the target WITH refreshPermissions: 'strict' — V1 reads the FRESH snapshot and the refresh is not allowed to fail silently"`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — derogada. Conserva el mecanismo íntegro (puerto, adaptador, escritura solo si cambia, comparación simétrica, fail-soft); pierde el grant `password` y gana la evicción de caché y la carga de permisos en una consulta aparte.
- **BR-IAM-ACCOUNT-004** — el mismo adaptador recalcula `dTenants`.
- **BR-IAM-ACCOUNT-006** — desactivar o cambiar la contraseña revoca los tokens; esta regla mantiene frescos los permisos de los que se emitan después.
- **BR-OAUTH-ACCESSTOKEN-006** — tras el recálculo el grant comprueba que la cuenta esté activa.
- **BR-OAUTH-AUTHCODE-001** a **BR-OAUTH-AUTHCODE-004** — el recálculo ocurre tras superar todas las validaciones del código y no las altera.
- **BR-HUB-APP-004** — los permisos que se mantienen frescos incluyen `hub.launchpad.access`.
