---
bounded_contexts:
  - iam
  - o-auth
aggregates:
  - iam/account
  - o-auth/application
last_updated: 2026-06-11
keywords:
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
paths:
  - backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
  - backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts
  - cliter/iam/account.aurora.yaml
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
| Estado    | `active`                                                                                                     |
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
