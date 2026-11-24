## Why

The HUB dashboard is the post-login landing for every authenticated user, but the user has no way to
personalize it: all apps render in the same admin-defined `sort` order, and a user with many
registered apps cannot surface the few they use daily nor arrange them to their own liking. The HUB's
own roadmap (`blueprint/hub/CONTEXT.md` → "Future Considerations" #1) already names this gap: a per-user
pivot `IamAccount <-> HubApp` so each user can mark favorite apps.

This change goes one step further than "mark a favorite": the pivot becomes a **per-user dashboard
preference**. A user can mark favorites AND reorder both favorites and non-favorites via drag & drop,
and that ordering is saved per user. Each user keeps their own personal arrangement; the admin-defined
`HubApp.sort` remains only as the fallback ordering for apps the user has not personalized.

This change also fixes an inherited authorization bug. Today every HUB endpoint — including the
dashboard's own `hubGetApps` query — is protected with `@Auth('hub.app.*')`, a permission only the
Administrator role holds. A regular authenticated user opening their own landing dashboard gets a
403. Favorites are a per-user feature for ANY authenticated user, so the read path must open to bare
authentication.

This is milestone H2 of the HUB bounded context (H0 registry+dashboard and H1 atomic OAuth
provisioning are archived; H3 KPIs comes later).

## What Changes

- **New pivot aggregate `hub/app-account`** declared INLINE in `blueprint/hub/app.aurora.yaml` as a
  `many-to-many` relationship field (`accounts`) from `HubApp` to `IamAccount`, with a `pivot:` block.
  The pivot is now a **per-user dashboard preference**, not a bare "row exists = favorite". Its fields:
  composite PK `appId` + `accountId`, plus `isFavorite: boolean (nullable: false, defaultValue: false)`
  and `sort: smallint (nullable: true)` — the account's PERSONAL ordering within its group. The row is
  created LAZILY on first interaction (starring OR dragging); `avoidConstraint: true` because
  `IamAccount` lives in another bounded context. The CLI generates the `hub/app-account` module
  (backend `@api`/`@app` + frontend), mirroring the `OAuthApplicationClient` declaration shape. The
  generated pivot CRUD endpoints stay admin-gated (their default `hub.app-account.*` permissions) and
  are NOT the public preferences API.
- **`HubApp.sort` (global, admin) is unchanged and stays as the FALLBACK ordering** for apps the user
  has no preference row for.
- **Preferences API = three server-side endpoints declared as `additionalApis` on `hub/app`**, each a
  hand-written handler that reads the principal via `@CurrentAccount()` — the client NEVER sends an
  `accountId`:
  - `toggle-favorite` (mutation, input: `appId` only) — stars an app if not favorited, unstars it
    otherwise. Upserts the preference row lazily (`isFavorite` flipped; `sort` left as-is or null).
  - `reorder-apps` (mutation, input: ordered `appId[]`) — persists the user's personal order. Reads
    `@CurrentAccount()` server-side and lazily upserts a preference row per `appId` with its new `sort`
    (the index in the received list). The client still NEVER sends `accountId`.
  - `my-preferences` (query, no input) — returns the current account's preference rows
    (`appId` + `isFavorite` + `sort`). Renamed from `my-favorites`: it now returns the full personal
    preference, not just favorited ids.
- **Authorization fix**: the `toggle-favorite` mutation, the `reorder-apps` mutation, the
  `my-preferences` query, AND the dashboard's generated `hubGetApps` resolver/controller switch to
  **bare `@Auth()`** (any authenticated user, no permission argument — the `IamMeAccountResolver`
  pattern). Admin CRUD on `hub/app` (create/update/delete) and on the pivot KEEPS its existing
  permission gates.
- **Dashboard UX**: a star control on each `HubAppCardComponent` (presentational: `isFavorite` input +
  `favoriteToggle` output, events-only per the project's relationship-component convention) and
  **drag & drop reordering** of both groups via Angular CDK `DragDrop` (`@angular/cdk` is already a
  dependency — pinned at `21.0.0` in `frontend/package.json`, brought in by Spartan; no new dependency
  is added). The effective grid order is: favorites first (in the user's personal `pivot.sort` order),
  then non-favorites (in the user's personal `pivot.sort` order, falling back to the global
  `HubApp.sort` ascending nulls-last for apps without a preference row). Each group is independently
  reorderable. The dashboard fetches apps + my-preferences in parallel and merges them client-side,
  with optimistic toggle AND optimistic reorder that both revert on error.

## Capabilities

### New Capabilities

- `hub-app-favorites`: Per-user dashboard preferences over registered satellite apps — the
  `hub/app-account` pivot (favorite flag + personal sort), the three `@CurrentAccount()`-scoped
  endpoints (`toggle-favorite`, `reorder-apps`, `my-preferences`), and the dashboard star control +
  drag & drop reordering + favorites-first / personal-order ordering. This is the end-to-end
  favorites-and-ordering behavior across backend and frontend.

### Modified Capabilities

- `hub-dashboard`: The dashboard gains the per-user preferences layer — a star on each card, drag &
  drop reordering of both groups (per-user order), a favorites-first ordering with personal sort and
  global `HubApp.sort` fallback, and the read path (`hubGetApps`) opening to bare `@Auth()` so any
  authenticated user can load their own landing (fixes the 403 inherited from `@Auth('hub.app.get')`).

## Business rules affected

- `BR-HUB-APP-001` — **mantiene**. Atomic OAuth provisioning at registration. Favorites never touch
  the create-app/provisioning path; this rule is untouched and only referenced for completeness.
- `BR-HUB-APP-002` — **mantiene**. The HUB create-app remains the single owner of satellite OAuth
  provisioning; favorites add no second provisioning route.
- `BR-HUB-APP-003` — **mantiene**. The one-time secret behavior is in the registration flow only;
  favorites do not issue or expose secrets.
- `BR-OAUTH-*` (AUTHCODE, HUBSESSION) — not referenced. Favorites are a HUB dashboard concern and do
  not participate in any OAuth flow, so no o-auth rule is touched.

### Nuevas

- `BR-HUB-APP-ACCOUNT` en `hub/app-account` — La preferencia de dashboard (favorito y orden personal) pertenece a la cuenta autenticada; el cliente nunca envía `accountId` (el principal del JWT es la cuenta). Una cuenta jamás puede leer ni modificar la preferencia de otra. (Generaliza el candidato original "el favorito pertenece a la cuenta autenticada" de favorito a preferencia.)
- `BR-HUB-APP-ACCOUNT` en `hub/app-account` — `toggle-favorite` y `reorder-apps` son idempotentes por par (`appId`, `accountId`): la fila de preferencia se crea de forma perezosa (lazy upsert) en la primera interacción y no se duplica nunca; alternar el favorito o reordenar muta la fila existente.
- `BR-HUB-APP` en `hub/app` — El dashboard del HUB (lectura de apps y preferencias de usuario) es accesible a cualquier cuenta autenticada con `@Auth()` sin permiso; el CRUD administrativo conserva sus permisos `hub.app.*`.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The dashboard read path lives in CLI-generated files
  (`hub-get-apps.resolver.ts` / `.controller.ts`). The `@Auth('hub.app.get')` → `@Auth()` edit is made
  DIRECTLY in the generated files; `.origin` reconciles on the next regen. No shadow file is created
  to dodge the generated header.
- `HR-MODULES-001` (blocking) — **COMPLY**. No shadow module. The `hub/app-account` pivot module and
  the `additionalApis` scaffolds are CLI-generated and registered through the generated
  `@api/hub/hub.module.ts` via the standard barrel-and-spread; no parallel `hub.module.ts` is added.
- `HR-FLOWS-001` (blocking) — **COMPLY (not applicable as a flow)**. `toggle-favorite`,
  `reorder-apps`, and `my-preferences` are `additionalApis` on an existing aggregate (`hub/app`),
  scaffolded by the CLI — not hand-written protocol flows. They are single-transport application
  endpoints with one handler each, so the composite-handler / barrel-and-spread flow convention does
  not apply; there is no cross-transport dispatch to centralize.
- `HR-ACL-001` (blocking, content-blocked) — **COMPLY**. Handlers and resolvers import the canonical
  `HubApp` / `IamAccount` types from `@api/graphql` and `@aurorajs.dev/core-back`; no `as unknown as`
  double cast is used.
- `HR-MODES-001` (informational) — **COMPLY**. Each backend touch is targeted to the affected concern:
  the bare-`@Auth()` fix is a precise edit on the affected resolvers/controllers; preferences logic is
  scoped to the three new handlers and the pivot. No defensive generalization beyond the requirement.
- `HR-BARRELS-001` (informational) — **COMPLY**. Frontend and backend imports go through module
  barrels (`@app/hub/app`, `@aurora`, the module `index.ts`), not deep paths.
- `HR-BRIDGES-001` / `HR-PORTS-001` (blocking) — **not applicable**. The pivot references `IamAccount`
  with `avoidConstraint: true` (no physical FK, no NestJS import of the IAM module) and reads the
  account from the request principal via `@CurrentAccount()`. No new cross-BC service call and no
  `@aurora ↔ @app` cross-layer dependency are introduced, so no `@bridges/` port/adapter is added and
  neither rule governs a touched path.

## Impact

- **Schema**: `blueprint/hub/app.aurora.yaml` gains the `accounts` many-to-many field with the inline
  `pivot:` block (composite PK + `isFavorite` + `sort`) and three `additionalApis` entries
  (`hub/app/toggle-favorite`, `hub/app/reorder-apps`, `hub/app/my-preferences`).
- **Backend (generated by CLI, then refined)**: new `hub/app-account` module under `@api/hub/**` and
  `@app/hub/**`; three `additionalApis` scaffolds on `hub/app` (resolver + controller + handler each);
  the generated `@api/hub/hub.module.ts` re-registered for the new pivot. The `hubGetApps`
  resolver/controller `@Auth(...)` is edited to bare `@Auth()`.
- **Backend (hand-written)**: `toggle-favorite`, `reorder-apps`, and `my-preferences` handler bodies
  (read `@CurrentAccount()`, query/lazily-upsert the pivot). New permission/i18n strings only where the
  admin pivot CRUD needs them.
- **Frontend**: `HubAppCardComponent` gains `isFavorite` input + `favoriteToggle` output and a star
  control; `hub-dashboard.component.ts` fetches apps + preferences in parallel, merges, renders the
  effective ordering, and adds CDK drag & drop (`cdkDropList` per group + `cdkDrag` per card) with
  optimistic reorder; `hub-dashboard.helpers.ts` gains an ordering helper (favorites first → personal
  pivot `sort` → global `HubApp.sort` fallback nulls-last) and the existing `sortAppsBySort` evolves to
  serve as the fallback comparator within each group; new data-access wiring (`toggleFavorite`,
  `reorderApps` mutations + `myPreferences` query) and `hub` i18n strings.
- **APIs**: GraphQL `hubToggleFavoriteApp` and `hubReorderApps` (mutations) and `hubMyPreferences`
  (query) + their REST counterparts; `hubGetApps` becomes callable by any authenticated user.
- **Tests**: TDD-first for the three handlers (the `reorder-apps` lazy-upsert + only-own-account
  logic included), the ordering helper, the card star, and the dashboard merge + reorder.
- **Branch**: `feat/hub-app-favorites`, stacked on H1's branch.
