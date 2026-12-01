---
bounded_contexts:
  - iam
  - o-auth
aggregates:
  - iam/account
  - iam/tenant
  - iam/tenant-account
  - o-auth/application
last_updated: 2026-12-01
keywords:
  - segundo factor
  - two-factor
  - 2FA
  - restablecimiento de 2FA
  - reset two-factor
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
  - dAncestorTenants
  - antecesores de tenant
  - ancestor tenants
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
  - autoservicio
  - self-service profile
  - avatar
  - data URI
  - iamUpdateMeAccount
  - iamChangePasswordMeAccount
  - iamMeAvatarAccount
  - wrongCurrentPassword
paths:
  - backend/src/@app/iam/account/application/*two-factor*/**
  - backend/src/@api/iam/account/controllers/*two-factor*.ts
  - backend/src/@api/iam/account/resolvers/*two-factor*.ts
  - backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts
  - blueprint/iam/account.module.yaml
  - backend/src/@app/iam/account/application/create/iam-create-account.handler.ts
  - backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
  - backend/src/@app/iam/account/domain/iam-account.field-schema.ts
  - frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts
  - backend/src/@app/iam/shared/functions/iam-resolve-account-tenants.function.ts
  - backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts
  - backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts
  - backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts
  - backend/src/database/migrations/drizzle/20260915113209_add-iam-account-has-add-child-tenants/**
  - backend/src/@app/iam/shared/functions/iam-managed-by.function.ts
  - backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts
  - backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
  - backend/src/@app/iam/account/application/update-me/**
  - backend/src/@app/iam/account/application/change-password-me/**
  - backend/src/@app/iam/account/application/me-avatar/**
  - backend/src/@api/iam/account/resolvers/iam-update-me-account.resolver.ts
  - backend/src/@api/iam/account/resolvers/iam-change-password-me-account.resolver.ts
  - backend/src/@api/iam/account/resolvers/iam-me-avatar-account.resolver.ts
  - backend/src/@api/iam/account/controllers/iam-update-me-account.controller.ts
  - backend/src/@api/iam/account/controllers/iam-change-password-me-account.controller.ts
  - backend/src/@api/iam/account/controllers/iam-me-avatar-account.controller.ts
  - backend/src/@api/iam/account/dto/iam-update-me-account.dto.ts
  - backend/src/@api/iam/account/dto/iam-change-password-me-account.dto.ts
  - backend/src/@api/iam/account/graphql/iam-account.graphql
  - backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts
  - backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.ts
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
- `o-auth-create-token-password.service.ts:59` (eliminado por `2026-10-02-spa-public-client-pkce-login`) — `accountLoader.loadById(verified.accountId, { refreshPermissions: true })` — password grant.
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
| Estado    | `derogated`                                                                     |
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
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — misma región en el camino masivo, partida en dos pasos porque hay DOS canales por los que el llamante puede inyectar paginación, no uno. DECIDE: `IamCountAccountService` (`$count`) sobre `{ where: <where del llamante AND type: { ne: payload.type } } }` — `$count` compila solo el `where`, así que no existe parámetro `limit`/`offset` que ningún canal pueda envenenar. Esto importa porque `constraint` no es puro alcance de servidor en este endpoint: el resolver/controller lo toma del llamante, y `mergeQueryConstraintStatement` lo fusiona SOBRE `queryStatement` (`merge({}, query, constraint)`, gana la última fuente) — así que `constraint: { offset: 999999 }`, o peor, `constraint: { limit: 0 }` (que pisa cualquier límite propio de la guarda), ciega igual de bien que paginar por `query`. DESCRIBE: solo si el conteo prueba que hay infractor, una segunda lectura acotada (`getService.main` con `limit: 1`) intenta nombrarlo para el mensaje — a esa lectura se le retira `limit`/`offset`/`order`/`aggregation` del `constraint` (nunca su `where`, que es alcance legítimo del llamante y la escritura lo respeta, así que la descripción también debe hacerlo). Si un `constraint` envenenado ciega igualmente esta segunda lectura, el mensaje omite el id en vez de inventarlo (clave `error.typeImmutableBulkUnidentified`, sin marcador) — el veredicto ya se decidió en el paso DECIDE y no depende de esta lectura.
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

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-ACCOUNT-003 — Las columnas derivadas de cuenta son de solo lectura para el cliente

| Campo      | Valor                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                            |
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
- `backend/src/@app/iam/account/domain/iam-account.field-schema.ts:75-90` — las entradas `dApplicationCodes`, `dPermissions` y `dTenants` declaran `readonly: true`, generado desde `blueprint/iam/account.module.yaml` por `packages/cli/src/generator/domain/property-mappers.ts:700`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:155-164` — construye `enrichedPayload: IamCreateAccountPayload` (tipo interno, no el input público) con `dApplicationCodes`, `dPermissions` y `dTenants` calculados server-side; el input público `IamCreateAccountInput` ya no declara las tres propiedades, así que un valor entrante nunca llega al cuerpo del handler.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:188-198` — construye `enrichedPayload: IamUpdateAccountByIdPayload` y solo escribe cada columna derivada si detecta el cambio correspondiente (`clientId`, `roleIds` o `tenantIds`); si nada cambia, las tres quedan ausentes del payload que llega al service.
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — no computa ni escribe ninguna de las tres columnas; el rechazo de un valor entrante ocurre igualmente en el saneamiento del payload, antes de que el handler la vea.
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

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-ACCOUNT-004 — `dTenants` se recalcula desde la membresía directa y la jerarquía viva, y su ampliación está acotada al alcance EXPANDIDO del llamante

| Campo      | Valor                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                               |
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
- `iam-create-tenants.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — misma guarda de adopción de huérfanos en el camino bulk (caso 25).
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts` — región `tenant-scope escalation guard`: `resolveTenantSubtree()` memoizado, Regla 1 (asignar `accountIds`, caso 18) y Regla 2 (re-parentar, casos 19/20).
- `iam-update-tenants.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — rechazo de `parentId` en bulk para no-SUDO (caso 24).
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — rechazo de `hasAddChildTenants` en bulk (caso 23).
- `iam-create-tenant-account.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — región `tenant-scope escalation guard` (casos 21/22).
- `blueprint/iam/account.module.yaml` — `hasAddChildTenants` (persistido, `defaultValue: false`) y `dTenants` (descripción alineada con esta regla).
- `backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts:33` — columna `has_add_child_tenants boolean not null default false`.
- `backend/src/database/migrations/drizzle/20260915113209_add-iam-account-has-add-child-tenants/migration.sql` — migración de la columna.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:112`, `o-auth-create-token-refresh.service.ts:102` — los dos grants invocan `accountLoader.loadById(id, { refreshPermissions: true, refreshTenants: true })`.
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
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'calls accountLoader.loadById with refreshTenants: true at step 7'` y `o-auth-create-token-refresh.service.spec.ts:'calls accountLoader.loadById with refreshTenants: true at step 5'`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'loads the target with refreshTenants: true, same door as the three grants'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — el mismo puerto `IAccountLoader.loadById` y el mismo adaptador refrescan `dPermissions`; ambos refrescos son independientes en fallo (caso 7).
- **BR-IAM-ACCOUNT-003** — `dTenants` y `hasAddChildTenants` no son parte del contrato público de escritura del cliente; esta regla gobierna cómo se computan y quién puede ampliarlos, no si el cliente puede enviarlos crudos (eso ya lo cubre BR-IAM-ACCOUNT-003).
- **BR-BPP-005** — el mismo principio de contención de alcance ("el llamante no puede conceder lo que no posee") se aplica, del lado de business-partner-portal, a la provisión de `partner-contact` contra el tenant autoritativo del business-partner destino.

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. Reemplazada por **BR-IAM-ACCOUNT-015**. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-IAM-ACCOUNT-005 — Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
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
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — compone el WHERE de detección de infractores en la actualización masiva.
- `iam-delete-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — compone el WHERE de detección de infractores en el borrado masivo.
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

### Derogación

Derogada el 2026-10-03 a partir del cambio archivado `openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-ACCOUNT-006 — Desactivar una cuenta o cambiar su contraseña revoca todos sus tokens y sesiones

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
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
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — desactivación masiva.
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts`:55-59 — cambio de contraseña.
- `iam-update-users.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — cambio de contraseña masivo.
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

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. Reemplazada por **BR-IAM-ACCOUNT-016**. La regla se conserva como entrada histórica; su identificador no se reutiliza.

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
| 11 | `client_credentials` (fuera del título de la regla): `loadServiceAccountByClientId` delega la única cuenta `SERVICE` activa en `loadById` | `true` | Igual que arriba | Igual que arriba | Fresco | Sí; un fallo del recálculo no bloquea la emisión (fail-soft, como en el caso 6) |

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
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:222` — `loadServiceAccountByClientId` delega la cuenta única en `loadById` con las mismas opciones (caso 11).
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.ts:82` — grant `client_credentials`, con `refreshPermissions: true` (caso 11).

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
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'delegates the single match to loadById with the same options'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'looks the account up through the loader with the issuance refresh options, by the CC client id'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — derogada. Conserva el mecanismo íntegro (puerto, adaptador, escritura solo si cambia, comparación simétrica, fail-soft); pierde el grant `password` y gana la evicción de caché y la carga de permisos en una consulta aparte.
- **BR-IAM-ACCOUNT-004** — el mismo adaptador recalcula `dTenants`.
- **BR-IAM-ACCOUNT-006** — desactivar o cambiar la contraseña revoca los tokens; esta regla mantiene frescos los permisos de los que se emitan después.
- **BR-OAUTH-ACCESSTOKEN-006** — tras el recálculo el grant comprueba que la cuenta esté activa.
- **BR-OAUTH-AUTHCODE-001** a **BR-OAUTH-AUTHCODE-004** — el recálculo ocurre tras superar todas las validaciones del código y no las altera.
- **BR-HUB-APP-004** — los permisos que se mantienen frescos incluyen `hub.launchpad.access`.
- **BR-OAUTH-ACCESSTOKEN-007** — el grant `client_credentials` recalcula `dPermissions` de la cuenta `SERVICE` por el mismo camino (caso 11).

---

## BR-IAM-ACCOUNT-008 — Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona, salvo el titular desde su propio perfil (sucesora de BR-IAM-ACCOUNT-005)

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/proposal.md`                  |
| Trigger en | iam/account — actualizar o borrar (por id o en masa) y operaciones de autoservicio del perfil           |
| Efecto en  | iam/account — acceso de escritura a registros con `managedBy`                                           |

### Enunciado

`managedBy` identifica el módulo que gestiona la cuenta; `null` significa que la gestiona IAM. Si tiene
valor, solo un llamante que declare esa misma identidad en `HandlerMeta.meta.managedBy` puede actualizarla
o borrarla, por id o en masa; cualquier otro recibe 409 (`iam.error.managedRecordLocked` /
`iam.error.managedRecordLockedBulk`). El valor solo se escribe al crear, desde `meta`; el cliente nunca lo
envía (400). Los transportes REST y GraphQL nunca escriben `meta.managedBy`; solo lo hacen los adaptadores
de `@bridges/iam` del módulo dueño.

**Excepción — el titular desde su propio perfil.** Las operaciones de autoservicio (`iamUpdateMeAccount`,
`iamChangePasswordMeAccount`) NO aplican la reserva: el titular de una cuenta gestionada puede editar sus
datos personales y cambiar su contraseña aunque `managedBy` tenga valor. La excepción no abre la API de
administración: `iamUpdateAccountById` sobre la propia cuenta del titular sigue dando 409. La excepción es
posible porque esas operaciones solo actúan sobre la cuenta del token (BR-IAM-ACCOUNT-009).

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
| 8 | `X`                        | ninguno; el llamante es el titular de la cuenta (token propio) | `iamUpdateMeAccount` o `iamChangePasswordMeAccount` | Se permite; `managedBy` no se toca |
| 9 | `X`                        | ninguno; el llamante es el titular de la cuenta (token propio) | `iamUpdateAccountById` sobre su propia cuenta | 409 (`iam.error.managedRecordLocked`); no se escribe nada |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:22` — `iamCallerManagedBy`: extrae `handlerMeta.meta.managedBy` sin confiar en un valor no-string.
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:33` — `iamAssertManagedRecordWritable`: lanza 409 si el registro pertenece a un módulo distinto del llamante (casos 2, 3, 4, 9).
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:54` — `iamForeignManagedWhere`: construye el WHERE que detecta registros ajenos dentro de un filtro masivo (caso 5).
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:71` — `iamStripWindowingKeys`: despoja `limit/offset/order/aggregation` de la lectura de guarda para que la paginación del llamante no oculte un infractor.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:204` — escribe `managedBy` desde `meta.managedBy` (o `null`) al crear (caso 7).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:88` — invoca la guarda antes de cualquier otro chequeo al actualizar por id (casos 2, 3, 4, 9).
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts:48` — invoca la guarda antes de borrar por id.
- `iam-update-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — compone el WHERE de detección de infractores en la actualización masiva (caso 5).
- `iam-delete-accounts.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — compone el WHERE de detección de infractores en el borrado masivo (caso 5).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:50-56` — el handler de autoservicio NO invoca la guarda, a propósito: la cuenta destino es la del token (caso 8).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:52-56` — tampoco aplica la guarda; lee la cuenta del token y delega la escritura en `IamUpdateUserByIdHandler`, que no conoce `managedBy` (caso 8).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:158` — declara `business-partner-portal` como identidad que el portal pasa en cada escritura contra IAM.

### Tests

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.spec.ts` — `'throws a 409 ConflictException (iam.error.managedRecordLocked) when the caller declares a DIFFERENT identity'`, `'throws when the record is managed and the caller declares NO identity at all'`, `'matches managed records NOT owned by the caller when the caller declares an identity'`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'persists managedBy from handlerMeta.meta.managedBy when the caller declares one'`, `'persists managedBy = null when no caller identity is declared'`, `'rejects a client-supplied managedBy on create'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'rejects an update on a managed record when the caller declares a DIFFERENT identity'`, `'proceeds when the caller declares the SAME identity as the managed record'`, `'rejects a client-supplied managedBy on update'`.
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts` — `'rejects a delete on a managed record when the caller declares NO identity'`, `'proceeds when the record has managedBy = null, regardless of caller identity'`.
- `backend/src/@app/iam/account/application/update/iam-update-accounts.handler.spec.ts` — `'rejects a bulk update whose filter matches a foreign-managed account'`, `'still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record'`, `'rejects a client-supplied managedBy on bulk update'`.
- `backend/src/@app/iam/account/application/delete/iam-delete-accounts.handler.spec.ts` — `'rejects a bulk delete whose filter matches a foreign-managed account'`, `'proceeds when the caller declares the SAME identity as every matched managed row'`.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > managed accounts, result and event > succeeds for an account managed by another module (the owner is not blocked)'` (caso 8)
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > writing the new password > succeeds for an account managed by another module (the owner is not blocked)'` (caso 8)
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > managed accounts > lets a managed account edit its own profile while iamUpdateAccountById on itself stays 409'` (casos 8 y 9)
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 9: `'the provisioned tenant is persisted with managedBy = business-partner-portal'`, `'the provisioned account is persisted with managedBy = business-partner-portal'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-005** — derogada; esta regla conserva sus siete casos tal cual y añade los casos 8 y 9.
- **BR-IAM-ACCOUNT-009** — el alcance acotado a la cuenta del token es lo que permite la excepción del titular sin abrir la administración.
- **BR-IAM-TENANT-001** — la misma reserva aplicada a `iam/tenant`; vive en [`tenant.md`](./tenant.md). No tiene excepción de autoservicio: un tenant no tiene "titular" que se edite a sí mismo.
- **BR-IAM-ACCOUNT-003** — mismo patrón de columna no escribible por el cliente; `managedBy` es una columna más que sigue ese contrato.
- **BR-IAM-ACCOUNT-006** — una cuenta gestionada se desactiva a través de su dueño; la revocación sigue a esa escritura.
- **BR-BPP-003** — el contacto del portal puede editar sus propios datos desde el perfil; mantener sincronizado el contacto queda fuera del alcance (T-238).

---

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-ACCOUNT-009 — Las operaciones de autoservicio del perfil actúan solo sobre la cuenta del token; cualquier id del payload se ignora y no admiten roles, tenants, scopes, estado ni contraseña

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/proposal.md`                  |
| Trigger en | iam/account — `iamUpdateMeAccount`, `iamChangePasswordMeAccount`, `iamMeAvatarAccount` (GraphQL y REST) |
| Efecto en  | iam/account y iam/user — solo la cuenta del token y su usuario                                          |

### Enunciado

`iamUpdateMeAccount`, `iamChangePasswordMeAccount` e `iamMeAvatarAccount` exigen autenticación pero ningún
permiso (`@Auth()` sin argumento) y actúan siempre sobre la cuenta del token (`@CurrentAccount()`): un `id`
en el payload se ignora, nunca selecciona el destino. Lo que el titular puede escribir es una lista cerrada:
`email`, `username` y, en `user`, `name`, `surname`, `mobile`, `langId` y `avatar`. Roles, tenants, scopes,
`isActive`, `managedBy`, las columnas derivadas y `user.password` no pueden llegar a la escritura: el input
GraphQL no los declara (validación de documento) y el handler copia solo las claves de la lista, de modo que
una clave de más en un cuerpo REST se descarta sin error. La contraseña solo se cambia por
`iamChangePasswordMeAccount` (BR-IAM-ACCOUNT-010).

### Casos exhaustivos

| # | Operación | Entrada | Resultado |
| - | --------- | ------- | --------- |
| 1 | `iamUpdateMeAccount` (REST) | cuerpo con `id` de otra cuenta | Cambia la cuenta del token; la otra cuenta no se toca |
| 2 | `iamUpdateMeAccount` (REST) | cuerpo con `isActive`, `scopes` o `user.password` | Esas claves se descartan; la cuenta sigue activa, sin scopes y el hash no cambia; no se revoca ninguna sesión |
| 3 | `iamUpdateMeAccount` (GraphQL) | input con `id`, `roleIds`, `tenantIds`, `scopes`, `isActive` o `user.password` | Error de validación de documento (campo desconocido); la operación no se ejecuta |
| 4 | `iamUpdateMeAccount` | `email` o `username` ya usado por otra cuenta | 409 (`iam.error.uniqueEmail` / `iam.error.uniqueUsername`); no se escribe nada |
| 5 | `iamUpdateMeAccount` | conserva su propio `email` y `username` | No se trata como colisión |
| 6 | `iamUpdateMeAccount` | `username` más largo que el máximo del esquema | Rechazado por el field schema; no se escribe nada |
| 7 | `iamChangePasswordMeAccount` (REST) | cuerpo con `id` de otra cuenta | El `id` se descarta; el `username` se lee de la cuenta del token, nunca de la petición |
| 8 | `iamMeAvatarAccount` | cualquier petición autenticada | Devuelve la foto del usuario de la cuenta del token, o `null` si no la tiene; nada de la petición puede nombrar otra fila |
| 9 | Cualquiera de las tres | cuenta autenticada sin ningún permiso `iam.account.*` | Se permite |
| 10 | Cualquiera de las tres | sin token | 401; no se escribe nada |
| 11 | `iamUpdateMeAccount` | la escritura se completa | Se emite `iam.account.updated` con el id de la cuenta, que expulsa el principal cacheado |

### Implementa

- `backend/src/@api/iam/account/resolvers/iam-update-me-account.resolver.ts:12` — `@Auth()` sin permiso; `:19` — la cuenta destino sale de `@CurrentAccount()`.
- `backend/src/@api/iam/account/resolvers/iam-change-password-me-account.resolver.ts:12` — `@Auth()` sin permiso; `:20` — `@CurrentAccount()`.
- `backend/src/@api/iam/account/resolvers/iam-me-avatar-account.resolver.ts:12` — `@Auth()` sin permiso; `:17` — `@CurrentAccount()`.
- `backend/src/@api/iam/account/controllers/iam-update-me-account.controller.ts:15` — `@Auth()` sin permiso; `:26` — el cuerpo se tipa con el DTO estrecho.
- `backend/src/@api/iam/account/controllers/iam-change-password-me-account.controller.ts:35-39` — solo se reenvían `currentPassword` y `newPassword`; cualquier otra clave del cuerpo se descarta.
- `backend/src/@api/iam/account/controllers/iam-me-avatar-account.controller.ts:14` — `@Auth()` sin permiso.
- `backend/src/@api/iam/account/dto/iam-update-me-account.dto.ts:8-42` — DTO REST estrecho: sin id, contraseña, roles, tenants, scopes ni estado.
- `backend/src/@api/iam/account/graphql/iam-account.graphql:136-148` — `IamUpdateMeUserInput` e `IamUpdateMeAccountInput`, escritos a mano; `:210-212` — firmas de `iamUpdateMeAccount` e `iamChangePasswordMeAccount`; `:179` — `iamMeAvatarAccount`.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:25-26` — listas cerradas de claves escribibles; `:28-38` — `pick`.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:64-69` — se copian solo las claves de la lista (lo que mantiene fuera las claves extra de un cuerpo REST).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:76-84` — la cuenta destino se lee por `currentAccount.id`.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:86-118` — unicidad de `email` y `username` excluyendo la propia cuenta.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:120-135` — delta con `Obj.diffAtomic`; el usuario se escribe por `IamUpdateUserByIdHandler` sin contraseña, así que no se revoca nada.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:57-58` — `@EmitEvent('iam.account.updated')` y `@ApplySchema` (field schema de la cuenta).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:51-56` — el `username` se toma de la cuenta almacenada del token.
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.ts:18-25` — la fila de usuario se selecciona solo por el `user.id` del principal.
- `blueprint/iam/account.module.yaml:276-282` — `additionalApis` `update-me`, `change-password-me` y `me-avatar`.

### Tests

- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > target and accepted data > targets the JWT account and its own user, never an id from the payload'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > target and accepted data > persists email, username and the user personal data together'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > target and accepted data > ignores id, roleIds, tenantIds, scopes, isActive and user.password: they reach no service and revoke nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > target and accepted data > rejects an over-length username through the field schema, writing nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > refuses a taken email with the 409 body (statusCode, translation, params) and writes nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > refuses a taken username with the 409 body and writes nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > does not treat keeping its own email and username as a collision'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > managed accounts, result and event > returns the re-read account with its user, and emits iam.account.updated carrying its id'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > verification of the current password > hands the login verifier the STORED username of the JWT account and the current password'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > reads the user by the principal\'s user id and returns its avatar'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > returns null without reading anything when the account has no user'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > the token account is the only target > ignores a REST body id and privileged keys: only the token account changes, and only its personal data'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > the token account is the only target > needs no iam.account.* permission'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > the token account is the only target > rejects an unauthenticated call with 401 and writes nothing'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-008** — la excepción del titular a la reserva de `managedBy` descansa en que estas operaciones solo tocan la cuenta del token.
- **BR-IAM-ACCOUNT-003** — el input estrecho tampoco lleva ninguna columna derivada (`dApplicationCodes`, `dPermissions`, `dTenants`).
- **BR-IAM-ACCOUNT-010** — la contraseña solo se cambia por `iamChangePasswordMeAccount`, con la actual verificada.
- **BR-IAM-USER-005** — la foto que `iamUpdateMeAccount` acepta se valida con las reglas de esa regla.
- **BR-IAM-USER-013** — extiende la lista de operaciones de autoservicio: `iamMeTwoFactorAccount`, `iamEnrollTwoFactorMeAccount`, `iamActivateTwoFactorMeAccount`, `iamDisableTwoFactorMeAccount` e `iamRegenerateTwoFactorRecoveryCodesMeAccount` usan `@Auth()` sin permiso y toman el destino de `@CurrentAccount()`; su payload no lleva `id`. Los casos de esta tabla no cambian.
- **BR-IAM-ACCOUNT-011** — contrapartida con permiso propio: el administrador restablece el 2FA de otra cuenta, que el titular no puede escribir.
- **BR-IAM-ACCOUNT-019** — extiende la lista de operaciones de autoservicio: `iamAddMeMetaItems` e `iamRemoveMeMetaItems` usan `@Auth()` sin permiso, toman el destino de `@CurrentAccount()` y solo escriben las listas del catálogo de `meta`. Los casos de esta tabla no cambian.

---

## BR-IAM-ACCOUNT-010 — Cambiar la propia contraseña exige la contraseña actual verificada en servidor; un fallo cuenta como intento de login y responde igual que una cuenta bloqueada

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/proposal.md`                  |
| Trigger en | iam/account — `iamChangePasswordMeAccount` (GraphQL) y `POST iam/account/change-password-me` (REST)     |
| Efecto en  | iam/user — contraseña y contador de intentos; o-auth — tokens y sesiones de la cuenta                   |

### Enunciado

`iamChangePasswordMeAccount` no escribe la contraseña nueva sin antes comprobar la actual en servidor,
con el mismo verificador del login (`IamFindUserByUsernamePasswordService`), usando el `username` de la
cuenta almacenada del token. Esa comprobación es un intento de login: un fallo cuenta para el bloqueo
temporal (BR-IAM-USER-003) y una cuenta bloqueada se rechaza ahí también. El verificador reduce a `null`
tanto la contraseña errónea como la cuenta bloqueada o inactiva, así que ambas responden igual, un 400 con
`iam.error.wrongCurrentPassword`, sin pista de la causa. Si la comprobación pasa, el hash de la contraseña
nueva lo escribe `IamUpdateUserByIdHandler` (el único camino que aplica el hash), y en la misma petición se
revocan todos los tokens y sesiones de la cuenta, **incluida la del llamante**: tras el cambio hay que volver
a iniciar sesión (BR-IAM-ACCOUNT-006). Una contraseña actual o nueva vacía se rechaza con 400 antes de
llamar al verificador, para no gastar un intento ni devolver `true` sin haber escrito ni revocado.

### Diagrama de cascada

```
iamChangePasswordMeAccount(currentPassword, newPassword)
  │
  ▼ ¿currentPassword o newPassword vacíos?
  │     sí → 400 (sin traducción); no se gasta intento
  ▼ no
  ▼ IamFindUserByUsernamePasswordService.main(username de la cuenta del token, currentPassword)
  │     ├─ contraseña errónea → intento reservado (BR-IAM-USER-003) → null
  │     ├─ cuenta bloqueada o inactiva → null; contador intacto
  │     └─ contraseña correcta → usuario; contador a 0
  ▼ ¿null?
  │     sí → 400 iam.error.wrongCurrentPassword; nada escrito ni revocado
  ▼ no
  ▼ IamUpdateUserByIdHandler.main({ id, password: newPassword })   (aplica el hash)
  │
  ▼ payload.password presente
  ▼ IAM_ACCOUNT_SESSION_REVOKER.revokeAllForAccounts([accountId])    (BR-IAM-ACCOUNT-006)
  │
  ▼ o-auth: access tokens, refresh tokens y sesiones del hub revocados, el token del llamante incluido
  ▼ el access token usado en esta petición falla con 401 en la siguiente
```

### Casos exhaustivos

| # | Escenario | Verificador | Resultado |
| - | --------- | ----------- | --------- |
| 1 | Contraseña actual correcta, nueva no vacía | Devuelve el usuario; contador a 0 | Se escribe el hash nuevo; `true`; se revocan todos los tokens y sesiones, el del llamante incluido |
| 2 | Contraseña actual errónea | Reserva un intento; `null` | 400 `iam.error.wrongCurrentPassword` sin `placeholders`; no se escribe ni revoca nada; `failedLoginAttempts` sube en 1 |
| 3 | El intento fallido es el N-ésimo | Contador a 0 y `lockedUntil` fijado; `null` | Igual que el caso 2; las comprobaciones siguientes devuelven `null` aunque la contraseña sea la correcta |
| 4 | Cuenta bloqueada, contraseña actual correcta | `null`; contador intacto | 400 `iam.error.wrongCurrentPassword`, idéntico al caso 2 |
| 5 | Contraseña nueva vacía o ausente | No se llama | 400 antes de verificar; no se gasta intento; nada escrito |
| 6 | Contraseña actual vacía o ausente | No se llama | 400 antes de verificar; no se gasta intento; nada escrito |
| 7 | La cuenta del token ya no existe | No se llama | 404; no se verifica nada |
| 8 | El revocador lanza tras la escritura | — | La petición falla; el hash nuevo ya está guardado y el cliente reintenta |
| 9 | Cuenta con `managedBy` informado | Igual que el caso 1 | Se permite (BR-IAM-ACCOUNT-008) |
| 10 | Tras el caso 1, el cliente reutiliza el access token, el refresh token o la cookie de sesión del hub | — | 401 `invalid_token`, `invalid_grant` y sesión sin código de autorización; solo entra con la contraseña nueva |

### Asunciones a verificar

- **[ASUNCIÓN]**: el caso 4 (cuenta bloqueada) no tiene test propio en el flujo de cambio de contraseña. Se deriva del verificador, que reduce a `null` el bloqueo (BR-IAM-USER-003, caso 2) y cuyo test lo cubre; el handler solo ve `null`. Si se quiere un test directo, es una tarea aparte (YAGNI hasta que haya incidente).

### Implementa

- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:44-49` — rechazo de contraseñas vacías antes del verificador (casos 5 y 6).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:52-60` — lee la cuenta del token y lanza `NotFoundException` si no existe (caso 7).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:63-74` — verificación con el verificador del login y 400 `iam.error.wrongCurrentPassword` cuando devuelve `null` (casos 2, 3, 4).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:77-83` — escribe el hash por `IamUpdateUserByIdHandler`; devuelve `true`. Sin `@ApplySchema` en este handler a propósito, para que el hash se aplique una sola vez.
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:62-75` — el verificador: reserva el intento (`:66`), una sola comparación bcrypt (`:70`) y `null` en todo fallo (`:75`).
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts:28` — `@ApplySchema` del usuario: aquí se aplica el hash; `:58-59` — `revokeAllForAccounts([user.accountId])` tras la escritura, síncrono, sin pasar por evento.
- `backend/src/@api/iam/account/resolvers/iam-change-password-me-account.resolver.ts:16-28` — mutación GraphQL; `backend/src/@api/iam/account/controllers/iam-change-password-me-account.controller.ts:14-40` — `POST iam/account/change-password-me`.
- `backend/src/@api/iam/account/graphql/iam-account.graphql:212` — firma `iamChangePasswordMeAccount(currentPassword: String!, newPassword: String!): Boolean!`.
- `backend/src/i18n/es/iam.json:28` y `backend/src/i18n/en/iam.json:28` — clave `wrongCurrentPassword`.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-account-sessions.service.ts:19-45` — transacción de revocación al otro lado del puerto (ver BR-IAM-ACCOUNT-006).

### Tests

- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > verification of the current password > hands the login verifier the STORED username of the JWT account and the current password'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > verification of the current password > refuses with the translated 400 when the verifier answers null, and writes and revokes nothing'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > verification of the current password > throws NotFound and never verifies when the token account no longer exists'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > verification of the current password > refuses %s with a 400 before spending a login attempt'` (`it.each`: nueva vacía, nueva ausente, actual ausente)
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > writing the new password > stores a bcrypt hash of the new password, never the plain text'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > writing the new password > revokes every session of the JWT account, after the write'`
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > writing the new password > fails the request when the revocation fails (the new password is already stored)'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > change password > refuses a wrong current password with the translated 400 and counts a failed login attempt'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > change password > stores the new hash and ends the access token, the refresh token and the hub session'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-006** — fijar una contraseña nueva revoca todos los tokens y sesiones; este camino es una escritura más de las que esa regla cubre, y revoca también la sesión del llamante.
- **BR-IAM-USER-003** — el verificador y su contador de intentos se reutilizan sin cambios; el contador ahora también ve la comprobación del autoservicio.
- **BR-IAM-USER-004** — una única comparación bcrypt asíncrona en todos los caminos, también aquí.
- **BR-IAM-USER-001** — la contraseña sigue enmascarada en toda lectura; el hash nuevo nunca se devuelve.
- **BR-IAM-ACCOUNT-008** — una cuenta gestionada puede cambiar su propia contraseña.
- **BR-IAM-ACCOUNT-009** — el cambio actúa solo sobre la cuenta del token.
- **BR-OAUTH-ACCESSTOKEN-003** — las filas revocadas hacen que el token falle en la petición siguiente.

---

---

## BR-IAM-ACCOUNT-011 — El restablecimiento del 2FA por un administrador exige su propio permiso, borra secreto, códigos y contadores, y no revoca sesiones

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                               |
| Trigger en | iam/account — `iamResetTwoFactorAccount` (GraphQL) y `POST iam/account/reset-two-factor` (REST)         |
| Efecto en  | iam/user — flag, secreto, último paso, contadores, códigos de recuperación y reto                       |

Severidad `blocking`: es la vía de recuperación de un usuario bloqueado fuera y, a la vez, una operación que quita una defensa a una cuenta ajena; ambos fallos son de dominio.

### Enunciado

`iamResetTwoFactorAccount` (`@Auth('iam.account.resetTwoFactor')`) deja el 2FA del usuario de una cuenta como
si nunca se hubiera configurado: flag a `false` y a vacío el secreto, el último paso aceptado, el
contador y el bloqueo, los códigos de recuperación y el reto de inicio de sesión. El permiso es propio y no
lo concede `iam.account.update`; se siembra sin roles. No es una actualización de cuenta, así que no pasa
por la reserva de `managedBy` (BR-IAM-ACCOUNT-008) y funciona también con la capacidad apagada, y no revoca
ningún token ni sesión (BR-IAM-ACCOUNT-006 no se amplía). Una cuenta SERVICE no tiene usuario y se rechaza.

### Diagrama de cascada

```
iamResetTwoFactorAccount(id)         [@Auth('iam.account.resetTwoFactor')]
  │
  ▼ id no vacío → cuenta existe (404) → no SERVICE (400) → tiene usuario (400)
  │
  ▼ IamDrizzleUserRepository.resetTwoFactor(userId)   (un UPDATE incondicional)
  │   flag=false, secreto=NULL, paso=NULL, intentos=0, bloqueo=NULL,
  │   códigos=NULL, digest del reto=NULL, caducidad del reto=NULL
  ▼
  iam/user queda sin 2FA; sesiones y tokens vivos NO se tocan
  un reto pendiente del usuario deja de ser válido (invalid_challenge)
```

### Casos exhaustivos

| # | Escenario | Resultado |
| - | --------- | --------- |
| 1 | Llamante con `iam.account.resetTwoFactor`, cuenta USER con 2FA, usuario con intentos, bloqueo, paso y reto cargados | `true`; las ocho columnas de 2FA quedan limpias; contraseña y cuenta intactas; un reto en vuelo deja de valer |
| 2 | Llamante sin el permiso (aunque tenga `iam.account.update` y `iam.account.get`) | 403 (o 401 sin token); no cambia nada |
| 3 | Cuenta con `managedBy` informado | Permitido; `managedBy` no cambia (no es una actualización de cuenta) |
| 4 | Capacidad apagada | Permitido: el estado almacenado siempre se puede limpiar |
| 5 | Cuenta con sesiones vivas (bearer y cookie del hub) | Siguen funcionando tras el restablecimiento; la cookie sigue obteniendo código en `/authorize` |
| 6 | Cuenta SERVICE | 400; nada cambia |
| 7 | Id desconocido | 404 |
| 8 | `id` ausente, vacío o no cadena | 400 antes de leer nada |
| 9 | Cuenta USER sin fila de usuario | 400 |
| 10 | Restablecimiento concurrente con una verificación del mismo usuario | No se serializa con ella a propósito (sin test propio): gana la última escritura confirmada y ambos estados finales son válidos (restablecido o recién verificado) |
| 11 | Formulario de cuenta (frontend) | El botón "Restablecer 2FA" solo aparece con el permiso, se habilita solo con el 2FA activo, pide confirmación en un diálogo, se ofrece también en cuentas gestionadas y no ensucia el formulario |

### Implementa

- `backend/src/@api/iam/account/resolvers/iam-reset-two-factor-account.resolver.ts:11-18` — mutación GraphQL con `@Auth('iam.account.resetTwoFactor')`.
- `backend/src/@api/iam/account/controllers/iam-reset-two-factor-account.controller.ts:13-29` — `POST iam/account/reset-two-factor` con el mismo permiso.
- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.ts:28-53` — validación del `id` (`:29`), 404 (`:34`), rechazo SERVICE (`:35-40`), usuario (`:42-48`) y reinicio; no inyecta revocador ni usa la guarda `managedBy`.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:217-220` — `reset`, independiente del interruptor de la capacidad.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:277-298` — `resetTwoFactor`: `UPDATE` incondicional que limpia las ocho columnas.
- `backend/src/@app/iam/iam.seed.ts:110-118` — permiso `iam.account.resetTwoFactor` sembrado con `roleIds: []`.
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts:560-600` — botón y diálogo de confirmación; `:685-687` — `canResetTwoFactor`; `:965-980` — llamada a la mutación.
- `frontend/src/app/domains/admin/apps/iam/account/data-access/account-two-factor.fetcher.ts` — `mutateResetTwoFactorAccount`.

### Tests

- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.spec.ts:'IamResetTwoFactorAccountHandler > resets the user of the account named in the payload and answers true'`
- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.spec.ts:'IamResetTwoFactorAccountHandler > applies to an account with managedBy as well: it is not an account update'`
- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.spec.ts:'IamResetTwoFactorAccountHandler > refuses a SERVICE account with 400 and resets nothing'`
- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.spec.ts:'IamResetTwoFactorAccountHandler > answers NotFound for an unknown account and resets nothing'`
- `backend/src/@app/iam/account/application/reset-two-factor/iam-reset-two-factor-account.handler.spec.ts:'IamResetTwoFactorAccountHandler > refuses a USER account that has no user row with 400'`
- `backend/src/@app/iam/iam.seed.spec.ts:'iam seed > permission iam.account.resetTwoFactor > ships inert: no role holds it until an administrator assigns it'`
- `backend/src/@app/iam/iam.seed.spec.ts:'iam seed > permission iam.account.resetTwoFactor > is a different permission from iam.account.update, so update does not grant it'`
- `backend/src/@api/iam/account/controllers/iam-two-factor-account.controllers.spec.ts:'self-service two-factor controllers > reset forwards the account id of the payload and is guarded by its own permission'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > is refused without iam.account.resetTwoFactor and changes nothing'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > with the permission clears every second-factor column'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > works on a managed account (the managedBy reservation is for updates, not for this)'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > works while the capability is off, so stored state can always be cleared'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > keeps the live session of the target: its bearer still works after the reset'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > keeps the live hub session of the target: its cookie still gets a code from /authorize after the reset'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > is available over GraphQL'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > refuses a SERVICE account and an unknown id'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'Reset 2FA (admin) > renders the action with the permission, enabled only while 2FA is active'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'Reset 2FA (admin) > confirming calls the reset with the account id and shows 2FA as inactive'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-008** — el restablecimiento no es una actualización de cuenta, así que la reserva de `managedBy` no lo alcanza.
- **BR-IAM-ACCOUNT-006** — no se amplía: restablecer el 2FA no revoca tokens ni sesiones.
- **BR-IAM-ACCOUNT-009** — contrapartida: las operaciones de autoservicio no piden permiso y actúan sobre la cuenta del token; esta actúa sobre otra cuenta y sí lo pide.
- **BR-IAM-USER-009** — secreto cifrado: si deja de descifrarse (rotación del par RSA), esta es la vía de recuperación.
- **BR-IAM-USER-011** — el restablecimiento pone a cero contador y bloqueo de 2FA.
- **BR-IAM-USER-013** — bajo la política obligatoria el titular no puede desactivar; el administrador sí puede restablecer.
- **BR-IAM-USER-015** — funciona con la capacidad apagada.

---

## Cascadas que dispara este agregado

- **`iamEnrollTwoFactorMeAccount` / `iamActivateTwoFactorMeAccount` / `iamDisableTwoFactorMeAccount` / `iamRegenerateTwoFactorRecoveryCodesMeAccount`** → ver **BR-IAM-USER-013** y **BR-IAM-USER-012** (viven en [`user.md`](./user.md)).
- **`iamMeTwoFactorAccount`** (estado) → ver **BR-IAM-USER-015** (vive en [`user.md`](./user.md)).
- **`iamDeleteAccountById`** → ver **BR-TOOLS-TABLE-VIEW-005** (borra las vistas personales de la cuenta y deja sin propietario las compartidas; vive en `tools/business-rules/table-view.md`).

---

## BR-IAM-ACCOUNT-012 — Las columnas derivadas de cuenta son de solo lectura para el cliente en el contrato GraphQL

| Campo      | Valor                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                           |
| Severidad  | `blocking`                                                                                         |
| Origen     | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                       |
| Trigger en | iam/account — cualquier escritura (`iamCreateAccount`, `iamUpdateAccountById`) que incluya una de las tres columnas derivadas |
| Efecto en  | iam/account — contrato público de escritura (input GraphQL); ninguna, sobre la columna de persistencia |

### Enunciado

Sucesora de **BR-IAM-ACCOUNT-003**; el CRUD REST de `iam/account` y la mutación masiva `iamUpdateAccounts` están retirados, así que el contrato público de escritura es solo GraphQL (`iamCreateAccount` e `iamUpdateAccountById`). Las tres columnas derivadas de `IamAccount` — `dApplicationCodes`, `dPermissions` y `dTenants` — son de solo lectura para cualquier cliente: no figuran en ningún input de esas dos operaciones, y un intento de escribirlas se rechaza siempre, nunca se descarta en silencio ni se persiste. El cómputo server-side de las tres columnas sigue escribiéndolas en la misma operación, porque ese cómputo asigna sobre el tipo interno del payload, no sobre el input público.

### Casos exhaustivos

| #  | Operación                          | Origen del valor                              | Resultado                                                                   |
| -- | ----------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------- |
| 1  | `iamCreateAccount`                  | Cliente incluye `dApplicationCodes`, `dPermissions` o `dTenants` en el input | Error de validación de documento (campo desconocido); la operación no se ejecuta |
| 2  | `iamUpdateAccountById`              | Cliente incluye una de las tres columnas en el input | Error de validación de documento (campo desconocido); la operación no se ejecuta |
| 3  | Create, valor que llega al handler  | Cliente suministra `dApplicationCodes`, `dPermissions` o `dTenants` | `400` nombrando el campo (el field schema las declara `readOnly`); no se crea la cuenta |
| 4  | Update-by-id, valor que llega al handler | Cliente suministra `dApplicationCodes`, `dPermissions` o `dTenants` | `400` nombrando el campo; no se invoca al service de actualización         |
| 5  | Update-by-id, valor que llega al handler | Cliente suministra `dTenants` con un elemento `null` (incidente en producción) | `400` nombrando `dTenants`; no se persiste nada |
| 6  | `iamUpdateMeAccount`                | Cualquiera de las tres columnas                | No pueden alcanzar la escritura: el input de autoservicio no las declara    |
| 7  | Recompute server-side (cambio de `clientId`/`roleIds`/`tenantIds`, o refresco de `dPermissions` en emisión de token) | Handler o service, nunca el cliente | Se persiste en la misma escritura, sin error de campo de solo lectura |
| 8  | Lectura por detalle, listado o valor de retorno de una escritura | —                          | Las tres columnas se devuelven con su valor persistido, sin cambio          |

### Implementa

- `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:143-146` — si `field.readOnly === true`, empuja `buildReadonlyFieldRejectedMessage(fieldPath)` al `errorSink` ANTES de mirar el type handler del campo; `:201` lanza `BadRequestException(errorSink)` con todos los rechazos acumulados. Mecanismo genérico de `readonly-property-semantics`, reutilizado aquí sin cambios.
- `backend/src/@app/iam/account/domain/iam-account.field-schema.ts:74-91` — las entradas `dApplicationCodes`, `dPermissions` y `dTenants` declaran `readOnly: true`, generado desde `blueprint/iam/account.module.yaml` por `packages/cli/src/generator/domain/property-mappers.ts:740`.
- `backend/src/@api/iam/account/graphql/iam-account.graphql:100-148` — `IamCreateAccountInput`, `IamUpdateAccountByIdInput` e `IamUpdateMeAccountInput` no declaran las tres columnas (caso 1, 2 y 6).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:209-216` — construye `enrichedPayload: IamCreateAccountPayload` (tipo interno, no el input público) con `dApplicationCodes`, `dPermissions` y `dTenants` calculados server-side.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:290-301` — construye `enrichedPayload: IamUpdateAccountByIdPayload` y solo escribe cada columna derivada si detecta el cambio correspondiente (`clientId`, `roleIds` o `tenantIds`); si nada cambia, las tres quedan ausentes del payload que llega al service.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:55-57` — el handler de autoservicio solo recibe el input estrecho y aplica el esquema en modo `update` (caso 6).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts` — el recompute de `dPermissions` en cada emisión de token (BR-IAM-ACCOUNT-007) invoca al service de update-by-id directamente, sin pasar por `@ApplySchema`/saneamiento, por lo que esta regla no lo alcanza.

### Tests

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dApplicationCodes on create'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dPermissions on create'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects a client-supplied dTenants on create'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dApplicationCodes when clientId does not change'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dPermissions when roleIds is not provided'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dTenants when tenantIds is not provided'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-003** — regla derogada que esta sucede (retirados el REST de `iam/account` y el update masivo).
- **BR-IAM-ACCOUNT-007** — el recompute de `dPermissions` en cada emisión de token escribe la columna a través de un service sin saneamiento; esta regla es la razón por la que ningún service de escritura de `IamAccount` puede decorarse con `@ApplySchema`/`@Sanitize`.
- **BR-IAM-ACCOUNT-013** — inmutabilidad del tipo de cuenta; ambas reglas viven en los mismos handlers de escritura pero gobiernan campos distintos y no se condicionan entre sí.
- **BR-BPP-003** — el ciclo contacto→cuenta de BPP deja de enviar los tres placeholders (`dApplicationCodes: []`, `dPermissions: {}`, `dTenants: []`) que existían solo para satisfacer el input público; con las columnas fuera del input, sobraban.

---

## BR-IAM-ACCOUNT-013 — El tipo de una cuenta no cambia después de crearla, en las escrituras vigentes

| Campo     | Valor                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Estado    | `active`                                                                     |
| Severidad | `blocking`                                                                   |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md` |
| Trigger en | iam/account — `iamUpdateAccountById`                                        |
| Efecto en | iam/account — campo `type`; iam/user — la fila asociada a la cuenta          |

### Enunciado

Sucesora de **BR-IAM-ACCOUNT-002**; el invariante no cambia y se aplica a las escrituras que quedan, porque la actualización masiva `iamUpdateAccounts` está retirada y su guarda con ella. El campo `type` de un `IamAccount` (`USER` | `SERVICE`) se elige **una sola vez, en la creación**, y a partir de ahí es inmutable: `iamUpdateAccountById` rechaza cualquier valor distinto del persistido, y el formulario no lo ofrece editable. **No existe camino de conversión, y no debe construirse**; si una cuenta se creó con el tipo equivocado, el remedio es borrarla y crear otra. El motivo es que el tipo no es una etiqueta sino la naturaleza de la cuenta: una `USER` tiene fila `iam_user` asociada y una `SERVICE` no, y cambiar `type` ni crea ni destruye esa fila. El bloqueo vive en el handler del backend; deshabilitar el selector es solo comodidad. El rechazo es un 409 con `statusCode` y `translation`, así que el cliente GraphQL lo recibe como conflicto traducido.

### Casos exhaustivos

| #  | Escenario                                                    | Camino           | Comportamiento                                          | Resultado                                        |
| -- | ------------------------------------------------------------ | ---------------- | ------------------------------------------------------- | ------------------------------------------------ |
| 1  | Alta de cuenta; se elige `type`                              | create           | Sin restricción — es el único momento en que se decide  | Cuenta creada con su tipo definitivo             |
| 2  | Edición; el payload NO trae `type`                           | update-by-id     | La guarda no se activa (`payload.type === undefined`)   | Actualización normal                             |
| 3  | Edición; el payload trae el MISMO `type`                     | update-by-id     | La guarda compara y coinciden                           | Actualización normal — inmutable ≠ no enviable   |
| 4  | Edición; el payload trae un `type` DISTINTO                  | update-by-id     | `ConflictException` antes de cualquier escritura        | 409 `iam.error.typeImmutable`; nada persistido; fila `iam_user` intacta |
| 5  | Pantalla de edición del formulario de cuenta                 | UI               | El selector Tipo se renderiza `disabled`                | El caso 4 no se puede provocar desde la pantalla |
| 6  | Edición de un registro gestionado por otro módulo con `type` distinto | update-by-id | La reserva de `managedBy` se evalúa ANTES que la inmutabilidad | 409 `iam.error.managedRecordLocked` (BR-IAM-ACCOUNT-014) |
| 7  | El usuario detecta que el tipo es erróneo                    | —                | No hay conversión ni la habrá                           | Borrar la cuenta y crear otra                    |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:97-106` — región `#region type immutability`: compara `payload.type` con `existing.type` y lanza `ConflictException` con `statusCode`, `translation: 'iam.error.typeImmutable'` y el marcador `type`. Se coloca después del `NotFoundException` y de la reserva `managedBy`, y ANTES de la validación de unicidad, de `Obj.diffAtomic` y de `updateByIdService.main`, de modo que un rechazo no deja escritura parcial.
- `backend/src/i18n/es/iam.json:20` y `backend/src/i18n/en/iam.json:20` — clave `typeImmutable`, con el marcador `{type}`.
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts:718` — `disabled(path.type, { when: () => this.mode() === 'edit' || this.locked() })`. GOTCHA registrado: aquí NO sirve `readonly()`. `hlm-select` es un control no nativo, y Signal Forms solo entrega una bandera si alguna directiva del anfitrión declara una entrada con ese nombre exacto; `HlmSelect` reenvía `disabled` desde `BrnSelect`, pero `readonly` no existe como entrada en ninguno de los dos, así que se descarta en silencio y el `<button>` queda habilitado.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects an update that changes the account type'` (comprueba `statusCode: 409` y `translation`)
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > allows an update that repeats the existing account type'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > managed record guard (T-201 design D3) > fires the managed-record guard BEFORE the type-immutability check'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'AccountFormComponent (Signal Forms) > Edit-mode type lock > disables the rendered type <button> in edit mode'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.spec.ts:'AccountFormComponent (Signal Forms) > Edit-mode type lock > leaves the rendered type <button> enabled in new mode'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-002** — regla derogada que esta sucede (retirado el update masivo y su guarda).
- **BR-IAM-ACCOUNT-007** — recálculo de `dPermissions` en cada emisión de token. Independiente: opera sobre roles y permisos, nunca sobre `type`.
- **BR-IAM-ACCOUNT-012** — columnas derivadas de solo lectura; ambas reglas viven en los mismos handlers de escritura pero gobiernan campos distintos y no se condicionan entre sí.
- **BR-IAM-ACCOUNT-014** — la reserva de registros gestionados se evalúa antes que esta guarda.

---

## BR-IAM-ACCOUNT-014 — Una cuenta con `managedBy` informado solo la modifica o borra por id el módulo que la gestiona, salvo el titular desde su propio perfil

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                            |
| Trigger en | iam/account — actualizar o borrar por id y operaciones de autoservicio del perfil                       |
| Efecto en  | iam/account — acceso de escritura a registros con `managedBy`                                           |

### Enunciado

Sucesora de **BR-IAM-ACCOUNT-008**; el invariante no cambia, pero la actualización y el borrado masivos (`iamUpdateAccounts`, `iamDeleteAccounts`) están retirados en todas las capas y la regla vale solo por id. `managedBy` identifica el módulo que gestiona la cuenta; `null` significa que la gestiona IAM. Si tiene valor, solo un llamante que declare esa misma identidad en `HandlerMeta.meta.managedBy` puede actualizarla o borrarla por id (`iamUpdateAccountById`, `iamDeleteAccountById`); cualquier otro recibe 409 (`iam.error.managedRecordLocked`), con `statusCode` en el cuerpo para que el cliente GraphQL lo reciba como conflicto con su traducción. El valor solo se escribe al crear, desde `meta`; ningún input GraphQL declara `managedBy`, así que el cliente no puede enviarlo. GraphQL nunca escribe `meta.managedBy`; solo lo hacen los adaptadores de `@bridges/iam` del módulo dueño.

**Excepción — el titular desde su propio perfil.** Las operaciones de autoservicio (`iamUpdateMeAccount`, `iamChangePasswordMeAccount`) NO aplican la reserva: el titular de una cuenta gestionada puede editar sus datos personales y cambiar su contraseña aunque `managedBy` tenga valor. La excepción no abre la API de administración: `iamUpdateAccountById` sobre la propia cuenta del titular sigue dando 409. La excepción es posible porque esas operaciones solo actúan sobre la cuenta del token (BR-IAM-ACCOUNT-009).

### Casos exhaustivos

| # | `managedBy` del registro | `meta.managedBy` del llamante | Operación | Resultado |
| - | ------------------------- | ------------------------------ | --------- | --------- |
| 1 | `null`                     | cualquiera o ninguno            | actualizar o borrar por id | Se permite |
| 2 | `X`                        | ninguno (API de IAM)            | actualizar o borrar por id | 409 `iam.error.managedRecordLocked`; nada se escribe |
| 3 | `X`                        | `Y` distinto de `X`             | actualizar o borrar por id | 409 `iam.error.managedRecordLocked`; nada se escribe |
| 4 | `X`                        | `X`                              | actualizar o borrar por id | Se permite |
| 5 | —                          | el cliente envía `managedBy`    | crear o actualizar por id | Rechazado: el input GraphQL no declara el campo (validación de documento) y, si llegara al handler, el field schema lo rechaza con 400 |
| 6 | —                          | declara `X`                     | crear | Se guarda `managedBy = X` |
| 7 | `X`                        | ninguno; el llamante es el titular de la cuenta (token propio) | `iamUpdateMeAccount` o `iamChangePasswordMeAccount` | Se permite; `managedBy` no se toca |
| 8 | `X`                        | ninguno; el llamante es el titular de la cuenta (token propio) | `iamUpdateAccountById` sobre su propia cuenta | 409 (`iam.error.managedRecordLocked`); no se escribe nada |
| 9 | `X`                        | el `constraint` del llamante trae `limit`, `offset`, `order` o `aggregation` | borrar por id | La lectura de guarda los despoja y conserva el `where`: la paginación no oculta un registro gestionado |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:22` — `iamCallerManagedBy`: extrae `handlerMeta.meta.managedBy` sin confiar en un valor no-string.
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:33-49` — `iamAssertManagedRecordWritable`: lanza 409 con `statusCode` si el registro pertenece a un módulo distinto del llamante (casos 2, 3, 4, 8).
- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:72` — `iamStripWindowingKeys`: despoja `limit/offset/order/aggregation` de la lectura de guarda (caso 9).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:215` — escribe `managedBy` desde `meta.managedBy` (o `null`) al crear (caso 6).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:99` — invoca la guarda antes de cualquier otro chequeo al actualizar por id (casos 2, 3, 4, 8).
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts:41-51` y `:58` — despoja las claves de ventana del `constraint` e invoca la guarda antes de borrar por id (casos 2, 3, 4, 9).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:49-57` — el handler de autoservicio NO invoca la guarda, a propósito: la cuenta destino es la del token (caso 7).
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:52-56` — tampoco aplica la guarda; lee la cuenta del token y delega la escritura en `IamUpdateUserByIdHandler`, que no conoce `managedBy` (caso 7).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:144` — declara `business-partner-portal` como identidad que el portal pasa en cada escritura contra IAM.

### Tests

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.spec.ts` — `'throws a 409 ConflictException (iam.error.managedRecordLocked) when the caller declares a DIFFERENT identity'`, `'throws when the record is managed and the caller declares NO identity at all'`, `'iamStripWindowingKeys > drops limit, offset, order and aggregation but keeps where'`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'persists managedBy from handlerMeta.meta.managedBy when the caller declares one'`, `'persists managedBy = null when no caller identity is declared'`, `'rejects a client-supplied managedBy on create'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'rejects an update on a managed record when the caller declares a DIFFERENT identity'`, `'proceeds when the caller declares the SAME identity as the managed record'`, `'rejects a client-supplied managedBy on update'`.
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts` — `'rejects a delete on a managed record when the caller declares NO identity'`, `'proceeds when the record has managedBy = null, regardless of caller identity'`, `'strips aggregation/limit/offset/order from the constraint before the guard lookup, keeping where (T-201 CRITICAL)'`.
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > managed accounts, result and event > succeeds for an account managed by another module (the owner is not blocked)'` (caso 7)
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.spec.ts:'IamChangePasswordMeAccountHandler > writing the new password > succeeds for an account managed by another module (the owner is not blocked)'` (caso 7)
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > managed accounts > lets a managed account edit its own profile while iamUpdateAccountById on itself stays 409'` (casos 7 y 8; comprueba el 409 GraphQL con su `translation`)
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 9: `'the provisioned account is persisted with managedBy = business-partner-portal'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-008** — regla derogada que esta sucede (retirados el update y el borrado masivos).
- **BR-IAM-ACCOUNT-009** — el alcance acotado a la cuenta del token es lo que permite la excepción del titular sin abrir la administración.
- **BR-IAM-TENANT-002** — la misma reserva aplicada a `iam/tenant`; vive en [`tenant.md`](./tenant.md). No tiene excepción de autoservicio: un tenant no tiene "titular" que se edite a sí mismo.
- **BR-IAM-ACCOUNT-012** — mismo patrón de columna no escribible por el cliente; `managedBy` es una columna más que sigue ese contrato.
- **BR-IAM-ACCOUNT-006** — una cuenta gestionada se desactiva a través de su dueño; la revocación sigue a esa escritura.
- **BR-BPP-003** — el contacto del portal puede editar sus propios datos desde el perfil; mantener sincronizado el contacto queda fuera del alcance (T-238).

---

## BR-IAM-ACCOUNT-015 — `dTenants` se recalcula desde la membresía directa y la jerarquía viva, y su ampliación está acotada al alcance EXPANDIDO del llamante

| Campo      | Valor                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                               |
| Severidad  | `blocking`                                                                             |
| Origen     | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`           |
| Trigger en | iam/account (create, update, emisión de token); iam/tenant (create, update)            |
| Efecto en  | iam/account — campo `dTenants` (y el flag persistido `hasAddChildTenants`)             |

### Enunciado

Sucesora de **BR-IAM-ACCOUNT-004**; el invariante no cambia, pero la membresía directa (`tenant-account`), el update masivo de cuentas y los create y update masivos de tenants están retirados, así que la regla vale solo para las escrituras que quedan. `dTenants` es el snapshot denormalizado de tenants de una cuenta: se deriva de su membresía DIRECTA (`iam_tenant_account`, que ya NO congela descendientes) más, si el flag persistido `hasAddChildTenants` está activo, los descendientes ACTUALES de cada tenant directo en la jerarquía viva. Una única función compartida (`iamResolveAccountTenants`) hace esa derivación en los tres puntos que la producen — create de cuenta, update de cuenta y el refresco en emisión de token — así que los tres calculan siempre el mismo valor para el mismo estado de cuenta. El refresco de emisión de token persiste solo si el valor cambió (comparando los dos conjuntos ordenados) y es fail-soft por defecto: un fallo se registra y se devuelve el snapshot almacenado sin bloquear la emisión; con `'strict'` el fallo se relanza en vez de servir un alcance potencialmente obsoleto.

Como `hasAddChildTenants` permite que una cuenta reciba tenants que nunca se le asignaron explícitamente, todo punto de escritura que pueda ampliar el alcance efectivo de una cuenta — asignar tenants o activar el flag desde el lado de la cuenta (`iamCreateAccount`, `iamUpdateAccountById`), o asignar cuentas o re-parentar un tenant desde el lado del tenant (`iamCreateTenant`, `iamUpdateTenantById`) — exige que el llamante ya posea, en su PROPIO `dTenants` EXPANDIDO, todo lo que va a conceder. Poseer un tenant no basta si el llamante no posee también su subárbol completo: la próxima emisión de token expandiría igualmente hacia esos descendientes. `SUDO` está exento de todos estos chequeos.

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

**Concesión de alcance desde el lado de la cuenta** (`iam-create-account.handler.ts`, `iam-update-account-by-id.handler.ts`)

| #  | Escenario                                                                              | Resultado                                              |
| -- | ------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 9  | Llamante no-SUDO asigna un tenant fuera de su propio `dTenants` (expandido)            | `ConflictException 401 insufficientTenantScope`; nada persistido |
| 10 | Llamante no-SUDO asigna tenants íntegramente dentro de su propio `dTenants`            | Permitido                                                |
| 11 | Llamante no-SUDO activa `hasAddChildTenants=true` en la cuenta destino sin tener él mismo el flag activo | `ConflictException 401 insufficientHasAddChildTenantsScope`; nada persistido |
| 12 | Llamante SUDO activa `hasAddChildTenants=true` sin tenerlo él mismo                    | Permitido                                                |
| 13 | Update que vacía `tenantIds: []`                                                       | El chequeo también cubre la membresía directa ACTUAL que quedaría eliminada — un `Arr.contained([], callerTenants)` vacuamente cierto no basta para aprobarlo |

**Concesión de alcance desde el lado del tenant** (`iam-create-tenant.handler.ts`, `iam-update-tenant-by-id.handler.ts`)

| #  | Escenario                                                                              | Resultado                                              |
| -- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 14 | Crear un tenant raíz (sin `parentId`) con `accountIds`, llamante no-SUDO                | Rechazado (un tenant raíz solo lo puebla SUDO)          |
| 15 | Crear un tenant con `accountIds` bajo un `parentId` que el llamante posee               | Permitido                                                |
| 16 | Crear un tenant cuyo `id` ya es el `parentId` de tenants existentes ("adopción de huérfanos"), llamante no posee el subárbol completo | Rechazado (`tenantIdReusedAsParent`); evita que un tenant recreado adopte silenciosamente hijos huérfanos que el llamante no controla |
| 17 | Mismo caso 16, llamante SUDO o llamante que posee el subárbol completo                  | Permitido                                                |
| 18 | Update de tenant que asigna `accountIds` (incluida una lista vacía, que borra membresías) sin poseer el subárbol COMPLETO del tenant | Rechazado — poseer solo el tenant no basta si no posee también sus descendientes |
| 19 | Update que re-parenta un tenant: llamante posee el tenant + su subárbol pero NO el nuevo `parentId`                | Rechazado                                                |
| 20 | Update que re-parenta un tenant: llamante posee el subárbol y el nuevo padre             | Permitido                                                |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-resolve-account-tenants.function.ts` — `iamResolveAccountTenants(tenantIds, tenants, hasAddChildTenants)`: derivación única compartida; BFS con set de visitados sobre `parentId` (protegido contra ciclos/auto-parentesco).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:142-198` — bloque `if (refreshTenants)`: lee la membresía directa (`account.tenants`), consulta la tabla de tenants solo si hace falta expandir, invoca la derivación compartida, compara conjuntos ORDENADOS, persiste solo si cambió, y captura el fallo con log + fallback (o rethrow en `'strict'`).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:134-199` — región `#region expand child tenants` (deriva `resolvedTenantIds`) y `#region escalation checks` (compara contra el `dTenants` EXPANDIDO del llamante; guarda de `hasAddChildTenants`).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:221-328` — mismas dos regiones en el camino de update; las líneas 282-311 cubren el caso 13 (`tenantIds: []` incluye la membresía directa actual en `requiredScope`).
- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts:39-84` y `:86-107` — regiones `orphan-adoption integrity guard` (casos 16 y 17) y `tenant-scope escalation guard` (casos 14 y 15).
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts:67-125` — región `tenant-scope escalation guard`: `resolveTenantSubtree()` memoizado (`:86`), Regla 1 (asignar `accountIds`, caso 18, `:94`) y Regla 2 (re-parentar, casos 19 y 20, `:109`).
- `blueprint/iam/account.module.yaml` — `hasAddChildTenants` (persistido, `defaultValue: false`) y `dTenants` (descripción alineada con esta regla).
- `backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts:33` — columna `has_add_child_tenants boolean not null default false`.
- `backend/src/database/migrations/drizzle/20260915113209_add-iam-account-has-add-child-tenants/migration.sql` — migración de la columna.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:112`, `o-auth-create-token-refresh.service.ts:106` y `o-auth-create-token-client-credentials.service.ts:84` — los tres grants invocan `accountLoader.loadById(id, { refreshPermissions: true, refreshTenants: true })`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:58-61` — la impersonación pasa por la MISMA puerta con `refreshTenants: true`.

### Tests

- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts` — `'returns dTenants containing the newly discovered descendant'`, `'does not include the descendant when hasAddChildTenants is false'`, `'does not call IamGetTenantsService and returns the stored snapshot'` (write-only-if-changed), `'returns the stored snapshot without rethrowing when IamGetTenantsService throws'` (fail-soft), `'a failing tenant refresh does not suppress a successful permission refresh'` / `'a failing permission refresh does not suppress a successful tenant refresh'` (independencia).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'rejects when caller without SUDO assigns a tenant outside their dTenants'`, `'rejects when caller without SUDO widens hasAddChildTenants beyond their own dTenants'`, `'allows a SUDO caller to widen hasAddChildTenants beyond their own dTenants'`, `'persists only the direct tenantIds and expands descendants into dTenants when hasAddChildTenants is true'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'contracts dTenants back to the direct id when hasAddChildTenants turns false'`, `'persists the hasAddChildTenants flag itself, not only the tenant ids it derived'`, `'rejects when caller without SUDO assigns a tenant outside their dTenants'`.
- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.spec.ts` — `'rejects a caller without SUDO creating a root tenant (no parent) with accountIds'`, `'rejects a tenant id already referenced as the parentId of an existing tenant'`, `'allows a non-SUDO caller who holds the whole orphaned subtree to recreate the parent'`.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.spec.ts` — `'rejects adding an account to a tenant whose subtree the caller does not fully hold (exploit: T held, child F not)'`, `'rejects a caller without SUDO re-parenting a tenant they hold under a parent they do not hold'`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'calls accountLoader.loadById with refreshTenants: true at step 7'` y `o-auth-create-token-refresh.service.spec.ts:'calls accountLoader.loadById with refreshTenants: true at step 5'`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'loads the target with refreshTenants: true, same door as the three grants'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-004** — regla derogada que esta sucede (retirados el update masivo de cuentas, el create y update masivos de tenants y la membresía directa `tenant-account`).
- **BR-IAM-ACCOUNT-007** — el mismo puerto `IAccountLoader.loadById` y el mismo adaptador refrescan `dPermissions`; ambos refrescos son independientes en fallo (caso 7).
- **BR-IAM-ACCOUNT-012** — `dTenants` y `hasAddChildTenants` no son parte del contrato público de escritura del cliente; esta regla gobierna cómo se computan y quién puede ampliarlos, no si el cliente puede enviarlos crudos.
- **BR-BPP-005** — el mismo principio de contención de alcance ("el llamante no puede conceder lo que no posee") se aplica, del lado de business-partner-portal, a la provisión de `partner-contact` contra el tenant autoritativo del business-partner destino.

---

## BR-IAM-ACCOUNT-016 — Desactivar una cuenta o cambiar su contraseña revoca todos sus tokens y sesiones

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md` |

### Enunciado

Sucesora de **BR-IAM-ACCOUNT-006**; el invariante no cambia, pero el update masivo de cuentas (`iamUpdateAccounts`) y el de usuarios (`iamUpdateUsers`) están retirados, así que la regla vale por id. Dos escrituras terminan todas las sesiones de una cuenta: pasar `isActive` de `true` a `false` (`iamUpdateAccountById`), y fijar una contraseña nueva (por `iamUpdateAccountById` con `user.password` o por `iamChangePasswordMeAccount`, que delega en `IamUpdateUserByIdHandler`). Tras la escritura, en la misma petición, el handler de IAM llama al puerto `IAM_ACCOUNT_SESSION_REVOKER`; su adaptador de o-auth marca como revocados, en una sola transacción, los access tokens, los refresh tokens y las sesiones del hub de esa cuenta. La revocación va después de la escritura y no por evento: si falla, la petición falla y se ve; no queda silenciosa. No es transaccional con la escritura de IAM: si la revocación lanza, el cambio ya está aplicado y el cliente reintenta.

### Casos exhaustivos

| # | Escritura | Resultado |
| - | --- | --- |
| 1 | `iamUpdateAccountById` con `isActive: true → false` | Se revocan todos los tokens y sesiones de esa cuenta |
| 2 | `iamUpdateAccountById` con `isActive` ya `false` o sin cambio de `isActive` | No se revoca por esta causa |
| 3 | `iamUpdateAccountById` con `user.password` no vacío | Se revocan todos los tokens y sesiones de esa cuenta |
| 4 | `iamUpdateAccountById` con `user.password` vacío, nulo o ausente | La contraseña no se toca (se descarta del payload) y no se revoca por esta causa |
| 5 | `IamUpdateUserByIdHandler` con `password` no vacío (la ruta de `iamChangePasswordMeAccount`) | Se revocan los tokens y sesiones de la cuenta del usuario |
| 6 | El revocador lanza | La petición falla; la escritura de IAM ya está aplicada |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:360-389` — `isActive`, contraseña y llamada al revocador.
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts:55-59` — cambio de contraseña y llamada al revocador.
- `backend/src/@app/iam/account/application/change-password-me/iam-change-password-me-account.handler.ts:75-76` — la única ruta de contraseña propia, que delega la escritura y la revocación en `IamUpdateUserByIdHandler`.
- `backend/src/@bridges/providers/iam-account-session-revoker.bridge.ts` — enlace del puerto con el adaptador de o-auth.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-account-sessions.service.ts:19-39` — transacción de revocación.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'account-wide session revocation (D5) > revokes the account sessions after the write when isActive goes true → false'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'account-wide session revocation (D5) > revokes the account sessions when a non-empty user password is written'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'account-wide session revocation (D5) > revokes nothing when the account was already inactive'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'account-wide session revocation (D5) > fails the request when the revocation fails (visible, never silent)'`
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.spec.ts:'revokes the sessions of the user account after a non-empty password is written'`
- `backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.spec.ts:'fails the request when the revocation fails (visible, never silent)'`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-account-sessions.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'deactivating an account kills its access token, refresh token and hub session'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'changing a password kills the tokens and the hub session; the new password logs in'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-006** — regla derogada que esta sucede (retirados los updates masivos de cuentas y de usuarios).
- **BR-IAM-ACCOUNT-014** — una cuenta gestionada se desactiva a través de su dueño; la revocación sigue a esa escritura.
- **BR-OAUTH-ACCESSTOKEN-003** — las filas revocadas hacen que el token falle en la petición siguiente.
- **BR-OAUTH-ACCESSTOKEN-005** — ningún grant emite tokens para una cuenta inactiva.

---

## BR-IAM-ACCOUNT-017 — Al actualizar una cuenta, el llamante solo necesita los permisos de los roles que AÑADE

| Campo      | Valor                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | Backlog T-304 (vía directa)                                                 |
| Trigger en | iam/account (update por id con `roleIds`)                                   |
| Efecto en  | iam/account — membresía de roles y campo `dPermissions`                     |

### Enunciado

`iamUpdateAccountById` con `roleIds` compara el conjunto pedido con los roles que la cuenta YA tiene (la relación `roles`, no el snapshot `dPermissions`). Solo los roles AÑADIDOS conceden algo nuevo, así que el llamante debe tener todos los permisos de esos roles y de ninguno más: mantener o quitar un rol no exige nada. El formulario de cuenta reenvía siempre `roleIds`, y juzgar el conjunto final impediría a un llamante editar cualquier campo de una cuenta con un rol que él no puede conceder. `SUDO` está exento. `dPermissions` se sigue recalculando desde el conjunto FINAL de roles, no desde los añadidos. No es simétrica con la comprobación de tenants (BR-IAM-ACCOUNT-015): esa también exige los tenants directos que un `tenantIds` quitaría; la de roles no juzga las bajas.

### Casos exhaustivos

| # | Escenario                                                                                   | Resultado                                                                   |
| - | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 1 | Sin `roleIds` en el payload                                                                  | No se comprueba nada de roles; `dPermissions` no se toca                    |
| 2 | `roleIds` igual al conjunto actual; el llamante no tiene permisos de esos roles              | Permitido; `dPermissions` se recalcula desde el conjunto final              |
| 3 | `roleIds` quita un rol; el llamante no tiene los permisos del rol que queda ni del que sale | Permitido; `dPermissions` se recalcula sin el rol quitado                   |
| 4 | `roleIds` añade un rol cuyos permisos tiene el llamante, junto a un rol actual que no podría conceder | Permitido                                                         |
| 5 | `roleIds` añade un rol con un permiso que el llamante no tiene                               | `ConflictException 401 iam.error.insufficientPermissions`; nada persistido |
| 6 | Llamante con `SUDO` añade cualquier rol                                                      | Permitido                                                                   |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:89` — la lectura de la cuenta existente carga la relación `roles`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:197-218` — calcula `computedPermissions` desde el conjunto final y `addedRolesPermissions` desde los roles que no estaban en la cuenta.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:265-280` — región `#region escalation checks`: `Arr.contained(addedRolesPermissions, callerPermissions)` salvo `SUDO`.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'role escalation guard judges only the roles being added > allows a caller without SUDO to resend the current roles even if they hold none of their permissions'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'role escalation guard judges only the roles being added > allows a caller without SUDO to remove a role without holding the permissions of the kept or removed roles'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'role escalation guard judges only the roles being added > allows a caller without SUDO to add a role whose permissions they hold next to a kept role they do not'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'role escalation guard judges only the roles being added > rejects a caller without SUDO adding a role with a permission they do not hold, even next to kept roles'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'role escalation guard judges only the roles being added > allows a SUDO caller to add a role with permissions they do not hold'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'rejects when caller without SUDO updates roles to permissions they do not hold'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-015** — la comprobación de tenants del mismo handler; a diferencia de esta, también juzga los tenants directos que se quitan.
- **BR-IAM-ROLE-004** — el mismo principio («nadie concede un permiso que no tiene») al escribir roles y permisos.
- **BR-IAM-ACCOUNT-007** — `dPermissions` se vuelve a recalcular en cada emisión de token desde los roles de la cuenta.

---

## BR-IAM-ACCOUNT-018 — Una cuenta con `SUDO` solo la modifica o borra por id un llamante con `SUDO`

| Campo      | Valor                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | Backlog T-305 (vía directa)                                                 |
| Trigger en | iam/account (update por id, delete por id)                                  |
| Efecto en  | iam/account — cualquier campo de una cuenta cuyos roles actuales conceden `SUDO` |

### Enunciado

`iamUpdateAccountById` e `iamDeleteAccountById` rechazan al llamante sin `SUDO` si la cuenta DESTINO tiene `SUDO` entre los permisos de sus roles actuales. Sin esta regla, quien solo tiene `iam.account.update` podría cambiar la contraseña, el email, `isActive` o los roles de una cuenta con `SUDO` y entrar con ella: una escalada de privilegios completa. La comprobación lee los roles vivos del destino (la relación `roles` y los permisos de cada rol), no el snapshot `dPermissions`, porque ese snapshot no se recalcula al editar un rol y la cuenta solo lo refresca en su siguiente emisión de token. Mira el destino, no el payload, así que vale para cualquier campo, con o sin `roleIds`. Se ejecuta justo después de la regla de registro gestionado (BR-IAM-ACCOUNT-014) y antes de cualquier otra comprobación o escritura. Un llamante con `SUDO` conserva el acceso; el llamante se sigue juzgando por su `dPermissions`. Editar una cuenta SIN `SUDO` no cambia: sigue rigiendo BR-IAM-ACCOUNT-017.

### Casos exhaustivos

| # | Escenario                                                              | Resultado                                                                   |
| - | ---------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 1 | Llamante sin `SUDO` actualiza una cuenta cuyos roles conceden `SUDO` (cualquier campo) | `ConflictException 401 iam.error.insufficientPermissions`; nada persistido, ninguna sesión revocada |
| 2 | Llamante sin `SUDO` borra una cuenta cuyos roles conceden `SUDO`       | `ConflictException 401 iam.error.insufficientPermissions`; la cuenta sigue existiendo |
| 3 | Llamante con `SUDO` actualiza o borra una cuenta cuyos roles conceden `SUDO` | Permitido                                                             |
| 4 | Llamante sin `SUDO` actualiza una cuenta sin `SUDO`                    | Se aplica BR-IAM-ACCOUNT-017 como hasta ahora                               |
| 5 | El `dPermissions` guardado del destino NO tiene `SUDO` pero sus roles actuales sí (rol editado o cuenta recién añadida a un rol `SUDO`) | Rechazado igual que en los casos 1 y 2 |
| 6 | El `dPermissions` guardado del destino conserva `SUDO` pero sus roles actuales ya no lo conceden | Permitido: manda el rol vivo, no el snapshot |
| 7 | El destino no tiene roles                                              | No se consulta ningún rol; se trata como sin `SUDO`                         |

### Implementa

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` — guarda tras `iamAssertManagedRecordWritable` (`:101-129`), antes de cualquier otra comprobación; carga los roles del destino con `IamGetRolesService` (relación `permissions`) y decide `SUDO` con `iamCreatePermissionsFromRoles`.
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts` — misma guarda tras `iamAssertManagedRecordWritable` (`:60-89`), antes de borrar; la lectura de guarda añade `relations: { roles: true }` (`:41-51`) y los roles se cargan con `IamGetRolesService`; un llamante `undefined` (código de sistema) cuenta como sin `SUDO`.
- `backend/src/@api/iam/account/resolvers/iam-delete-account-by-id.resolver.ts` — inyecta `@CurrentAccount()` y lo pasa al handler.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > rejects a non-SUDO caller updating an account whose roles grant SUDO and persists nothing'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > rejects a non-SUDO caller updating a SUDO-role account even when roleIds is sent'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a non-SUDO caller when the stored dPermissions still says SUDO but the roles no longer grant it'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > does not query roles for the guard when the target has none'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a SUDO caller to update a SUDO-role account'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a non-SUDO caller to edit a non-SUDO account holding roles the caller lacks (BR-IAM-ACCOUNT-017)'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > rejects a non-SUDO caller deleting an account whose roles grant SUDO and deletes nothing'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > rejects an undefined caller deleting a SUDO-role account (fail-closed)'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a SUDO caller to delete a SUDO-role account'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a non-SUDO caller to delete an account whose roles do not grant SUDO'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > allows a non-SUDO caller when the stored dPermissions still says SUDO but the roles no longer grant it'`
- `backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.spec.ts:'SUDO target protection (T-305) > does not query roles when the target has none'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-017** — la comprobación de roles añadidos; sigue rigiendo para cuentas sin `SUDO`.
- **BR-IAM-ACCOUNT-014** — la comprobación de registro gestionado, que corre antes que esta.

---

## BR-IAM-ACCOUNT-019 — El titular solo escribe en su `meta` las listas del catálogo de iam, añadiendo o quitando elementos validados; el servidor fusiona y devuelve la lista resultante

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `blocking`                                                                                |
| Origen     | `openspec/changes/archive/2026-10-30-add-in-app-user-manual/proposal.md`                  |
| Trigger en | iam/account — `iamAddMeMetaItems`, `iamRemoveMeMetaItems` (GraphQL y REST)                |
| Efecto en  | iam/user — solo la clave del catálogo dentro de `meta` del usuario de la cuenta del token |

Severidad `blocking`: una clave fuera del catálogo podría escribir marcas que otras reglas leen como autoridad (`managedBy`).

### Enunciado

`iamAddMeMetaItems` e `iamRemoveMeMetaItems` extienden el autoservicio de BR-IAM-ACCOUNT-009: `@Auth()` sin
permiso y destino tomado de `@CurrentAccount()`. El payload solo declara `key` e `items` (uno o una lista).
`key` debe ser una clave propia de `IAM_ACCOUNT_OWNER_META_LISTS` y cada elemento debe pasar el validador
de su entrada; si no, se rechaza la petición entera con 400 antes de leer o escribir. Dos elementos son el
mismo cuando su identidad es igual en profundidad: el valor en la ruta `identityPath` de la entrada o, sin
ruta, el propio elemento. Añadir es idempotente y conserva el orden; quitar borra las identidades indicadas.
El resto de claves de `meta` no cambia. El servidor devuelve la lista resultante, invalida el principal
cacheado de la cuenta y no emite `iam.account.updated`. No hay bloqueo: de dos escrituras simultáneas
sobre la misma clave puede perderse una.

### Casos exhaustivos

| # | Operación | Entrada | Resultado |
| - | --------- | ------- | --------- |
| 1 | Cualquiera de las dos | `key` fuera del catálogo (`managedBy`, `theme`, `__proto__`, `constructor`, vacía) o no texto | 400 `iam.error.metaKeyNotWritable`; no se lee ni se escribe nada |
| 2 | Cualquiera de las dos | un elemento inválido, aunque el resto de la lista sea válido | 400 `iam.error.invalidMetaItem`; no se escribe ningún elemento |
| 3 | `tours` | id de 2 a 4 segmentos `[a-z0-9-]`, separados por punto, de 120 caracteres como máximo | Válido; cualquier otro valor es el caso 2 |
| 4 | `iamAddMeMetaItems` | elemento ya presente en la lista | No se añade; si nada cambia, no se escribe ni se invalida la caché |
| 5 | `iamAddMeMetaItems` | el usuario no tiene `meta`, o la clave guarda un valor que no es lista | Se crea `meta` o se sustituye el valor por la lista nueva |
| 6 | `iamRemoveMeMetaItems` | elemento ausente, o el usuario no tiene la lista | No cambia nada; no se crea la clave ni `meta` |
| 7 | Cualquiera de las dos (REST) | cuerpo con `id` o con `meta` | Se ignoran; solo cambia la clave del usuario de la cuenta del token |
| 8 | Cualquiera de las dos (GraphQL) | input con `id` | Error de validación de documento; no se ejecuta |
| 9 | Cualquiera de las dos | la escritura se completa | Devuelve la lista resultante; `iamMeAccount` la muestra enseguida (principal cacheado invalidado); no se emite `iam.account.updated` |
| 10 | Cualquiera de las dos | la cuenta no tiene usuario, o la fila ya no existe | 404 |
| 11 | Cualquiera de las dos | sin token | 401; no se escribe nada |

### Implementa

- `backend/src/@app/iam/account/domain/iam-account-owner-meta-lists.constant.ts:17-23` — catálogo; entrada `tours` y su validador (`:3-4`).
- `backend/src/@app/iam/shared/functions/iam-resolve-meta-list-request.function.ts:23-30` — clave propia del catálogo (`Object.hasOwn`); `:35-42` — validación de todos los elementos.
- `backend/src/@app/iam/shared/functions/iam-list-items.function.ts:10-24` — identidad por ruta o por valor; `:30-40` añadir; `:43-49` quitar.
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.ts:39-43` — validación antes de leer; `:46-53` — usuario del principal; `:55-65` — fusión y delta con `Obj.diffAtomic`; `:69` — invalidación de la caché.
- `backend/src/@app/iam/account/application/remove-me-meta-items/iam-remove-me-meta-items.handler.ts:40` — validación; `:60-66` — fusión y delta; `:72` — invalidación de la caché.
- `backend/src/@api/iam/account/resolvers/iam-add-me-meta-items.resolver.ts:8` y `iam-remove-me-meta-items.resolver.ts:8` — `@Auth()` sin permiso; `:15` — `@CurrentAccount()`.
- `backend/src/@api/iam/account/controllers/iam-add-me-meta-items.controller.ts:11` y `iam-remove-me-meta-items.controller.ts:11` — `@Auth()` sin permiso.
- `backend/src/@api/iam/account/graphql/iam-account.graphql:157` — `IamMeMetaItemsInput`; `:232-234` — las dos mutaciones.

### Tests

- `backend/src/@app/iam/shared/functions/iam-resolve-meta-list-request.function.spec.ts:'refuses the key %j outside the catalog with the translated 400'`
- `backend/src/@app/iam/shared/functions/iam-resolve-meta-list-request.function.spec.ts:'refuses the whole request when one item of a list is invalid'`
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.spec.ts:'IamAddMeMetaItemsHandler > refuses a malformed tour (%s) before reading or writing'`
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.spec.ts:'IamAddMeMetaItemsHandler > writes nothing and evicts nothing when every item is already in the list'`
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.spec.ts:'IamAddMeMetaItemsHandler > selects the user by the principal\'s user id, never by the payload'`
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.spec.ts:'IamAddMeMetaItemsHandler > ignores a meta carried by the payload'`
- `backend/src/@app/iam/account/application/add-me-meta-items/iam-add-me-meta-items.handler.spec.ts:'IamAddMeMetaItemsHandler > evicts the cached principal of the account after writing, because it carries user.meta'`
- `backend/src/@app/iam/account/application/remove-me-meta-items/iam-remove-me-meta-items.handler.spec.ts:'IamRemoveMeMetaItemsHandler > does not create the key when the user has no list under it'`
- `backend/src/@app/iam/account/application/remove-me-meta-items/iam-remove-me-meta-items.handler.spec.ts:'IamRemoveMeMetaItemsHandler > refuses a malformed item, even inside a list of valid ones: nothing is written'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > add > records a tour next to the other meta keys, with no permission'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > add > is idempotent: adding the same tour twice leaves one entry'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > add > ignores an id and a meta in the REST body: only the token user changes, only the list'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > add > rejects an id inside the GraphQL payload at document validation and writes nothing'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > remove > refuses a key outside the catalog and a malformed item with 400'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > add > shows the recorded tour in iamMeAccount right after the write (principal cache evicted)'`
- `backend/test/acceptance/iam/iam-account-meta-items.e2e-spec.ts:'iam/account — owner meta lists (e2e) > rejects an unauthenticated call with 401 and writes nothing'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-009** — esta regla extiende su lista de operaciones de autoservicio; sus casos no cambian.
- **BR-IAM-ACCOUNT-008** — `managedBy` queda fuera del catálogo: el titular no puede escribirlo por esta vía.

---

## BR-IAM-ACCOUNT-020 — El email, el username y el código de una cuenta son únicos al crearla y al actualizarla

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `blocking`                                                                                |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                  |
| Trigger en | iam/account — `iamCreateAccount`, `iamUpdateAccountById`, `iamUpdateMeAccount`            |

Severidad `blocking`: el `username` y el `email` identifican la cuenta en el login; dos cuentas con el mismo valor harían ambiguo a quién pertenece una credencial.

### Enunciado

Antes de escribir, el handler busca otra cuenta con el mismo `username`, `email` o `code` y, si la encuentra, rechaza la operación con 409 y la clave `iam.error.uniqueEmail`, `iam.error.uniqueCode` o `iam.error.uniqueUsername` (en ese orden de prioridad si chocan varios). Al actualizar solo se comprueban los valores que cambian, de modo que conservar los propios no es una colisión; los índices únicos de la tabla (`iam_account_code`, `iam_account_email`, `iam_account_username`) respaldan la regla ante escrituras concurrentes.

### Casos exhaustivos

| #  | Operación                       | Entrada                                                        | Resultado                                                                         |
| -- | ------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 1  | create                          | `email` de otra cuenta                                         | 409 `iam.error.uniqueEmail`; no se escribe nada ni se emite evento                |
| 2  | create                          | `code` de otra cuenta                                          | 409 `iam.error.uniqueCode`; no se escribe nada                                    |
| 3  | create                          | `username` de otra cuenta                                      | 409 `iam.error.uniqueUsername`; no se escribe nada                                |
| 4  | create                          | `email` o `code` ausentes o `null`                             | Ese campo no se comprueba; `username` se comprueba siempre                        |
| 5  | create                          | choca más de un campo con cuentas existentes                   | Gana el primero en el orden email, code, username                                 |
| 6  | update (`iamUpdateAccountById`) | `email`, `code` o `username` cambiados a valores de otra cuenta | 409 con la clave del campo que choca; no se escribe nada                          |
| 7  | update (`iamUpdateAccountById`) | los valores coinciden con los propios, o no se envían          | No se consulta la unicidad; procede                                               |
| 8  | autoservicio (`iamUpdateMeAccount`) | `email` o `username` de otra cuenta                         | 409 `iam.error.uniqueEmail` / `iam.error.uniqueUsername`; no se escribe nada (`code` no es editable por esta vía) |
| 9  | cualquiera                      | dos escrituras concurrentes con el mismo valor pasan la consulta | El índice único de la tabla rechaza la segunda con el 409 genérico de restricción única |

### Implementa

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:79-114` — consulta `or` sobre `username` (siempre), `email` y `code` (si vienen) y el 409 por campo (casos 1 a 5).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:143-187` — misma consulta, solo con los valores que cambian respecto a la cuenta guardada (casos 6, 7).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:128-160` — unicidad de `email` y `username` en el autoservicio, excluyendo los propios (caso 8).
- `backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts:42-44` — índices únicos de `code`, `email` y `username` (caso 9).

### Tests

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects when email already exists'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects when username already exists'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects when code already exists'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > skips code uniqueness check when payload.code is null'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > does not emit when uniqueness validation fails'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects when changed email collides with another account'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects when changed code collides with another account'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > rejects when changed username collides with another account'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > skips uniqueness check when email matches existing (no change)'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > refuses a taken email with the 409 body (statusCode, translation, params) and writes nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > refuses a taken username with the 409 body and writes nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > uniqueness > does not treat keeping its own email and username as a collision'`

El caso 9 no tiene test propio.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-009** — el autoservicio del perfil, donde se aplica el caso 8.

---

## BR-IAM-ACCOUNT-021 — Al crear una cuenta, quien la crea debe tener todos los permisos de los roles que asigna, salvo con SUDO

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `blocking`                                                                                |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                  |
| Trigger en | iam/account — `iamCreateAccount`                                                          |

Severidad `blocking`: sin esta guarda, quien tenga `iam.account.create` podría crear una cuenta con permisos que él mismo no tiene y entrar con ella (escalada de privilegios).

### Enunciado

Al crear una cuenta, el handler calcula los permisos de todos los roles de `roleIds` y exige que estén contenidos en `dPermissions.all` de la cuenta que llama; si falta alguno, rechaza el alta con `ConflictException` (cuerpo con `statusCode: 401`, `iam.error.insufficientPermissions`) antes de escribir. Un llamante con el permiso `SUDO` queda exento. La actualización tiene su propia regla (BR-IAM-ACCOUNT-017), que solo juzga los roles que se añaden.

### Casos exhaustivos

| # | Llamante                                      | Roles asignados                                        | Resultado                                                   |
| - | --------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| 1 | sin `SUDO`                                    | todos sus permisos están en `dPermissions.all` del llamante | Procede                                                     |
| 2 | sin `SUDO`                                    | al menos un permiso que el llamante no tiene           | `ConflictException` `iam.error.insufficientPermissions`; no se crea la cuenta ni el usuario |
| 3 | con `SUDO`                                    | cualquiera                                             | Procede sin comprobar los permisos                          |
| 4 | cualquiera                                    | `roleIds` vacío o ausente (permisos calculados vacíos) | Procede: el conjunto vacío está contenido en cualquiera     |
| 5 | sin `SUDO` y sin `dPermissions`               | roles con algún permiso                                | `ConflictException` `iam.error.insufficientPermissions`     |

### Implementa

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:119-130` — carga los roles con sus permisos y calcula `computedPermissions` con `iamCreatePermissionsFromRoles`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:155-165` — exención por `SUDO` y comprobación `Arr.contained(computedPermissions.all, callerPermissions)` (casos 1 a 5).

### Tests

- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > rejects when caller without SUDO assigns permissions they do not hold'`
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts:'IamCreateAccountHandler > allows caller with SUDO to assign any role'`

Los casos 4 y 5 no tienen test propio.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-017** — la guarda equivalente al actualizar, limitada a los roles que se añaden.
- **BR-IAM-ACCOUNT-015** — la guarda de alcance de tenants que corre en la misma región del handler.

---

## BR-IAM-ACCOUNT-022 — Al actualizar una cuenta USER, una contraseña vacía conserva la actual

| Campo      | Valor                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                  |
| Severidad  | `informational`                                                                           |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                  |
| Trigger en | iam/account — `iamUpdateAccountById` (formulario de edición de cuenta)                    |
| Efecto en  | iam/user — `password` (no cambia)                                                         |

Severidad `informational`: es una comodidad del formulario de edición. Si se rompe, el guardado se rechaza con 400 o pide reescribir la contraseña; ninguna credencial se sobrescribe con un valor vacío, porque el validador del tipo `password` lo impide.

### Enunciado

Al editar una cuenta USER, dejar vacío el campo de contraseña conserva la actual: el formulario quita la clave `user.password` del payload y el servidor, sin esa clave, actualiza el resto del usuario sin tocar la contraseña ni revocar sesiones. La API no admite una contraseña vacía explícita: `''` o `null` en `user.password` se rechazan con 400 en `@ApplySchema`, antes del handler, porque `password` no es anulable y exige 8 caracteres como mínimo.

### Casos exhaustivos

| # | `user.password` en la petición             | Resultado                                                                                                   |
| - | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 1 | campo vacío en el formulario de edición    | El formulario omite la clave; se actualiza el usuario sin tocar la contraseña y no se revocan sesiones       |
| 2 | clave ausente (API)                        | Igual que el caso 1                                                                                          |
| 3 | `''` (API)                                 | 400 del validador (`user.password: password must be at least 8 characters`); no se escribe nada              |
| 4 | `null` (API)                               | 400 del validador (`user.password: expected string, got object`); no se escribe nada                                     |
| 5 | valor no vacío válido                      | Se guarda con hash bcrypt y se revocan todas las sesiones de la cuenta (BR-IAM-ACCOUNT-016)                  |
| 6 | cuenta SERVICE, o petición sin bloque `user` | No se actualiza ningún usuario; la contraseña no cambia                                                    |

### Implementa

- `frontend/src/app/domains/admin/apps/iam/account/features/account-form.component.ts:1041-1047` — en modo edición, una contraseña vacía se quita del payload (casos 1, 2).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:367-384` — actualiza el usuario solo si la cuenta es USER y llega `payload.user`; sin contraseña no la escribe ni revoca sesiones (casos 2, 5, 6).
- `packages/core-back/src/modules/type-handlers/handlers/password.type-handler.ts:7-25` — el validador rechaza `''` y `null` y el saneado aplica el hash bcrypt (casos 3, 4, 5).
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:61-66` — `password` declarado como no anulable.

### Asunciones a verificar

- **[ASUNCIÓN]**: la rama del handler que borra `password` cuando vale `''` o `null` (`iam-update-account-by-id.handler.ts:374-380`) no se alcanza a través de `@ApplySchema`, que rechaza esos valores antes; la regla se apoya en la clave ausente.

### Tests

- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > updates user without touching password when payload.user.password is omitted'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > updates user with new password when payload.user.password is non-empty'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > does not invoke user update for SERVICE accounts'`
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:'IamUpdateAccountByIdHandler > account-wide session revocation (D5) > revokes nothing when %s'`

Los casos 1, 3 y 4 no tienen test propio.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-016** — escribir una contraseña nueva revoca todas las sesiones (caso 5).

---

## BR-IAM-ACCOUNT-023 — `dAncestorTenants` se deriva de los antecesores de los tenants directos, termina ante un ciclo en `parentId`, se recalcula como `dTenants` y no es frontera de autorización

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-12-01-add-server-side-table-views/proposal.md`                  |
| Trigger en | iam/account (create, update que toca el alcance de tenants, emisión de token); iam/tenant (la jerarquía que se recorre) |
| Efecto en  | iam/account — campo `dAncestorTenants`; lo lee `tools/table-view` (BR-TOOLS-TABLE-VIEW-001)    |

### Enunciado

`IamAccount.dAncestorTenants` es el snapshot persistido y de solo lectura para el cliente de los antecesores (padre, abuelo, hasta la raíz) de los tenants DIRECTOS de la cuenta, sin duplicados y sin los propios tenants directos; no depende de `hasAddChildTenants`. Lo produce una única función compartida (`iamResolveAccountAncestorTenants`) en los mismos tres puntos y con las mismas filas de tenant que `dTenants` (create, update que toca el alcance y refresco en emisión de token); el recorrido es en memoria con un conjunto de visitados, de modo que un ciclo en `parentId` o un tenant padre de sí mismo termina en vez de bucle, y un `parentId` que no nombra ningún tenant corta esa rama. No es frontera de autorización: solo decide qué vistas compartidas ve la cuenta; el alcance de datos por tenant sigue leyendo `dTenants`.

### Diagrama de cascada

```
emisión de token (authorization_code | refresh_token | client_credentials | impersonación)
  │
  ▼ accountLoader.loadById(id, { refreshTenants: true })      (misma puerta que BR-IAM-ACCOUNT-007 y -015)
  │
  ▼ IamAccountLoaderAdapter.refreshTenants()
      │  tenants directos = account.tenants (pivote)
      │  filas de tenant (una sola lectura, solo si hay tenant directo)
      ▼
  iamResolveAccountTenants → dTenants   +   iamResolveAccountAncestorTenants → dAncestorTenants
      │
      ▼ ¿algún conjunto ORDENADO distinto del almacenado?
      │      no → no hay UPDATE
      │      sí → UN solo UPDATE con las columnas que cambiaron + evicción de la caché de autenticación
      ▼
  AuthenticatedAccount.dAncestorTenants  →  tools/table-view: vistas compartidas visibles (BR-TOOLS-TABLE-VIEW-001)
```

### Casos exhaustivos

**Derivación** (`iamResolveAccountAncestorTenants`)

| #  | Escenario                                                                                  | Resultado                                                         |
| -- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 1  | Cadena R ← P ← C, tenant directo `{C}`                                                      | `{P, R}`: toda la cadena hasta la raíz                            |
| 2  | Dos tenants directos hijos del mismo padre P                                                | `{P}`: el antecesor compartido aparece una sola vez               |
| 3  | Tenants directos `{P, C}` con C hijo de P                                                   | Sin P: un tenant directo nunca figura entre los antecesores (ya está en `dTenants`) |
| 4  | Tenants directos en ramas distintas                                                         | Unión de los antecesores de cada rama                             |
| 5  | Tenant directo raíz, o cuenta sin tenants directos                                          | Conjunto vacío                                                    |
| 6  | `hasAddChildTenants` verdadero o falso, mismos tenants directos                             | Mismo resultado; el flag solo afecta a `dTenants`                 |
| 7  | Tenant que es su propio padre                                                               | Termina; conjunto vacío                                           |
| 8  | Ciclo A → B → A, tenant directo `{A}`                                                       | Termina; `{B}` (el otro miembro del ciclo; el directo se excluye) |
| 9  | `parentId` que no nombra ningún tenant existente                                            | Esa rama termina y el id inexistente no se lista                  |
| 10 | Tenant directo ausente de las filas leídas                                                  | Se ignora; no falla                                               |

**Recálculo y escritura**

| #  | Punto de escritura                                                                          | Resultado                                                         |
| -- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 11 | `iamCreateAccount` con tenants directos (flag `false`)                                      | Lee las filas de tenant igualmente y persiste `dAncestorTenants`  |
| 12 | `iamUpdateAccountById` con `tenantIds` o `hasAddChildTenants` en el payload                 | Recalcula `dAncestorTenants` desde los tenants directos efectivos (los nuevos, o los almacenados si solo cambia el flag) |
| 13 | `iamUpdateAccountById` sin `tenantIds` ni `hasAddChildTenants`                              | `dAncestorTenants` ausente del payload: queda sin tocar           |
| 14 | Emisión de token (`refreshTenants`), conjunto recalculado igual al almacenado (ordenados)   | No hay `UPDATE`                                                   |
| 15 | Emisión de token, solo cambió `dAncestorTenants`                                            | Un `UPDATE` solo con esa columna                                  |
| 16 | Emisión de token, cambiaron `dTenants` y `dAncestorTenants`                                 | UN solo `UPDATE` con las dos columnas                             |
| 17 | Emisión de token, falla la lectura de tenants, sin `'strict'`                               | Se registra y se devuelve el snapshot almacenado de AMBAS columnas (fail-soft) |
| 18 | Mismo fallo con `'strict'`                                                                  | El error se relanza                                               |
| 19 | Carga por petición (sin `refreshTenants`)                                                   | No recalcula ni consulta tenants; devuelve lo almacenado          |
| 20 | Cliente intenta escribir `dAncestorTenants`                                                 | Rechazo: columna derivada `readOnly` (BR-IAM-ACCOUNT-012)         |

**Frontera de autorización**

| #  | Escenario                                                                                   | Resultado                                                         |
| -- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 21 | Cuenta con tenant directo C hijo de P lee un agregado con alcance por tenant con datos de P | No ve los de P: el alcance por tenant lee `dTenants`, nunca `dAncestorTenants` |
| 22 | Cuenta consulta las vistas guardadas de un listado                                          | Único consumidor de `dAncestorTenants`: ve las vistas compartidas de sus tenants directos y de sus antecesores |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-resolve-account-ancestor-tenants.function.ts:18-44` — `iamResolveAccountAncestorTenants(directTenantIds, tenants)`: recorrido en memoria con UN conjunto de visitados (`:26`, `:31`), un `parentId` inexistente corta la rama (`:34`) y los tenants directos se excluyen al final (`:41`).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:145-153` — lee las filas de tenant siempre que haya tenant directo y deriva `resolvedAncestorTenantIds`; `:217` lo escribe en el payload interno.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:236-269` — `touchesTenantScope` (`tenantIds` o `hasAddChildTenants`) decide el recálculo; `:350-358` solo escribe `dAncestorTenants` si se recalculó.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:174-235` — `refreshTenants`: una lectura de tenants para las dos derivaciones (`:186-193`), `iamResolveAccountAncestorTenants` (`:201`), comparación de conjuntos ORDENADOS (`:214`), un solo `UPDATE` y evicción de caché, y fail-soft / `'strict'` (`:224-235`).
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:313` — el valor almacenado llega al principal autenticado (`AuthenticatedAccount.dAncestorTenants`).
- `backend/src/@app/iam/account/domain/iam-account.field-schema.ts:92-96` — `dAncestorTenants` declarada `readOnly: true`; `backend/src/@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts:33` — columna `d_ancestor_tenants uuid[] not null default '{}'`; `backend/src/database/migrations/drizzle/20261201100740_add-iam-account-d-ancestor-tenants/` — migración.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:112`, `o-auth-create-token-refresh.service.ts:106`, `o-auth-create-token-client-credentials.service.ts:84` y `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:60` — las cuatro emisiones pasan `refreshTenants: true`.
- `backend/src/@app/tools/table-view/application/get-visible/tools-get-visible-table-view.handler.ts:32-34` — único lector de `dAncestorTenants` fuera de iam (cuenta como evidencia del caso 22; ningún alcance de datos lo lee).

### Tests

- `backend/src/@app/iam/shared/functions/iam-resolve-account-ancestor-tenants.function.spec.ts` — tabla de casos: `'collects the chain up to the root'`, `'lists an ancestor shared by several direct tenants once'`, `'excludes a direct tenant even when it is the ancestor of another direct tenant'`, `'unions the ancestors of tenants in different branches'`, `'returns nothing for a root tenant'`, `'returns nothing without direct tenants'`, `'terminates on a self-parented tenant'`, `'terminates on a two-tenant cycle and returns the other member'`, `'ends the branch at a parent that names no tenant row, without listing it'`, `'ignores a direct tenant that is missing from the rows'`.
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — `'persists dAncestorTenants from the direct tenants, reading the tenant rows even with hasAddChildTenants false'`, `'derives dAncestorTenants from the direct tenants only, not from the descendants added to dTenants'`.
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — `'recomputes dAncestorTenants when tenantIds changes, reading the tenant rows with hasAddChildTenants false'`, `'recomputes dAncestorTenants from the stored direct tenants when only hasAddChildTenants changes'`, `'leaves dAncestorTenants untouched when the update does not touch the tenant scope'`.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts` — `describe('refreshTenants: true — dAncestorTenants')`: `'returns the current ancestors even when hasAddChildTenants is false'`, `'does not write when the same ancestors come back in a different order'`, `'writes once, with only the ancestors, when only they changed'`, `'writes dTenants and dAncestorTenants in ONE update when both changed'`, `'falls back to BOTH stored values when the tenant read throws (fail-soft)'`, `"rethrows the tenant read failure under 'strict'"`, `'returns the stored ancestors and issues no tenant query without refreshTenants'`.
- Caso 21 no tiene test propio: se sostiene por lectura del código (ningún alcance lee `dAncestorTenants`).

### Reglas relacionadas

- **BR-IAM-ACCOUNT-015** — la derivación hermana de `dTenants` y los chequeos de alcance del llamante; esta regla no los toca (`dAncestorTenants` no amplía ningún alcance de escritura).
- **BR-IAM-ACCOUNT-007** — misma puerta (`IAccountLoader.loadById`) y mismo adaptador; el camino por petición nunca recalcula (caso 19).
- **BR-IAM-ACCOUNT-012** — `dAncestorTenants` se une a las columnas derivadas que el cliente no puede escribir (caso 20).
- **BR-TOOLS-TABLE-VIEW-001** — consume `dAncestorTenants` para la visibilidad de las vistas compartidas (vive en `tools/business-rules/table-view.md`).
