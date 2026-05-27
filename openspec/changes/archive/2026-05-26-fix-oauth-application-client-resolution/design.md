## Context

Phase 2 shipped `OAuthCreateTokenPasswordService` and `OAuthCreateTokenRefreshService`. Both perform client authentication as step 1:

```ts
const client = await this.tryFindClient(payload.clientId);   // findClientById(UUID)
if (!client || !safeStringCompare(client.secret, payload.clientSecret)) {
  throw new InvalidClientError();
}
```

`payload.clientId` comes from the `Authorization: Basic` header. The frontend sends `environment.oAuth.applicationCode = 'aurora'`. The service interprets `'aurora'` as an `OAuthClient.id` (UUID PK), the lookup never matches, and the flow dies with `InvalidClientError`.

The model already separates the two concepts:

| Entity | Public? | Key field | Role |
| --- | --- | --- | --- |
| `OAuthApplication` | yes | `code` (varchar 64, unique) — "Used as the client_id in OAuth flows" | WHO authenticates; carries `secret`, `isMaster` |
| `OAuthClient` | no | `id` (UUID) | Technical configuration: `grantType`, `redirect`, `accessTokenLifetimeSeconds`, etc. |
| `OAuthApplicationClient` | — | (`applicationId`, `clientId`) | M2M pivot — an application has N clients (one per grant type / environment) |

So the correct client authentication is a two-phase resolution: authenticate the **application** by `code` + `secret`, then resolve the technical **client** for the flow's grant type via the M2M relation.

## Goals / Non-Goals

**Goals:**
- Authenticate the OAuth client by `OAuthApplication.code` + `OAuthApplication.secret` (RFC 6749 §2.2/§2.3.1 — the application code IS the public client_id).
- Resolve the technical `OAuthClient` for the flow's grant type via the existing M2M pivot, and use its `id` for downstream FKs (`OAuthAccessToken.clientId`, `OAuthCredential.clientId`).
- Keep both flow services' public input/output types unchanged (only internals shift).
- Share the resolution logic between the password and refresh services — no duplication.

**Non-Goals:**
- Removing the now-vestigial `OAuthClient.secret` column (Phase-3 schema cleanup; deletion would be a separate change touching the YAML + migration).
- PKCE / Authorization Code Grant for SPAs (Phase 3).
- Per-client scope enforcement, redirect-URI validation, or client `isActive`/`isRevoked` gating beyond what Phase 2 already does (those are separate hardening items).
- Changing the wire format — the `Authorization: Basic` header and its `oAuthParseBasicAuth` decoding are untouched.

## Decisions

### Decision 1: `OAuthApplication.code` is the public client_id

The Basic Auth `clientId` is matched against `OAuthApplication.code`, not `OAuthClient.id`. This aligns three sources that currently disagree: RFC 6749 §2.2 ("client_id is a unique string"), the YAML description ("Used as the client_id in OAuth flows"), and every mainstream IdP (readable codes, not UUIDs). The implementation is the only thing that was wrong.

### Decision 2: Single query — application by code, clients eager-loaded (LEFT JOIN)

Use the existing `OAuthFindApplicationService.main(queryStatement)` (no new `ByCode` handler — the generic `find` + `QueryStatement` is the established Aurora pattern, see `IamFindUserByUsernamePasswordService`):

```ts
const application = await this.findApplication.main({
  where: { code: clientId },
  include: [{ association: 'clients' }],   // LEFT JOIN — bring ALL linked clients
});
```

The clients are eager-loaded (NOT filtered in the SQL `include`) so that "application not found" and "application found but no client for this grant" remain distinguishable — they map to DIFFERENT RFC 6749 §5.2 error codes (see Decision 4). Grant filtering happens in memory after the secret check.

**Alternative considered:** filter `include: [{ association: 'clients', where: { grantType } }]` (INNER JOIN). Rejected — collapses "no app" and "app without this grant" into one `null`, losing the §5.2 distinction, and would let the grant filter run BEFORE the secret is validated (wrong order — never branch on client config before authenticating).

### Decision 3: Order — authenticate the application, THEN resolve the client

```
1. find application by code       → null  ⇒ InvalidClientError (invalid_client)
2. safeStringCompare(app.secret)  → false ⇒ InvalidClientError (invalid_client)
3. pick client where grantType=X  → none  ⇒ UnauthorizedClientError (unauthorized_client)
4. proceed with client.id as the technical client
```

Authentication (steps 1–2) precedes authorization (step 3). Branching on client configuration before verifying the secret would leak which applications have which grants to an unauthenticated caller.

### Decision 4: New domain error `UnauthorizedClientError` for "app authenticated but no client for this grant"

RFC 6749 §5.2 defines a distinct code for this exact case: `unauthorized_client` — "The authenticated client is not authorized to use this authorization grant type." Add `UnauthorizedClientError` to `flows/domain/errors/` (same shape as the existing `InvalidClientError`, mapping to HTTP 400 `{ error: 'unauthorized_client' }`).

**Alternative considered:** reuse `InvalidClientError`. Rejected — it conflates authentication failure (bad secret) with authorization failure (valid app, wrong grant). The RFC separates them precisely because an integrator debugging "why is my token request failing" needs to know whether their secret is wrong or their app simply isn't wired for password grant. The extra error file is cheap and follows the existing pattern.

### Decision 5: The grant type IS the selector — exactly one client, no heuristic; N>1 is a hard server error

`OAuthClient.grantType` is a single-valued enum (NOT an array), so the natural invariant is **(application, grantType) → exactly one client**. The grant type is itself the explicit selector; there is nothing to "pick" or disambiguate:

```
clients for (application, grantType):
  0    → UnauthorizedClientError  (unauthorized_client — RFC 6749 §5.2)
  1    → use it
  N>1  → InternalServerErrorException + Logger.error
         ("application <code> has N clients for grant <X>: ambiguous configuration")
```

The N>1 case is NOT a client error (`invalid_client`/`unauthorized_client` are 4xx — the caller did nothing wrong) — it is a **server-side misconfiguration**: an operator linked two clients of the same grant type to one application, which has no defined semantics. The resolver MUST NOT guess. It throws a 500 and logs loudly so the operator sees and fixes the config. Masking it with an `isMaster`/`rowId` heuristic would hide the bug and make token issuance silently depend on row insertion order.

**Alternative considered:** prefer `isMaster`, else first by `rowId`, log a warning. Rejected — selecting a client by heuristic is exactly the implicit "magic" this change exists to remove. The grant type is the explicit selector; if it does not resolve to exactly one client, the configuration is wrong and must surface, not degrade.

**Alternative considered:** prevent the bad state at write time (uniqueness guard on `OAuthApplicationClient` so an application cannot link two clients of the same grant). Cleaner long-term, but touches the `application-client` aggregate (out of this change's scope). Tracked as a follow-up; the runtime hard-fail here is the defensive floor regardless.

### Decision 6: Shared helper `resolveApplicationAndClient` in `@app/o-auth/shared/functions/`

Both services need identical resolution. Extract:

```ts
// o-auth-resolve-application-client.function.ts  (pure orchestration, takes the two
// find-services + the grant as args; NOT a NestJS provider — a function the services call)
export async function oAuthResolveApplicationClient(deps, args): Promise<{ client; }> { … }
```

Co-located with `o-auth-parse-basic-auth.function.ts` (the convention established earlier this session, mirroring `@app/iam/shared/functions/`). Keeps the password and refresh services thin and guarantees the two transports cannot drift in how they authenticate.

**Alternative considered:** a NestJS `@Injectable()` service. Rejected — the logic is a pure composition over two already-injected repositories; a function that receives them as parameters avoids a third provider in the DI graph and keeps the unit tests trivial (no `TestingModule` needed for the helper itself).

### Decision 7: Downstream FKs unchanged — resolved `OAuthClient.id` flows through

`OAuthAccessToken.clientId` and `OAuthCredential.clientId` continue to receive the resolved technical `OAuthClient.id` UUID. The audit trail still records WHICH client configuration issued the token. Nothing downstream of step 4 changes.

## Risks / Trade-offs

- **[Risk] Application code enumeration.** Step 1 (app not found) and step 2 (secret mismatch) both throw `InvalidClientError`, but they may differ in timing (step 2 runs a `safeStringCompare`, step 1 does not). Client IDs are public by design in OAuth 2.0 (§2.2), so code enumeration is low-severity — but to be safe, the helper performs a dummy `safeStringCompare` against a constant when the application is not found, equalizing the path. Documented, not a hard guarantee.
- **[Trade-off] Vestigial `OAuthClient.secret`.** The column stays, no longer read for auth. A reader might wonder why it exists. Mitigation: a code comment + a design note flagging it for Phase-3 removal. Deleting it now would drag in a YAML change + migration outside this change's scope.
- **[Risk] Seed complexity increases.** The operator must now seed an `OAuthApplication` + an `OAuthApplicationClient` pivot row, not just one `OAuthClient`. Mitigation: the smoke checklist documents the exact rows; this is the correct model anyway, and the pivot is how every real multi-client application is configured.
- **[Trade-off] LEFT JOIN loads all clients of an application.** For an application with many clients this fetches rows we then filter in memory. In practice applications have a handful of clients (one per grant type); the N is tiny. Not worth a second round-trip or a filtered query that would break the §5.2 error distinction (Decision 2).
