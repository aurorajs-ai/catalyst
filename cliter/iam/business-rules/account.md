---
bounded_contexts:
  - iam
  - o-auth
aggregates:
  - iam/account
  - o-auth/application
last_updated: 2026-09-12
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
  - dTenants
  - readonly-property-semantics
  - sanitizeRecord
  - contrato público de escritura
  - public write contract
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

---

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

