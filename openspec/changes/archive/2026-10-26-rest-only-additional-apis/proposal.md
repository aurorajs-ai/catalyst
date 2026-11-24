## Why

An `additionalApis` entry in `*.aurora.yaml` always produces every surface it can: a REST controller, a GraphQL resolver and its SDL field, an `@app` handler and a frontend GraphQL document. There is no declarative way to say "this endpoint is REST only". Backlog task **T-317** closes that gap, and doing so **unblocks T-280**, which needs a REST-only PDF download endpoint.

The gap already costs every regeneration of `iam/user`: its `forgot-password` and `reset-password` endpoints are REST only (BR-IAM-USER-007 case 10, BR-IAM-USER-008), achieved today by excluding the two resolver files through `excludedFiles` and by hand-trimming the module SDL and the frontend document. Each regen re-proposes the trimmed GraphQL surface as `.origin` hunks that someone has to reject by hand.

## What Changes

- **JSON schema (`aurora-json-schema`, `aurora-2.0.json`)**: the `layers` array of the qualified `excludedOperations` item is extracted into a reusable `layersDefinition`; `excludedOperations[].layers` references it, and a new optional key `excludedLayers` on `additionalApisDefinition` references it too. Backward-compatible, so the same file is republished in place on SchemaStore. Positive and negative fixtures are added.
- **Generator (`packages/cli`)**: `additionalApis[].excludedLayers` is honoured at every emission site, resolved through the same layer vocabulary and `api` → `rest` + `graphql` expansion that `excludedOperations` already uses:
  - `rest` removes the REST controller and its `@api` barrel entry and module registration;
  - `graphql` removes the resolver, its `@api` barrel entry and registration, and the SDL query or mutation field;
  - `app` removes the `@app` handler and its `@app` barrel entries;
  - `ui` removes the frontend GraphQL document and takes the entry out of the frontend operation-name collision guard.
- An unknown layer, an empty list or a non-list value in `excludedLayers` fails at schema load, before anything is written, with an error naming the module and the entry.
- The YAML declares, the generator never infers: excluding `graphql` does not imply `ui`, excluding `app` does not drop the controller, and an incoherent combination is generated as declared. `excludedFiles` keeps working unchanged alongside.
- **Migration**: `blueprint/iam/user.aurora.yaml` declares `excludedLayers: [graphql, ui]` on `forgot-password` and `reset-password` and drops the two resolver lines from `excludedFiles`; a regeneration then proposes no GraphQL hunk for `iam/user`.
- **Documentation**: the `catalyst-handler-composer` reference `additional-apis-workflow.md` (and its packager mirror) stops claiming "exactly three files" and "no GraphQL schema fragment", and gains a REST-only section; `catalyst-schema/types-reference.md` documents `excludedLayers`; the docs site guide `exclude-generated-apis.md` (en + es) covers it.
- **Out of scope**: the T-280 endpoint itself; the custom SDL shapes of `hub/app` and `dashboard/layout`, which keep their resolvers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: the `additionalApis` grammar gains `excludedLayers`, its load-time validation, and its entry in the official `aurora-2.0.json` grammar.
- `backend-module-generator`: the additional-API controller, resolver, handler, `@api`/`@app` barrels and SDL fields are emitted per declared layer.
- `frontend-graphql-documents`: the additional-API GraphQL documents and the operation-name collision guard honour the `ui` layer.
- `catalyst-handler-composer-skill`: the `additional-apis-workflow.md` reference describes the real emitted surface and the REST-only declaration.

## Business rules affected

- BR-IAM-USER-007 — mantiene: the forgot-password flow stays REST only (case 10); the change only moves that guarantee from hand edits to a YAML declaration.
- BR-IAM-USER-008 — mantiene: the reset-password flow stays REST only; same move from hand edits to declaration.

No new rules: the change is generator behaviour, not a business invariant.

## Harness rules applicable

- HR-CODEGEN-001 COMPLY — the regenerated `iam/user` files stay editable and are reconciled through `.origin`; the change removes a recurring `.origin` hunk instead of adding a parallel mechanism.
- HR-MODULES-001 COMPLY — the generated `@api/iam/user` module is edited in place by regeneration; no shadow module or barrel is introduced.
- HR-FLOWS-001 COMPLY — the forgot/reset-password flows keep their existing barrel-and-spread wiring; only their unused GraphQL surface stops being generated.
- HR-BARRELS-001, HR-BARRELS-002, HR-BARRELS-003, HR-BARRELS-004, HR-BARRELS-005 COMPLY — the generated `@api`/`@app` module barrels keep their shape and are only filtered by layer; no deep-path import and no adapter export is added.
- HR-MODES-001 COMPLY — the frontend `iam/user` document only loses operations the YAML declares absent; nothing is built ahead of a need.

The packager mirror under `packages/cli/src/templates/**` is regenerated with `scripts/packager/publish.mjs`, never hand-edited; `scripts/packager/**` itself is not touched, so HR-ARTIFACTS-001 does not govern this change.

## Impact

- `aurora-json-schema` repository: `aurora-2.0.json`, `test/aurora-2.0/`, `negative_test/aurora-2.0/`; a SchemaStore in-place update the owner publishes.
- `packages/cli/src/generator/domain/` (`excluded-operations.ts`, `model.ts`, `schema-loader.ts`, `property-filters.ts`), `generator/handlers/back.handler.ts`, `generator/handlers/front.handler.ts`, `generator/engine/file-manager.ts`, `sheets/domain/types.ts`, and the templates `@api/__module_name__/index.ts.eta`, `@app/__module_name__/index.ts.eta`, the module SDL `.graphql.eta` and the frontend `__module_name__.graphql.ts.eta`.
- `blueprint/iam/user.aurora.yaml` and its regenerated `backend/src/@api/iam/user/**`, `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts`, their locks and the packager mirror.
- Skills: `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md` and its mirror, `.claude/skills/catalyst-schema/types-reference.md`, followed by `catalyst-update-skill-registry`.
- Docs site `aurora-catalyst-docs`: `src/content/docs/{en,es}/guides/backend/exclude-generated-apis.md`.
- No breaking change: a YAML without `excludedLayers` generates byte-identical output.
