# Tasks — add-hub-oauth-provisioning

Complex change. **TDD is mandatory** for every hand-written-logic task: write the FAILING test
first, see it fail, then implement (red → green → refactor, per
`superpowers:test-driven-development`). Backend runner: `pnpm --filter aurora-back test` — scope it
(`--filter`/path), never the whole suite. Frontend runner: the frontend workspace `test` script.
CLI-generated files (`@aurora-catalyst-generated`) are EXCLUDED from TDD — they are tested at the
`.eta` template level in Framework mode, not over regenerable output.

## 1. Pre-task verification gate (o-auth/client secret)

> NOTE: the briefing assumed the backend `o-auth/client` module was stale with `secret`. It is NOT —
> commit `d5a0b48` already removed it. This group is a VERIFICATION gate, not a regeneration effort.

- [ ] 1.1 Confirm backend `o-auth/client` has no `secret`:
  `grep -rni secret backend/src/@app/o-auth/client backend/src/@api/o-auth/client` returns nothing
  (model, field-schema, all DTOs, `o-auth-client.graphql`).
- [ ] 1.2 Confirm nothing reads `OAuthClient.secret` anywhere (auth compares `OAuthApplication.secret`
  only); grep `@app/o-auth` + `@api/o-auth` for `.secret` and verify all hits are application-scoped.
- [ ] 1.3 Confirm no `oauth_clients.secret` DB column work is pending (back lockfile already
  secret-free); record the gate result in the apply notes. No regeneration of `o-auth/client` needed.

## 2. Schema — applicationId anchor (CLI-generated; NO TDD)

- [ ] 2.1 Edit `blueprint/hub/app.aurora.yaml`: add `applicationId` (`type: id`, `nullable: false`,
  `index: unique`, one-to-one → `o-auth/application`, `field: application`, `avoidConstraint: true`)
  per design D1. No `length` on `id` type; verify index name `hub_app_application_id` < 63 chars.
- [ ] 2.2 `catalyst generate back module --name=hub/app`; reconcile any `.origin`
  (`catalyst origin diff` per file).
- [ ] 2.3 `catalyst generate front module --name=hub/app`; reconcile any `.origin`.
- [ ] 2.4 Verify the new `application_id` column carries a unique index and NO physical FK
  (avoidConstraint) in the generated Sequelize model + migration.

## 3. Cross-BC write port + adapter + bridge (o-auth supplier) — TDD

- [ ] 3.1 (RED) Write `o-auth-application-provisioner.adapter.spec.ts`: failing tests asserting the
  adapter calls `OAuthCreateApplicationHandler` → `OAuthCreateClientHandler` →
  `OAuthCreateApplicationClientService` in order, threads the SAME `transaction` in
  `repositoryOptions` to all three, generates a secret, and returns the bundle
  `{ applicationId, code, secret, redirectUri }`. Mock the three providers as object literals
  (`catalyst-cross-bounded-context-ports` testing section).
- [ ] 3.2 (GREEN) Create the port + token + adapter (mirror `iam-bounded-context-seeder` EXACTLY):
  - `@bridges/o-auth/application/ports/o-auth-application-provisioner.port.ts` —
    `IOAuthApplicationProvisioner.provision(input, options: RepositoryOptions)`; input/result fields
    typed from canonical `@api/graphql` inputs (no `as unknown as`, HR-ACL-001).
  - `@bridges/o-auth/application/ports/o-auth-application-provisioner.token.ts` —
    `OAUTH_APPLICATION_PROVISIONER = Symbol('OAUTH_APPLICATION_PROVISIONER')`.
  - `@bridges/o-auth/application/ports/index.ts` + `@bridges/o-auth/application/index.ts` barrels.
  - `@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts` — orchestrates
    the seeder's 3-step sequence (application → client → pivot), client born with empty
    `scopeOptions`, `authUrl`/lifetimes from env defaults, secret generated backend-side.
- [ ] 3.3 (REFACTOR) Make the secret generator injectable/stubbable for deterministic tests; resolve
  the generation primitive against how `o-auth` compares `OAuthApplication.secret` (Open Question).
- [ ] 3.4 Register + export `OAuthApplicationProvisionerAdapter` in `OAuthModule.providers`/`exports`
  (zero-leak variant, next to `OAuthClientReaderAdapter`). CLI-generated module file edited in place
  (HR-CODEGEN-001) — reconcile `.origin`.
- [ ] 3.5 Add `@bridges/providers/o-auth-application-provisioner.bridge.ts` (`useExisting`) + export
  it in `@bridges/providers/index.ts`; register the bridge entry + token export in
  `@bridges/bridges.module.ts` (mirror the existing five). HR-BRIDGES-001 / HR-PORTS-001 COMPLY.

## 4. Secret generation + URL validation — TDD

- [ ] 4.1 (RED) Failing tests: secret generator returns the expected shape and two calls produce
  distinct secrets (deterministic via stubbed RNG).
- [ ] 4.2 (GREEN) Implement the secret generator used by the adapter.
- [ ] 4.3 (RED) Failing tests: `redirectUri` validator — table of accepted (absolute `http(s)`) and
  rejected (relative, non-`http(s)`, fragment) values.
- [ ] 4.4 (GREEN) Implement backend `redirectUri` validation (the gate, before provisioning).

## 5. HUB create handler — first multi-write transaction — TDD

- [ ] 5.1 (RED) Write `hub-create-app.handler.spec.ts`: failing tests for
  (a) success commits HubApp + provision in ONE transaction and sets `applicationId`;
  (b) a provisioner throw rolls back — HubApp NOT persisted, no orphan o-auth rows;
  (c) rejects a non-absolute `redirectUri`, provisions nothing;
  (d) returns the one-time credential bundle in the response.
  Mock `Sequelize.transaction` to run the callback + capture commit/rollback; inject the port via
  `OAUTH_APPLICATION_PROVISIONER`; provide `EventEmitter2` mock (`@EmitEvent` fires in TestingModule).
  **Test the handler directly, NOT the @Auth-decorated resolver/controller** (Jest+@Auth ESM limit).
- [ ] 5.2 (GREEN) Hand-edit `HubCreateAppHandler.main` (generated file, HR-CODEGEN-001): inject
  `Sequelize` + the port; open `sequelize.transaction`; persist HubApp with
  `repositoryOptions.transaction`; call `provisioner.provision(input, { transaction })`; set
  `applicationId`; surface the credential bundle. Mark the hand-written block as manually maintained.
  Reconcile `.origin`.
- [ ] 5.3 (GREEN) Adjust the create response shape / DTO so the one-time bundle
  (`OAUTH_ISSUER_URL`, `OAUTH_APPLICATION_CODE`, `OAUTH_APPLICATION_SECRET`, `OAUTH_REDIRECT_URI`)
  reaches the transport. Resolve the `OAUTH_ISSUER_URL` config key (Open Question).
- [ ] 5.4 (REFACTOR) Extract/clarify the "transaction originates in handler, travels through the port
  as `repositoryOptions.transaction`" pattern with a comment citing design D3, so the next multi-write
  use case has a template. (Optional) add `@rule` JSDoc citing the new HUB rules once promoted.

## 6. Frontend — redirectUri form field + show-once dialog — TDD

- [ ] 6.1 (RED) Failing test(s) for the credential dialog: renders the `.env` bundle from the create
  response, the copy button copies the full block, the dialog is the only secret surface.
- [ ] 6.2 (GREEN) Add `redirectUri` to the `hub/app` register form (required + absolute-`http(s)`
  validator) per `catalyst-form-composer-auditor`; wire the create mutation result through
  `catalyst-data-layer`. Edit generated front files in place (HR-CODEGEN-001); reconcile `.origin`.
- [ ] 6.3 (GREEN) Implement the show-once credential dialog (`.env` block + copy button), triggered on
  successful registration.
- [ ] 6.4 Run the form-composer AUDIT pass on the modified form (register the change per the skill).

## 7. Integration / smoke

- [x] 7.1 Backend smoke: register a HubApp end-to-end; assert HubApp + OAuthApplication + OAuthClient
  (`AUTHORIZATION_CODE`) + pivot all exist and `applicationId` links them; assert a forced
  mid-sequence failure leaves NO rows (real rollback confirms the transaction threads correctly).
  Also asserts the one-time credential bundle (`code`, `secret`, `redirectUri`) survives
  `@Format` serialization (was `.todo`; fixed in this session by returning a plain object spread
  instead of a runtime-assigned property on the Sequelize model instance).
- [x] 7.2 Confirm the provisioned client has empty `scopeOptions` and `OAuthClient.redirect` equals the
  submitted `redirectUri` (the value BR-OAUTH-AUTHCODE-005 / BR-OAUTH-HUBSESSION-002 read).

## 8. Quality gate, archive, promote

- [x] 8.1 Run `judgment-day` (Complex → blind dual review of the diff in FRESH context, NOT by the
  implementer) → fix confirmed findings → re-judge. Reviewers MUST judge TEST QUALITY (would each test
  fail if the logic broke?), not just presence.
  <!-- APPROVED after 2 rounds (R1: 4 confirmed + 4 valuable suspects fixed; R2: 1 i18n key fixed) -->
- [x] 8.2 Commit (conventional commit, no AI attribution per CLAUDE.md).
  <!-- commit 1e63612 -->
- [x] 8.3 `/opsx:archive` the change.
- [ ] 8.4 `/business-rules:promote` to crystallize the three new HUB rules declared in the proposal
  (`hub/app`: atomic provisioning, single-owner provisioning, secret-shown-once). Fill the bodies +
  exhaustive cases; set state `active`.
