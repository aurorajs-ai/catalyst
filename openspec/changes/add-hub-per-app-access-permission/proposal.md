## Why

Today the HUB dashboard is gated by a single permission, `hub.dashboard.access` (level 1, shipped):
any account that holds it sees **every** registered satellite app. There is no way to grant a user
access to some apps but not others. This change introduces **level 2** of the HUB access model: each
registered satellite app enters the central platform's permission namespace as a first-class
**bounded context**, getting its OWN dynamic IAM permission, and the dashboard shows a user only the
apps whose per-app permission their roles grant. This was the originally-stated intent — "cada app
satélite debería tener su permiso de `[app].access`; si el role del usuario tiene o no ese permiso, se
le mostrará o no esa aplicación en el dashboard".

The permission is named **`<code>.access`** (e.g. `facturacion.access`, `test2.access`) — the SAME
shape the platform convention generates for any bounded context, exactly like `hub.access` gates the
HUB section. The satellite app's `code` becomes the name of a new `IamBoundedContext`, and the
`<code>.access` permission hangs off THAT bounded context — not off the static `hub` BC.

## What Changes

- **Per-app bounded context created at registration**: registering a `HubApp` now also creates an
  `IamBoundedContext` row whose `name` equals the app `code`. This is what "creating a BC" means in
  IAM — the satellite becomes a first-class bounded context in the central's permission namespace. It
  is an additional write inside the **existing atomic provisioning transaction** (the transaction that
  already writes `HubApp` + `OAuthApplication` + `OAuthClient` + pivot).
- **Per-app permission created at registration**: registering a `HubApp` now also creates a dynamic
  IAM permission named `<code>.access`, tied to the NEW per-app `IamBoundedContext` (NOT the hub BC),
  inside the same transaction.
- **Namespace-collision guard (feature-guard)**: registering an app whose `code` collides with an
  existing bounded-context name or permission name (e.g. `hub`, `iam`) MUST FAIL the whole atomic
  registration. Because neither `iam_bounded_context.name` nor `iam_permission.name` carries a
  DB-level unique index today (verified — only `row_id`/`id` are unique), the guard is an EXPLICIT
  pre-write existence check inside the transaction (look the name up; throw an operator-clear error if
  taken). The throw rolls the whole TX back (BR-HUB-APP-001 successor protects atomicity).
- **Auto-attach to the Administrator role at creation**: the new permission is attached to the
  bootstrap Administrator role in the same transaction, so administrators see every app immediately.
  Other roles are granted the permission manually through the existing IAM roles/permissions admin UI
  (no new UI in this change).
- **Per-app BC + permission removed on deprovisioning**: deleting a `HubApp` now also removes its
  dynamic permission and its role attachments (`permission_role` pivot rows, pivot-first) AND the
  app's `IamBoundedContext` row, inside the **existing atomic deprovisioning transaction**.
- **Server-side dashboard filtering**: the dashboard read `hubGetApps` (already gated by
  `hub.dashboard.access` and include-sanitized) additionally filters the returned apps to those whose
  per-app permission is present in the caller's `@CurrentAccount().dPermissions.all`. The permission
  name is derived directly from `HubApp.code` as `${code}.access` — no name-building beyond that. The
  handler receives `@CurrentAccount` threaded through both transports (mirroring how `toggle-favorite`
  / `my-preferences` already receive it). Administrators see all apps because they HOLD all
  permissions — no special-casing.
- **Idempotent migration of pre-existing apps**: a boot seeder pass creates the missing per-app
  `IamBoundedContext` row AND `<code>.access` permission for every `HubApp` registered BEFORE this
  change (and attaches the permission to the Administrator role), so the catalog converges without
  manual intervention. The pass is idempotent (looks up by name, creates only the missing) and
  survives every boot.
- **No change to permission freshness mechanics**: a newly granted per-app permission reaches users
  at their next login or token refresh, thanks to the already-shipped refresh-on-token-issuance. This
  change adds no new freshness work.

**Scope boundary (NOT in this change):** this change gates dashboard **visibility** only. Enforcing
the per-app permission in the OAuth `/authorize` flow (blocking SSO into an app a user cannot see) is
a noted FOLLOW-UP, out of scope here. **Future-alignment rationale:** the same `<code>.access` is the
natural permission for that `/authorize` enforcement AND for whatever the satellite app itself seeds
into its own IAM — which is precisely WHY the convention reuses the platform's standard `<bc>.access`
shape instead of an inventing a hub-prefixed name. The convention pays off later; even though
`/authorize` enforcement stays out of scope here.

## Capabilities

### New Capabilities

- `hub-per-app-access`: the per-app bounded-context + dynamic IAM permission lifecycle — registering
  the app's `code` as an `IamBoundedContext`, the deterministic permission name (`<code>.access`)
  hanging off that BC, creation at registration with admin attachment, the namespace-collision guard,
  removal of both BC row + permission at deprovisioning, idempotent migration of pre-existing apps,
  and the server-side dashboard visibility filter that reads `@CurrentAccount().dPermissions.all`.

### Modified Capabilities

- `hub-oauth-provisioning`: the atomic registration transaction gains THREE IAM writes (the per-app
  `IamBoundedContext` row, the `<code>.access` permission, and the admin role attachment) plus the
  pre-write collision guard, inside the same all-or-nothing transaction (4 → 7 writes).
- `hub-app-deprovisioning`: the atomic deletion transaction gains the removal of the per-app
  permission with its `permission_role` attachments AND the per-app `IamBoundedContext` row, inside
  the same all-or-nothing transaction.
- `hub-dashboard`: the `hubGetApps` read path additionally filters server-side to the apps whose
  per-app permission `${code}.access` is in the caller's `dPermissions.all`; the dashboard read now
  threads `@CurrentAccount`.

## Business rules affected

- **BR-HUB-APP-001** (`hub/app`) — `extiende`. Provisión OAuth atómica al registrar un HubApp. Hoy
  describe cuatro escrituras en una única transacción (`HubApp` + `OAuthApplication` + `OAuthClient` +
  pivot). Esta regla extiende ese invariante con **tres escrituras IAM adicionales** dentro de la
  misma transacción: la creación del `IamBoundedContext` por-app (`name = code`), la creación del
  permiso dinámico `<code>.access` ligado a ese BC, y su attach al rol Administrator — más un **guard
  de colisión de namespace** previo a la escritura (si `code` colisiona con un BC/permiso existente,
  toda la TX falla). La semántica de atomicidad todo-o-nada cambia (ahora cubre tres escrituras IAM
  adicionales y un guard de unicidad de nombre), lo que constituye un cambio semántico → se deroga
  BR-HUB-APP-001 y se crea una regla sucesora con nuevo identificador que describe las siete
  escrituras y el guard (ver `Nuevas`). Se registra como `extiende` a nivel de intención; la
  crystallization en `/business-rules:promote` aplicará la derogación + creación de la sucesora per
  convención #7 del catálogo.
- **BR-HUB-APP-007** (`hub/app`) — `extiende`. Deprovisión OAuth atómica al borrar un HubApp. Hoy la
  transacción de borrado cubre refresh tokens → pivot → client(s) → application → `HubApp`. Esta
  regla extiende ese invariante con la **eliminación del permiso dinámico y sus filas
  `permission_role`** (pivot antes que permiso) Y la **eliminación de la fila `IamBoundedContext`
  por-app** dentro de la misma transacción. Cambio semántico → derogación + sucesora con nuevo
  identificador (ver `Nuevas`).
- **BR-HUB-APP-004** (`hub/app`) — `mantiene`. El dashboard y los endpoints de preferencias siguen
  requiriendo `hub.dashboard.access` (nivel 1). Este cambio NO altera el gate de autorización del
  endpoint; añade un **filtro de visibilidad** server-side POSTERIOR a la autorización. Un usuario
  sigue necesitando `hub.dashboard.access` para llegar a `hubGetApps`; el nuevo filtro solo decide
  qué subconjunto de apps ve. La regla se referencia pero no se toca.
- **BR-HUB-APP-006** (`hub/app`) — `mantiene`. Dueño único bidireccional de la identidad OAuth. Las
  escrituras IAM nuevas (BC, permiso, pivot) viajan por puertos cross-BC en `@bridges/iam/`, por lo
  que `@app/hub` sigue sin importar nada de `@app/iam` directamente; el invariante de dueño único de
  la provisión/deprovisión OAuth no se altera.
- **BR-HUB-APP-008** (`hub/app`) — `mantiene`. Asimetría de borrado. El permiso dinámico y el
  `IamBoundedContext` por-app se hard-deletean con la identidad OAuth; no introducen una nueva
  asimetría — siguen el mismo principio de que las credenciales/grants de seguridad desaparecen
  físicamente mientras el `HubApp` queda como historial del catálogo.

### Nuevas

- BR-HUB-APP en `hub/app` — Por cada app satélite, un `IamBoundedContext` (`name = code`) y un permiso
  dinámico `<code>.access` ligado a ESE BC: nombre determinista, ligado al BC por-app (no al BC
  `hub`), creado al registrar y borrado al deprovisionar. Convención: misma forma `<bc>.access` que
  cualquier BC de la plataforma.
- BR-HUB-APP en `hub/app` — Guard de colisión de namespace: registrar una app cuyo `code` colisione
  con un BC o permiso existente (`hub`, `iam`, …) falla toda la transacción atómica. Como no existe
  índice único de nombre a nivel DB (verificado), el guard es un check de existencia EXPLÍCITO previo
  a la escritura, con error operator-clear; el throw revierte la TX.
- BR-HUB-APP en `hub/app` — Filtro de visibilidad server-side del dashboard: `hubGetApps` devuelve
  solo las apps cuyo `${code}.access` ∈ `@CurrentAccount().dPermissions.all`; el admin las ve todas
  porque las posee todas (sin special-casing).
- BR-HUB-APP en `hub/app` — Migración idempotente de apps pre-existentes: un paso de seeder de boot
  crea el `IamBoundedContext` y el permiso `<code>.access` faltantes para cada `HubApp` previo (y
  attachea el permiso al rol Administrator), sin duplicar ni borrar BCs/permisos dinámicos en
  reconciliaciones de boot posteriores.
- BR-HUB-APP en `hub/app` — Sucesora de BR-HUB-APP-001: provisión atómica con SIETE escrituras
  (`HubApp` + `OAuthApplication` + `OAuthClient` + pivot + `IamBoundedContext` por-app + permiso
  dinámico + attach al rol admin), precedida del guard de colisión, en una única transacción
  todo-o-nada.
- BR-HUB-APP en `hub/app` — Sucesora de BR-HUB-APP-007: deprovisión atómica que además elimina el
  permiso dinámico y sus filas `permission_role` (pivot antes que permiso) Y la fila
  `IamBoundedContext` por-app, en la misma transacción.

## Harness rules applicable

- **HR-BRIDGES-001** (`backend/src/@bridges/**`, blocking) — **COMPLY**. Las nuevas escrituras IAM
  desde `hub` (crear BC, crear permiso, attach/detach al rol, borrar permiso, borrar BC) cruzan el
  límite de BC a través de puertos/adapters en `@bridges/iam/permission/` y
  `@bridges/iam/bounded-context/`. `@app/hub` no importa ningún repositorio ni handler de `@app/iam`
  directamente; inyecta únicamente tokens de puerto. Se reutiliza/extiende la familia
  `iam-permission-seeder` y se EXTIENDE la familia `iam-bounded-context-seeder` existente con un puerto
  hermano de escritura (create/find-by-name/delete-by-name), siguiendo el patrón zero-leak ya
  establecido (verificado: `IIamBoundedContextSeeder.seedAll(items: SeederBoundedContext[], options:
  RepositoryOptions)` es bulk/upsert-only, acepta transacción vía `RepositoryOptions`, NO tiene
  find-by-name ni delete — por lo que el puerto se extiende, no basta tal cual).
- **HR-PORTS-001** (`backend/src/@aurora/**`, blocking) — **COMPLY**. No se introducen dependencias
  cross-layer `@aurora ↔ app` nuevas; el cambio vive en `@app/hub`, `@bridges/`, `@api/hub`. (Sin
  paths bajo `@aurora/**` tocados; declarado COMPLY por completitud, no gobierna.)
- **HR-ACL-001** (`backend/src/@app/**`, `backend/src/@bridges/**`, blocking, content-blocked) —
  **COMPLY**. Los tipos del permiso y del bounded context IAM se importan del tipo canónico upstream
  (`SeederPermission`, `SeederBoundedContext`, `RepositoryOptions` de `@aurorajs.dev/core-back`) o de
  `@api/graphql` (`IamCreatePermissionInput` / `IamCreateBoundedContextInput`); cero `as unknown as`
  double cast. El narrowing de `dPermissions.all` (tipado `any` en el modelo) se hace con una
  assertion localizada en el punto de uso, no con una interface `Raw*` alcanzada por double cast.
- **HR-CODEGEN-001** (`backend/src/@app/**`, `backend/src/@api/**`, `frontend/src/app/**`, blocking) —
  **COMPLY**. Los handlers a editar (`hub-create-app.handler.ts`, `hub-delete-app-by-id.handler.ts`,
  `hub-get-apps.handler.ts`) y los transports de `hubGetApps` llevan el header
  `@aurora-catalyst-generated`; se editan IN SITU (no se crea un módulo paralelo) y la reconciliación
  `.origin` maneja la regeneración. Se preservan los bloques `MANUALLY MAINTAINED` existentes.
- **HR-MODULES-001** (`backend/src/@api/**/*.module.ts`, blocking) — **COMPLY**. No se crea ningún
  shadow module; el seeder de migración se registra como provider de un módulo existente (HubModule /
  HubSeeder), no en un módulo paralelo.
- **HR-MODES-001** (`backend/src/@app/**`, `frontend/src/app/**`, informational) — **COMPLY**. DEV
  MODE: Solution. El fix es targeted al concern del permiso por-app, el BC por-app y el filtro del
  dashboard; no se introducen loops defensivos genéricos ni se propone tocar el generador.
- **HR-BARRELS-001** (`backend/src/@app/**`, `backend/src/@bridges/**`, `backend/src/@api/**`,
  informational) — **COMPLY**. Todos los imports cross-módulo entran por el barrel público
  (`@app/iam/permission`, `@app/iam/bounded-context`, `@bridges/iam/permission/ports`,
  `@bridges/iam/bounded-context/ports`), sin deep-path imports.

## Impact

- **Backend `@app/hub`**:
  - `app/application/create/hub-create-app.handler.ts` — añade la 5ª/6ª/7ª escritura (crear
    `IamBoundedContext` por-app + crear permiso `<code>.access` ligado a él + attach al rol admin)
    y el guard de colisión previo a la escritura, dentro de la transacción existente, vía puertos
    cross-BC.
  - `app/application/delete/hub-delete-app-by-id.handler.ts` — añade la eliminación del permiso + sus
    filas `permission_role` Y la eliminación de la fila `IamBoundedContext` por-app dentro de la
    transacción de deprovisión existente.
  - `app/application/get/hub-get-apps.handler.ts` — recibe `@CurrentAccount`, filtra las apps
    devueltas por `${code}.access` ∈ `dPermissions.all`.
- **Backend `@api/hub`**:
  - `app/resolvers/hub-get-apps.resolver.ts` y `app/controllers/hub-get-apps.controller.ts` — añaden
    `@CurrentAccount()` y lo pasan al handler.
  - `hub.seeder.ts` (o un seeder de migración hermano) — paso idempotente que crea el BC y el permiso
    `<code>.access` faltantes para `HubApp` pre-existentes y attachea el permiso al rol Administrator.
- **Backend `@bridges/iam/permission`**: se extiende la familia de puertos/adapters de permiso IAM
  para cubrir, además del seed bulk-upsert actual, la creación de un permiso individual con attach al
  rol, la búsqueda por nombre, y la eliminación de un permiso con sus filas `permission_role`, todo
  aceptando una `RepositoryOptions` con transacción (zero-leak, supplier-anchored).
- **Backend `@bridges/iam/bounded-context`**: se EXTIENDE la familia de puertos/adapters de bounded
  context IAM (hoy `IIamBoundedContextSeeder.seedAll`, bulk-upsert-only) con un puerto hermano de
  escritura por-fila (`createForApp`/`findIdByName`/`deleteByName`), aceptando transacción.
- **IAM (consumido vía puerto)**: filas nuevas en `bounded_context` (`name = code`), `permission`
  (`<code>.access`) y `permission_role` (attach al rol Administrator); `dPermissions.all` de las
  cuentas refleja el nuevo permiso en el siguiente login/refresh.
- **No tocado**: el frontend del dashboard (el merge cliente ya maneja con gracia apps ausentes — un
  usuario que pierde la visibilidad de una app simplemente deja de recibirla en `hubGetApps`); el
  flujo OAuth `/authorize` (follow-up); el gate `hub.dashboard.access` (nivel 1).
