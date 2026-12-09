## 0. Gate

- [x] 0.1 Present design.md D2 (Architectural Artifact Gate for the `rest`/`graphql` split) to the owner and record the explicit approval in T-287 before any change under `packages/cli/`; verify the approval comment exists on the task (T-287 acceptance criterion 9)

## 1. Measure before changing meaning

- [x] 1.1 List every YAML in `blueprint/` that excludes `create`, `updateById`, `deleteById`, `find`, `findById`, `get` or `paginate` as a plain string, and for each one record who consumes its `@app` handler and service (`@bridges`, seeders, other handlers); verify by attaching the table to T-287's notes
- [x] 1.2 For each `o-auth` and `iam` operation in design.md's Appendix that is dead on both transports, record whether its `@app` handler or service is used inside the backend, to choose between the plain string and `[rest, graphql, ui]` (design D5); verify by attaching the table to T-287's notes

## 2. Generator: grammar (test-first)

- [x] 2.1 Write failing loader tests: `rest` and `graphql` accepted; `api` resolves to both; `api` with `rest` resolves to the union; an unknown layer fails at load naming the five layers; verify they fail with `pnpm cli:test`
- [x] 2.2 Add `rest` and `graphql` to the layer declaration in `excluded-operations.ts`, resolve `api` as their shorthand, and update `getSupportedLayers`, the validation messages and `isExcludedFromLayer`/`isExcludedFromEveryLayer`; verify 2.1 passes with `pnpm cli:test`
- [x] 2.3 Write failing path-table tests: `layerOfPattern` maps `controllers` and `dto` to `rest`, `resolvers` to `graphql`, `@app` to `app`; `find`, `findById`, `get`, `paginate`, `updateById`, `deleteById` have their four artifact paths; `create` includes its DTO under `rest`; verify they fail
- [x] 2.4 Extend `OPERATIONS_PATTERN_PATHS` and `layerOfPattern` in `path-allowed.ts`; verify 2.3 passes with `pnpm cli:test`
- [x] 2.5 Check the schema-loader guards that reason about "every layer" (`createOnly`/`upsert`, the tenant `constraint` guard, the operation-name collision guard) against the new layers, with a failing test for each guard whose answer changes; verify with `pnpm cli:test`

## 3. Generator: templates (test-first)

- [x] 3.1 Write failing template tests: the backend SDL omits a query or mutation field when its `graphql` layer is excluded and keeps it when only `rest` is; the `@api` index drops only the controller for `rest` and only the resolver for `graphql`; a module with every operation excluded emits an index with empty arrays; verify they fail
- [x] 3.2 Make the backend templates pass 3.1 (SDL, `@api` index, controller and resolver emission); verify with `pnpm cli:test`
- [x] 3.3 Write failing tests for the frontend documents template: an excluded read (`paginate`, `get`, `findById`, `find`) emits neither its document nor its type imports; excluding only `graphql` keeps the document (the `ui` layer decides); verify they fail
- [x] 3.4 Add the four reads to `FRONTEND_GATED_OPERATIONS` and gate them in `__module_name__.graphql.ts.eta` and in any other frontend template that reads them (list, detail config, resolvers); verify 3.3 passes with `pnpm cli:test`
- [x] 3.5 Add a byte-identity test: a fixture YAML with `layers: [api, ui]` and plain strings of unchanged operations generates the same output as before the change; verify with `pnpm cli:test`
- [x] 3.6 Run the whole CLI suite and the CLI build; verify `pnpm cli:test` and `pnpm cli:build` pass

## 4. Plain-string migration across `blueprint/`

- [x] 4.1 Move every YAML from task 1.1 whose `@app` artifact is used to the layer-qualified form that keeps `app`; and resolve the REST DTO coupling the path table now exposes (the upsert controller imports the `updateById` DTO, the createBatch controller the `create` DTO): measured on 2026-10-18, `sap-integration/sap-event-log` and `sap-integration/sap-sync-error` exclude `updateById` while keeping the upsert controller, so each YAML declares either the upsert `rest` exclusion or an `updateById` entry that keeps `rest`; verify by regenerating those modules and checking that no `@app` handler or service in use disappears (backend type check passes)
- [x] 4.2 Remove the `excludedFiles` entries that only covered the path-table gaps (the 23 YAMLs measured in T-154, among them `blueprint/automation/rules-engine-rule.aurora.yaml`); verify the regeneration emits none of those files and leaves no `.origin` unreconciled

## 5. o-auth and iam declarations and regeneration

- [x] 5.1 Declare in the `blueprint/o-auth/*.aurora.yaml` files, per design D5, the retirement of every REST CRUD route and every dead GraphQL operation of the Appendix, including the `application-client` pivot inside `application.aurora.yaml`; remove `o-auth-credential.graphql` and the other gap-only entries from `credential.aurora.yaml`'s `excludedFiles`; verify the YAMLs load with the CLI
- [x] 5.2 Declare the same in the `blueprint/iam/*.aurora.yaml` files, including the `role-account` pivot in `role.aurora.yaml` and the `tenant-account` pivot in `tenant.aurora.yaml`, keeping the public `forgot-password` and `reset-password` routes and every self-service operation; verify the YAMLs load with the CLI
- [x] 5.3 Regenerate every affected backend module with `--force`; reconcile each `.origin` one file at a time by relevance (catalyst-cli skill); revert the bounded-context seed, navigation and icon files unless the change owns the hunk; verify `catalyst origin list` is empty
- [x] 5.4 Delete the backend files of each operation and layer that tasks 5.1 and 5.2 newly exclude (controllers, resolvers, DTOs, handlers and services, with their specs), derived from the YAML diff and never from "every file the regeneration does not emit" (design D6, HR-CODEGEN-001); verify no import of a deleted file remains (backend type check passes)
- [x] 5.5 Delete the hand-written `o-auth-create-impersonate-token.controller.ts` and its spec, and remove the controller from the `flows` barrel's controllers array (HR-FLOWS-001); verify the GraphQL `oAuthCreateImpersonateToken` tests still pass with `pnpm --filter aurora-back test src/@api/o-auth/flows/`
- [x] 5.6 Regenerate `backend/src/@api/graphql.ts`; verify the credential `@app` layer and repository still type-check against the regenerated `OAuthCredential` and `OAuthCreateCredentialInput`
- [x] 5.7 Regenerate every affected frontend module; delete the documents and configs the regeneration no longer emits, and fix the hand-written references (widgets, resolvers) to retired operations; verify the frontend `graphql-codegen` passes and `aurora.types.ts` regenerates
- [x] 5.8 Remove or move the backend acceptance tests that call retired operations; move the client-credentials e2e protected call from `POST /api/iam/tags/get` to the GraphQL `iamPaginateTags`; move the `IamUser` masked-field guard test from `iamGetUsers` to the `account.user` relation; verify the scoped acceptance suites of `o-auth` and `iam` pass
- [x] 5.9 Add `statusCode` to the HTTP exception bodies of the managed-record lock and the `iam/account` create and update-by-id validations (design D10), with unit assertions on `statusCode` and the self-service e2e asserting the GraphQL `409` and its translation; verify `pnpm --filter aurora-back test src/@app/iam/` and the `iam` acceptance suite pass

## 6. Grammar outside the generator

- [x] 6.1 Add `rest` and `graphql` to the layer enum and descriptions of `aurora-json-schema/aurora-2.0.json`, with a valid fixture and a negative fixture; verify the schema repository's tests pass
- [x] 6.2 Document the five layers in `.claude/skills/catalyst-schema/types-reference.md` and its CLI mirror (byte-identical), point `cli-first-workflow.md` of the handler-composer skill and its mirror to it, and add an entry to `packages/cli/CHANGELOG.md` marking the plain-string change as breaking; verify the two mirrors are identical with `diff -q`
- [x] 6.3 Add the layer-qualified form to the guide `exclude-generated-apis.md` (en and es) in `aurora-catalyst-docs`; verify the docs build passes

## 7. Verification

- [x] 7.1 Boot the backend from the worktree; verify it starts, schema introspection contains none of the retired fields of the Appendix, and the OAuth protocol routes, `iam/user/forgot-password` and `iam/user/reset-password` answer
- [x] 7.2 Run the frontend build; verify it passes
- [x] 7.3 Run Prettier and the barrels lint on the diff; verify both pass
- [x] 7.4 SPEC CONFORMITY: a read-only verifier in fresh context walks every requirement and scenario of the change's delta specs and classifies each as implemented, partial or missing with file:line and the covering test; any partial or missing item returns to implementation before 7.5
- [x] 7.5 Run `/security-review` over the change's diff in fresh context, not by the implementer; fix every confirmed finding before 7.6
- [x] 7.6 Run `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` over the `packages/` part of the diff, in fresh context; fix verified findings

## 8. After archive

- [x] 8.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-OAUTH-CREDENTIAL-003, BR-OAUTH-CREDENTIAL-004, BR-IAM-USER-002, BR-IAM-USER-005, BR-IAM-USER-009, BR-IAM-ACCOUNT-002, BR-IAM-ACCOUNT-003, BR-IAM-ACCOUNT-008 and BR-IAM-TENANT-001 and create their successors, and update the «Implementa» lines of BR-OAUTH-CREDENTIAL-001 and BR-IAM-ROLE-003; verify `pnpm br:validate` passes (BR-AUTOMATION-RULES-ENGINE-007, BR-IAM-ACCOUNT-004 and BR-IAM-ACCOUNT-006 were also found to cite retired code and were derogated with successors in the same pass)
- [x] 8.2 Archive T-284 and T-258 on the board once T-287 is in `main`; verify both are under `.backlog/completed/` or archived
