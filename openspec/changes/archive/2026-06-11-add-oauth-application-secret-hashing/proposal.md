## Why

`OAuthApplication.secret` is the `client_secret` of every satellite app AND of the central bootstrap app ("aurora"). Today it is declared `type: varchar`, which means it is stored **as the literal value sent on the wire**: the satellite plaintext, or — for the bootstrap app — a pre-computed bcrypt hash that is used AS the literal password ("the password IS the hash" smell). The value is readable verbatim through any o-auth admin read path, and authentication compares it with a literal timing-safe string compare (`oAuthSafeStringCompare`).

This is a systemic secret-exposure gap. A leaked database read, an admin who can list applications, or a backup dump exposes every usable `client_secret` in the platform. The fix is to apply the convention the platform already uses for `IamUser.password`: declare the field `type: 'password'` so it is bcrypt-hashed on write (via `@ApplySchema`), masked on read (via `@Format`), and verified by `bcrypt.compare` instead of a literal match. The hub-side containment already shipped in a prior change (`hubGetApps` strips includes; the hub read fragment carries no secret); this change closes the systemic layer underneath it.

## What Changes

- **BREAKING (storage + auth mechanism):** `blueprint/o-auth/application.aurora.yaml` — change the `secret` field from `type: varchar` to `type: password`. After this, the password type handler bcrypt-hashes the value on write through any handler decorated with `@ApplySchema(OAuthApplicationFieldSchema)`, and masks it to `undefined` on read through `@Format`.
- Regenerate the `o-auth/application` backend module so `o-auth-application.field-schema.ts` carries `{ name: 'secret', type: 'password', ... }`. Reconcile any `.origin` produced (the module's generated files have no hand edits today; the field-schema regen is mechanical).
- **BREAKING (verification path):** `o-auth-authenticate-application.function.ts` — replace the literal `oAuthSafeStringCompare(application.secret, args.clientSecret)` with `bcrypt.compare(presented_plaintext, stored_hash)`, mirroring `IamFindUserByUsernamePasswordService`. This function runs for EVERY grant (password, authorization_code, refresh) — the blast radius is all logins.
- **BREAKING (bootstrap seeder):** `o-auth-bootstrap.seeder.ts` — seed the bootstrap app with a **plaintext** secret (the type handler hashes it on write via the create handler's `@ApplySchema`), and change the drift-reconcile check from a literal `!==` to a `bcrypt.compare` so a second boot does not re-write (and double-hash) the secret. The pre-computed bcrypt-hash constant `BOOTSTRAP_OAUTH_APP_SECRET` is replaced by a plaintext constant / env value.
- **BREAKING (frontend):** the ~6 `frontend/src/environments/environment*.ts` files carry the bcrypt hash as `oAuth.applicationSecret`; replace it with the plaintext secret the frontend will present on the password grant.
- **Migration of existing rows:** an on-boot detect-and-hash step in the seeder hashes any bootstrap-app secret still stored unhashed (bcrypt-prefix detection), and satellite apps stored as plaintext are addressed by a documented re-registration / hash-existing strategy (see design).
- Update the H1 provisioning adapter's stale comment that asserts the secret "must NOT be bcrypt-hashed — the storage type is 'varchar'", and confirm the one-time credential bundle still returns the PLAINTEXT generated before persist.
- Update the affected specs (`oauth-token-issuance`, `hub-oauth-provisioning`) and tests (seeder spec, provisioning/deprovisioning e2e, plus a new boot→login→reboot idempotency e2e).

## Capabilities

### New Capabilities

- `oauth-application-secret-hashing`: the storage, write-time hashing, read-time masking, and verification contract for `OAuthApplication.secret` — bcrypt hash at rest, masked on every read path, verified by `bcrypt.compare` for every grant, seeded idempotently (no double-hash on reboot), with a documented migration for pre-existing rows and a guard against masked-overwrite on admin update.

### Modified Capabilities

- `oauth-token-issuance`: the client-authentication step that precedes token issuance now verifies the application secret with `bcrypt.compare` against a stored hash instead of a literal timing-safe string compare. Every grant flows through this step, so the requirement that governs "authenticate the confidential client" changes at the spec level.
- `hub-oauth-provisioning`: the provisioning sequence still returns the one-time plaintext `secret` in the credential bundle, but the persisted `OAuthApplication.secret` is now the bcrypt hash of that plaintext (the create handler's `@ApplySchema` hashes on write). The requirement that the satellite can later authenticate with the bundle secret is preserved, but the at-rest representation changes.

## Business rules affected

- **BR-HUB-APP-003** (`hub/app`) — `mantiene`. The "secret generated in backend, exposed exactly once" invariant is REINFORCED, not changed: the one-time plaintext delivery in the credential bundle is unchanged; only the at-rest representation moves from plaintext to bcrypt hash. The semantics of the rule (one-time delivery, no read path returns the secret) hold verbatim and are strengthened by read-time masking.
- **BR-HUB-APP-001** (`hub/app`) — `mantiene`. The atomic 4-write provisioning transaction is untouched; the create handler that hashes the secret is the same handler the transaction already calls.
- **BR-HUB-APP-006** (`hub/app`) — `mantiene`. Bidirectional single-owner of satellite OAuth identity is untouched.
- **BR-OAUTH-AUTHCODE-001 / 002 / 003 / 004 / 005** (`o-auth/authorization-code`) — `mantiene`. None of these rules concern the application-secret comparison mechanism; the authorization-code single-use, expiration, binding, PKCE, and open-redirect invariants are independent of whether the client secret is compared literally or via bcrypt. They are referenced because the authorization-code grant flows through the modified `oAuthAuthenticateApplication`, but their stated semantics do not change.

### Nuevas

- BR-OAUTH-APPLICATION en `o-auth/application` — El `secret` de `OAuthApplication` se persiste hasheado (bcrypt) y nunca se devuelve legible: se compara con `bcrypt.compare` en autenticación, se enmascara en toda ruta de lectura, y el reseed es idempotente (no re-hashea en arranques sucesivos).

## Harness rules applicable

- **HR-CODEGEN-001** (`blocking`) — COMPLY. The change edits the YAML and regenerates the module; the generated `o-auth-application.field-schema.ts` and the two `@aurora-catalyst-generated` handlers are edited/regenerated in place, with `.origin` reconciliation if any conflict appears. No shadow module, no parallel barrel.
- **HR-FLOWS-001** (`blocking`) — COMPLY. The authentication function lives in `@app/o-auth/shared/functions/` (a shared helper consumed by the existing token flows), not a new flow; no `<flow>.module.ts` is added and no dispatch is duplicated across transports.
- **HR-BRIDGES-001** (`blocking`) — COMPLY. The provisioner adapter under `@bridges/o-auth/application/adapters/` is only touched to update a stale comment and to confirm the bundle returns plaintext; the zero-leak cross-BC registration is unchanged.
- **HR-ACL-001** (`blocking`, content-blocked) — COMPLY. No `as unknown as` double cast is introduced; `OAuthApplication` from `@api/graphql` remains the canonical type. `bcrypt.compare` operates on the `secret` string field of that type with no fake-ACL narrowing.
- **HR-MODES-001** (`informational`) — COMPLY. Solution mode: the change applies the EXISTING `type: 'password'` convention to one more field and edits generated files directly; it does not propose generator changes.
- **HR-BARRELS-001** (`informational`) — COMPLY. No new barrels; existing index exports are untouched.

## Impact

- **Schema:** `blueprint/o-auth/application.aurora.yaml` (`secret` type change).
- **Backend (generated, regenerated):** `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts`; the create/update application handlers already carry `@ApplySchema` (no signature change, behavior changes via the new field type).
- **Backend (hand-written):** `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts` (literal compare → `bcrypt.compare`); the now-unused `o-auth-safe-string-compare.function.ts` stays for PKCE (`o-auth-verify-pkce-s256.ts`) which still needs constant-time compare — NOT removed.
- **Backend (seeder):** `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts` (plaintext seed, bcrypt drift-check, on-boot migration of unhashed rows) and its spec.
- **Backend (bridge):** `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.ts` (comment), `o-auth-application-provisioner.adapter.ts` (comment + confirm bundle plaintext).
- **Frontend:** `frontend/src/environments/environment.ts`, `.local.ts`, `.dev.ts`, `.qa.ts`, `.prod.ts` (`oAuth.applicationSecret` hash → plaintext). `environment.type.ts` is the interface — unchanged.
- **Tests:** `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts`, `backend/test/hub-app-provisioning.e2e-spec.ts`, `backend/test/hub-app-deprovisioning.e2e-spec.ts`, plus a new boot→password-grant→reboot idempotency e2e (the crown jewel proving login still works after the migration and survives a second boot).
- **Dependencies:** `bcrypt` (already a backend dependency, used by `IamFindUserByUsernamePasswordService` and the upstream password type handler). No new packages.
- **Existing data:** dev/deployed DBs hold plaintext or hash-literal secrets; without migration those apps fail `bcrypt.compare` and break login. The migration design must address this (see design.md).
