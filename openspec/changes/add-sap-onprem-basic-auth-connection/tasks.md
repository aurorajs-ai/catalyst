<!--
TDD IS ACTIVE for this change (Medium tier, hand-written code). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test first, see it fail, THEN the implementation.
Test runner (scope it, do NOT run the whole suite):
  pnpm --filter aurora-back test -- <file under test>
Gates (fresh context, before commit/PR):
  - /security-review — REQUIRED: this change adds a new SOPS secret (SAP_CONNECTION_PASSWORD).
  - /code-review — Medium-tier verification gate (one pass).
-->

## 1. Refactor the SapConnectionPort contract (header-level)

- [x] 1.1 [TEST] Update the consumers' tests FIRST to the new port surface (red): in `sap-client.ts` spec and `sap-public-cloud.adapter.spec.ts`, replace `getToken()`/`invalidateToken()` mocks/expectations with `getAuthorizationHeader()`/`invalidate()`. See the failing tests fail before any impl.
- [x] 1.2 Refactor `backend/src/@app/sap-integration/infrastructure/ports/sap-connection.port.ts`: `getToken()` → `getAuthorizationHeader(): Promise<string>`, `invalidateToken()` → `invalidate(): Promise<void>`, keep `getBaseUrl(): string`. (HR-PORTS-001 COMPLY — intra-BC port stays under `infrastructure/ports/`.)

## 2. Adapt the Public Cloud adapter to the new port

- [x] 2.1 [TEST] Extend `sap-public-cloud.adapter.spec.ts` (red→green): assert `getAuthorizationHeader()` returns `Bearer <cached-token>` and `invalidate()` clears the cached token; keep the existing token-cache/refresh/bootstrap assertions.
- [x] 2.2 Adapt `backend/src/@app/sap-integration/infrastructure/adapters/sap-public-cloud.adapter.ts`: rename `getToken`→`getAuthorizationHeader` (return `Bearer ${token}`) and `invalidateToken`→`invalidate`. Preserve cache, TTL floor, refresh, and inert/fail-fast bootstrap.

## 3. Update SapClient to consume the header from the port

- [x] 3.1 [TEST] Update `sap-client.ts` spec (red→green): assert the request `Authorization` header equals `port.getAuthorizationHeader()` and that the 401 retry calls `invalidate()`; assert NO hardcoded `Bearer` in the client.
- [x] 3.2 Update `backend/src/@app/sap-integration/infrastructure/services/sap-client.ts`: replace `getToken()` + `headers: { Authorization: \`Bearer ${token}\` }` with `headers: { Authorization: await this.connectionPort.getAuthorizationHeader() }`; replace the 401-path `invalidateToken()` call with `invalidate()`.

## 4. New SapOnPremiseAdapter (basic auth)

- [x] 4.1 [TEST] Create `sap-on-premise.adapter.spec.ts` FIRST (red): `getAuthorizationHeader()` returns `Basic base64(user:password)`; `invalidate()` is a no-op; inert when all on-prem vars absent (warn, no crash); fail-fast on partial config; no token cache.
- [x] 4.2 [IMPL] Create `backend/src/@app/sap-integration/infrastructure/adapters/sap-on-premise.adapter.ts` implementing the refactored port: reads `SAP_CONNECTION_USERNAME`/`SAP_CONNECTION_PASSWORD` (SOPS outbound secret, never bcrypt, never logged), `getBaseUrl()` from `SAP_CONNECTION_BASE_URL`, `invalidate()` no-op, same inert/fail-fast `onModuleInit` policy as Public Cloud (required vars: USERNAME, PASSWORD, BASE_URL).
- [x] 4.3 Export the new adapter from `backend/src/@app/sap-integration/infrastructure/adapters/index.ts` (and re-export through the `@app/sap-integration` infrastructure barrels as needed).

## 5. Adapter selection wiring (SAP_CONNECTION_TYPE)

- [x] 5.1 Register both adapters as providers and add the factory provider binding `SAP_CONNECTION_PORT` by `SAP_CONNECTION_TYPE` (`on-premise` → `SapOnPremiseAdapter`, default `public-cloud` → `SapPublicCloudAdapter`) in the generated `backend/src/@api/sap-integration/sap-integration.module.ts` via barrel-and-spread. Update the "MANUALLY MAINTAINED — re-apply after regen" header comment to list the factory + on-prem adapter. (HR-MODULES-001 COMPLY.)
- [x] 5.2 Verify wiring with a NestJS bootstrap smoke (TestingModule): `SAP_CONNECTION_TYPE=on-premise` resolves the on-prem adapter; unset resolves the Public Cloud adapter.

## 6. Config / secrets documentation

- [x] 6.1 Document `SAP_CONNECTION_TYPE`, `SAP_CONNECTION_USERNAME`, `SAP_CONNECTION_PASSWORD` in `blueprint/sap-integration/CONTEXT.md` (USERNAME/PASSWORD are outbound secrets → SOPS-encrypted, never bcrypt); note that `SAP_CONNECTION_BASE_URL` is shared and its value follows the selected `SAP_CONNECTION_TYPE`.
- [ ] 6.2 Add the new secret keys to the SOPS-encrypted env config (encrypted, not committed in plaintext). — **OPERATOR ACTION**: requires the age key (harness blocks writing `.env`); run `sops backend/.env` and paste the on-premise block from CONTEXT.md.

## 7. On-premise OData service/path verification (non-blocking)

- [ ] 7.1 Confirm against the customer S/4 on-premise `$metadata` whether the BusinessPartner OData service is `API_BUSINESS_PARTNER`, `API_BUSINESS_PARTNER_SRV`, or other, and the classic path `/sap/opu/odata/sap/<SERVICE>/<EntitySet>(...)`. — **OPERATOR ACTION** (needs live S/4): current `fetchSpec` (business-partner-projector.adapter.ts:117) emits `service: 'API_BUSINESS_PARTNER'`, `entitySet: 'A_BusinessPartner'`, `odataVersion: 'v2'`, expand `to_BusinessPartnerAddress`/`to_BusinessPartnerRole` (Public-Cloud shape). Confirm whether on-prem matches.
- [ ] 7.2 If it differs, adjust `BusinessPartnerProjector.fetchSpec` (and/or `SAP_CONNECTION_BASE_URL`); evaluate the sub-decision of making the service name configurable per connection. This does NOT block the adapter. — **DEFERRED until 7.1 confirmed**: not changed blindly without the real `$metadata`.

## 8. Verification gates (fresh context, before commit/PR)

- [x] 8.1 Run `/security-review` in fresh context — new SOPS secret (`SAP_CONNECTION_PASSWORD`) on the secret-handling surface; fix confirmed findings (no plaintext secret in logs/errors, correct SOPS handling). — VERDICT CLEAN.
- [x] 8.2 Run `/code-review` in fresh context (Medium gate) — judge correctness AND test quality (each new test must FAIL if its logic breaks); fix confirmed findings. — 1 real warning (selection spec re-implemented the factory) FIXED (real factory provider extracted + spec resolves the production binding); re-verified 34/34 green.
