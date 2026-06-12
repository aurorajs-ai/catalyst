---
bounded_contexts:
  - hub
  - iam
aggregates:
  - hub/app-account
  - hub/app
  - iam/account
last_updated: 2026-06-10
keywords:
  - preferencia de launchpad
  - launchpad preference
  - favorito
  - favorite
  - orden personal
  - personal sort
  - pivot hub-app
  - hub app account
  - HubAppAccount
  - IamAccount
  - currentAccount
  - idempotencia
  - idempotent upsert
  - lazy upsert
  - propietario de preferencia
  - preference ownership
  - reordenamiento
  - reorder input bounds
paths:
  - backend/src/@app/hub/app/application/toggle-favorite/**
  - backend/src/@app/hub/app/application/reorder-apps/**
  - backend/src/@app/hub/app/application/my-preferences/**
  - backend/src/@app/hub/app-account/**
  - backend/test/hub-app-account-composite-key.e2e-spec.ts
  - frontend/src/app/domains/admin/bounded-contexts/hub/app/**
---

# Reglas de HubAppAccount (preferencias de launchpad)

> **Glosario**:
>
> - **HubAppAccount**: pivot aggregate `hub/app-account`. Representa la preferencia de launchpad de una `IamAccount` para una `HubApp`. Clave compuesta `appId` + `accountId`.
> - **isFavorite**: booleano en la fila pivot. `true` = la cuenta ha marcado la app como favorita.
> - **sort**: entero smallint nullable en la fila pivot. Almacena el orden personal de la cuenta dentro de su grupo (favoritos o no favoritos). `null` = la cuenta no ha asignado un orden personal; se usa el `HubApp.sort` global como fallback.
> - **lazy upsert**: la fila pivot se crea en la primera interacción de la cuenta con la app (favoritar O reordenar). No se crea de forma anticipada.
> - **grupo**: las apps se dividen en dos grupos en el launchpad: favoritas y no favoritas. El `sort` es personal dentro de cada grupo.

---

## BR-HUB-APP-ACCOUNT-001 — La preferencia pertenece exclusivamente a la cuenta autenticada

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

La fila de preferencia `HubAppAccount` se crea y modifica **exclusivamente para la cuenta identificada por el JWT del request** (`@CurrentAccount()`). El cliente nunca envía un `accountId`; cualquier intento de actuar sobre la preferencia de otra cuenta es estructuralmente imposible porque los handlers de `toggle-favorite`, `reorder-apps` y `my-preferences` ignoran cualquier identificador que provenga del payload y solo usan el principal del request.

### Casos exhaustivos

| # | Quien envía el `accountId` | Comportamiento del handler                                        | Resultado                                                  |
| - | -------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- |
| 1 | Nadie — el payload solo lleva `appId` o `appIds[]` | El handler lee `currentAccount.id` del decorador `@CurrentAccount()` | Fila creada/modificada para la cuenta correcta             |
| 2 | Un cliente malintencionado intenta inyectar `accountId` en el payload | El handler extrae `{ appId }` o `{ appIds }` del payload, ignora cualquier campo extra | `accountId` ignorado; la escritura usa `currentAccount.id` |
| 3 | `my-preferences` sin ningún input | El handler usa `currentAccount.id` como filtro de lectura         | Devuelve solo las filas de esa cuenta                      |
| 4 | Dos cuentas distintas llaman a `toggle-favorite` con el mismo `appId` | Cada handler usa su propio `currentAccount.id` | Dos filas independientes: cada una es la preferencia de su cuenta |

### Implementa

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:30` — `const accountId = currentAccount.id;` — el `accountId` siempre viene del principal del JWT.
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:39` — `const accountId = currentAccount.id;` — igual en reorder.
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.ts:22` — `const accountId = currentAccount.id;` — igual en my-preferences.
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.ts:25-28` — `{ where: { accountId } }` — el filtro de lectura usa solo el id de la cuenta autenticada.

### Tests

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'uses currentAccount.id (not a client-supplied accountId) for the new row'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'always uses currentAccount.id as accountId — never a foreign accountId'`
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.spec.ts:'scopes the query to currentAccount.id so account B never receives account A rows'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1c — two accounts share the same app; their pivot rows are isolated > toggling for account 2 does NOT change account 1\'s row'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — define que la fila se crea de forma perezosa y nunca se duplica.
- **BR-HUB-APP-ACCOUNT-003** — define que alternar el grupo resetea el `sort` personal.
- **BR-HUB-APP-004** — define la política de autorización de los endpoints de preferencias (`hub.launchpad.access`).

---

## BR-HUB-APP-ACCOUNT-002 — La fila de preferencia se crea de forma perezosa y nunca se duplica

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

La fila pivot `HubAppAccount` para un par (`appId`, `accountId`) se crea **de forma perezosa** en la primera interacción de la cuenta con la app (favoritar o reordenar). Interacciones posteriores **actualizan la fila existente** (`isFavorite`, `sort`) sin crear duplicados. `toggle-favorite` y `reorder-apps` son idempotentes respecto al par (`appId`, `accountId`): el resultado de llamarlos N veces con el mismo input es el mismo que llamarlos una vez.

### Casos exhaustivos

| # | Estado previo de la fila | Operación                                     | Resultado                                           |
| - | ------------------------ | --------------------------------------------- | --------------------------------------------------- |
| 1 | No existe                | `toggle-favorite(appId)`                      | Se crea la fila con `isFavorite: true`, `sort: null` |
| 2 | Existe con `isFavorite: true` | `toggle-favorite(appId)` (segunda llamada) | Se actualiza a `isFavorite: false`; la fila se mantiene (no se borra) |
| 3 | Existe con `isFavorite: false` | `toggle-favorite(appId)` (tercera llamada) | Se actualiza a `isFavorite: true`; sigue siendo la misma fila |
| 4 | No existe                | `reorder-apps([appId, ...])`                  | Se crea la fila con `sort = índice del appId en la lista`, `isFavorite: false` |
| 5 | Existe                   | `reorder-apps([appId, ...])`                  | Se actualiza el `sort`; `isFavorite` se preserva; no se crea fila nueva |
| 6 | Existe                   | `toggle-favorite(appId)` repetido N veces     | Alterna `isFavorite` en la misma fila; `COUNT(filas)` = 1 siempre |

### Implementa

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:33-52` — lee la fila con `findByIdService`; si existe, llama `updateByIdService` (flip); si no, llama `createService`. Nunca borra la fila.
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:62-80` — recorre `appIds`; por cada uno llama `findByIdService`; si existe, `updateByIdService`; si no, `createService`. Nunca duplica.

### Tests

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'creates the pivot row with isFavorite: true when no row exists'`
- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'flips isFavorite from false to true WITHOUT deleting the row'`
- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'flips isFavorite from true to false WITHOUT deleting the row'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'creates a pivot row with sort=index for an app that has no existing row'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'updates the sort on an existing row instead of creating a duplicate'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > first toggle creates a preference row with isFavorite: true'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > second toggle flips isFavorite to false WITHOUT creating a duplicate row'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > third toggle flips isFavorite back to true — same row, no extra rows'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1b — reorder updates correct rows, leaves other rows unchanged > reorder updates sort for APP_ID_A (index 0) without touching APP_ID_B'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** — la idempotencia de la escritura es posible porque el `accountId` siempre proviene del JWT (no del cliente).
- **BR-HUB-APP-ACCOUNT-003** — toggle resetea el `sort` al cambiar de grupo; este reset es parte del comportamiento de update de la misma fila.

---

## BR-HUB-APP-ACCOUNT-003 — Alternar el favorito resetea el `sort` personal al cambiar de grupo

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `informational`                                                                                    |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

Cuando `toggle-favorite` mueve una app de un grupo a otro (favoritas ↔ no favoritas), el campo `sort` de la fila pivot se resetea a `null`. Esto coloca la app al final del nuevo grupo usando el fallback `HubApp.sort` global, evitando que el orden asignado en el grupo anterior contamine la posición en el nuevo grupo. La fila en sí no se borra — solo se actualiza `isFavorite` y `sort` se pone a `null`.

### Casos exhaustivos

| # | Estado previo (`isFavorite`, `sort`) | Operación          | Estado posterior (`isFavorite`, `sort`)         | Posición visual en el launchpad           |
| - | ------------------------------------ | ------------------ | ----------------------------------------------- | ----------------------------------------- |
| 1 | `false`, `null` (sin preferencia)    | `toggle-favorite`  | `true`, `null`                                  | Al final del grupo de favoritas (fallback global `HubApp.sort`) |
| 2 | `true`, `2` (favorita, orden 3°)     | `toggle-favorite`  | `false`, `null`                                 | Al final del grupo de no favoritas (fallback global `HubApp.sort`) |
| 3 | `false`, `5` (no favorita, orden 6°) | `toggle-favorite`  | `true`, `null`                                  | Al final del grupo de favoritas (fallback global `HubApp.sort`) |
| 4 | `true`, `null`                       | `toggle-favorite`  | `false`, `null`                                 | Al final del grupo de no favoritas (sin cambio en `sort`) |
| 5 | `false`, `3`                         | `reorder-apps([..., appId, ...])` | `false`, `índice en la lista` | Orden dictado por la nueva lista; `isFavorite` preservado |

### Implementa

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:47-51` — `updateByIdService.main({ appId, accountId, isFavorite: !currentFavorite, sort: null })` — `sort: null` se pasa siempre en el toggle.

### Tests

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'resets sort to null when flipping isFavorite (app enters the new group at the end)'`
- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'resets sort to null when flipping from false to true'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — el reset de `sort` es un caso particular del update-en-lugar que esta regla define.

## Apuntadores hacia hub/app

- La política de autorización de los endpoints de preferencias está en [`app.md`](./app.md) como **BR-HUB-APP-004**.
- La regla de bounds del input de `reorder-apps` está en [`app.md`](./app.md) como **BR-HUB-APP-005**.
