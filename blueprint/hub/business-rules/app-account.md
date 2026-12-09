---
bounded_contexts:
  - hub
  - iam
aggregates:
  - hub/app-account
  - hub/app
  - iam/account
last_updated: 2026-06-25
keywords:
  - preferencia de launchpad
  - launchpad preference
  - favorito
  - favorite
  - posición 2D
  - 2D position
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
  - saveMyLaunchpadLayout
  - save my launchpad layout
paths:
  - backend/src/@app/hub/app/application/toggle-favorite/**
  - backend/src/@app/hub/app/application/save-my-launchpad-layout/**
  - backend/src/@app/hub/app/application/my-preferences/**
  - backend/src/@app/hub/app-account/**
  - backend/test/hub-app-account-composite-key.e2e-spec.ts
  - frontend/src/app/domains/admin/apps/hub/launchpad/**
---

# Reglas de HubAppAccount (preferencias de launchpad)

> **Glosario**:
>
> - **HubAppAccount**: pivot aggregate `hub/app-account`. Representa la preferencia de launchpad de una `IamAccount` para una `HubApp`. Clave compuesta `appId` + `accountId`.
> - **isFavorite**: booleano en la fila pivot. `true` = la cuenta ha marcado la app como favorita (aparece en el dock de favoritos).
> - **x, y**: enteros smallint nullable en la fila pivot. Almacenan la posición 2D de la app en el grid del launchpad. `null` = sin posición personal asignada; el frontend usa el orden de flujo como fallback. `sort` fue eliminado en el cambio `add-hub-launchpad-personalization`.
> - **lazy upsert**: la fila pivot se crea en la primera interacción de la cuenta con la app (favoritar O guardar layout). No se crea de forma anticipada.
> - **grupo**: las apps se dividen en dos grupos en el launchpad según `isFavorite`: dock de favoritas (1D, `y` = 0) y grid de todas las apps (2D, `x`/`y` libres).

---

## BR-HUB-APP-ACCOUNT-001 — La preferencia pertenece exclusivamente a la cuenta autenticada

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

La fila de preferencia `HubAppAccount` se crea y modifica **exclusivamente para la cuenta identificada por el JWT del request** (`@CurrentAccount()`). El cliente nunca envía un `accountId`; cualquier intento de actuar sobre la preferencia de otra cuenta es estructuralmente imposible porque los handlers de `toggle-favorite`, `save-my-launchpad-layout` y `my-preferences` ignoran cualquier identificador que provenga del payload y solo usan el principal del request.

### Casos exhaustivos

| # | Quien envía el `accountId` | Comportamiento del handler                                        | Resultado                                                  |
| - | -------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- |
| 1 | Nadie — el payload solo lleva `appId` o `items[]` | El handler lee `currentAccount.id` del decorador `@CurrentAccount()` | Fila creada/modificada para la cuenta correcta             |
| 2 | Un cliente malintencionado intenta inyectar `accountId` en el payload | El handler extrae `{ appId }` o `{ items }` del payload, ignora cualquier campo extra | `accountId` ignorado; la escritura usa `currentAccount.id` |
| 3 | `my-preferences` sin ningún input | El handler usa `currentAccount.id` como filtro de lectura         | Devuelve solo las filas de esa cuenta                      |
| 4 | Dos cuentas distintas llaman a `toggle-favorite` con el mismo `appId` | Cada handler usa su propio `currentAccount.id` | Dos filas independientes: cada una es la preferencia de su cuenta |

### Implementa

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:32` — `const accountId = currentAccount.id;` — el `accountId` siempre viene del principal del JWT.
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.ts:136` — `const accountId = currentAccount.id;` — igual en save-my-launchpad-layout (comentario inline cita BR-HUB-APP-ACCOUNT-001).
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.ts:18` — `const accountId = currentAccount.id;` — igual en my-preferences.
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.ts:21` — `{ where: { accountId } }` — el filtro de lectura usa solo el id de la cuenta autenticada.

### Tests

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'uses currentAccount.id (not a client-supplied accountId) for the new row'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'uses the principal accountId for every write, never the foreign accountId in the payload'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'SECURITY/IDOR: writing for two separate principals never mixes their rows'`
- `backend/src/@app/hub/app/application/my-preferences/hub-my-preferences-app.handler.spec.ts:'scopes the query to currentAccount.id so account B never receives account A rows'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1c — two accounts share the same app; their pivot rows are isolated > toggling for account 2 does NOT change account 1\'s row'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — define que la fila se crea de forma perezosa y nunca se duplica.
- **BR-HUB-APP-019** — define la política de autorización de los endpoints de preferencias (`hub.launchpad.access`).

---

## BR-HUB-APP-ACCOUNT-002 — La fila de preferencia se crea de forma perezosa y nunca se duplica

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

La fila pivot `HubAppAccount` para un par (`appId`, `accountId`) se crea **de forma perezosa** en la primera interacción de la cuenta con la app (favoritar o guardar layout). Interacciones posteriores **actualizan la fila existente** (`isFavorite`, `x`, `y`) sin crear duplicados. `toggle-favorite` y `save-my-launchpad-layout` son idempotentes respecto al par (`appId`, `accountId`): mover una app entre grupos actualiza `isFavorite` en la misma fila, nunca duplica. `save-my-launchpad-layout` es un full-replace: cada item del array se upserta de forma independiente; el resultado de enviarlo N veces con el mismo input es idéntico a enviarlo una vez.

### Casos exhaustivos

| # | Estado previo de la fila | Operación                                     | Resultado                                           |
| - | ------------------------ | --------------------------------------------- | --------------------------------------------------- |
| 1 | No existe                | `toggle-favorite(appId)`                      | Se crea la fila con `isFavorite: true`, `x: null`, `y: null` |
| 2 | Existe con `isFavorite: true` | `toggle-favorite(appId)` (segunda llamada) | Se actualiza a `isFavorite: false`; `x`/`y` sin tocar; la fila se mantiene (no se borra) |
| 3 | Existe con `isFavorite: false` | `toggle-favorite(appId)` (tercera llamada) | Se actualiza a `isFavorite: true`; `x`/`y` sin tocar; sigue siendo la misma fila |
| 4 | No existe                | `saveMyLaunchpadLayout([{ appId, isFavorite, x, y }])`  | Se crea la fila con los valores del payload |
| 5 | Existe                   | `saveMyLaunchpadLayout([{ appId, isFavorite, x, y }])`  | Se actualiza `isFavorite`, `x`, `y`; no se crea fila nueva |
| 6 | Existe                   | `toggle-favorite(appId)` repetido N veces     | Alterna `isFavorite` en la misma fila; `COUNT(filas)` = 1 siempre |

### Implementa

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:37-51` — lee la fila con `findByIdService`; si existe, llama `updateByIdService` (flip `isFavorite` solo); si no, llama `createService`. Nunca borra la fila.
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.ts:138-157` — recorre `items`; por cada uno llama `findByIdService`; si existe, `updateByIdService`; si no, `createService`. Nunca duplica (comentario inline cita BR-HUB-APP-ACCOUNT-002).

### Tests

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'creates the pivot row with isFavorite: true when no row exists'`
- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'flips isFavorite from false to true WITHOUT deleting the row'`
- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'flips isFavorite from true to false WITHOUT deleting the row'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'CREATES a preference row when none exists, with the supplied isFavorite, x, y'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'UPDATES an existing row (never creates a duplicate)'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'persists multiple items in order, creating or updating as needed'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > first toggle creates a preference row with isFavorite: true'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > second toggle flips isFavorite to false WITHOUT creating a duplicate row'`
- `backend/test/hub-app-account-composite-key.e2e-spec.ts:'FIX-1a — toggle creates row then flips it in-place (no duplicate) > third toggle flips isFavorite back to true — same row, no extra rows'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** — la idempotencia de la escritura es posible porque el `accountId` siempre proviene del JWT (no del cliente).

---

## BR-HUB-APP-ACCOUNT-003 — Alternar el favorito resetea el `sort` personal al cambiar de grupo

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                        |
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

- `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.ts:47-51` — (histórico) `updateByIdService.main({ appId, accountId, isFavorite: !currentFavorite, sort: null })` — `sort: null` se pasaba siempre en el toggle. El campo `sort` fue eliminado del pivot en el cambio archivado.

### Tests

- (histórico) `backend/src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler.spec.ts:'resets sort to null when flipping isFavorite (app enters the new group at the end)'` — tests eliminados junto con el campo `sort`.

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — el reset de `sort` era un caso particular del update-en-lugar que esta regla define.

### Derogación

Derogada el 2026-06-25 a partir del cambio archivado
`openspec/changes/archive/2026-06-25-add-hub-launchpad-personalization/`.
Razón: el campo `sort` fue eliminado del pivot `hub_app_account` y reemplazado por `x`/`y`. La semántica de esta regla (resetear `sort` al cambiar de grupo) desaparece con el campo. El comportamiento de posicionamiento al mover entre grupos pasa a ser responsabilidad de la llamada `saveMyLaunchpadLayout` que sigue al toggle, que escribe `(x, y)` directamente. No hay regla de reemplazo pendiente: el invariante de "qué posición toma una app al entrar a un grupo nuevo" está implícito en la operación de drag-and-drop del frontend y no constituye un invariante de dominio que deba documentarse en el catálogo.

## Apuntadores hacia hub/app

- La política de autorización de los endpoints de preferencias está en [`app.md`](./app.md) como **BR-HUB-APP-019** (sucesora de BR-HUB-APP-004).
