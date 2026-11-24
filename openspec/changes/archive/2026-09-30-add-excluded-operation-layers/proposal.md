## Why

`excludedOperations` is all-or-nothing: excluding `create` removes the public surface (REST controller, GraphQL resolver and mutation, `/new` route, New button, create mutation document) AND the internal `@app` create service. A module that must not be created by the client, but is created internally through a `@bridges` port, cannot be declared in YAML today. The three state-machine modules (`tools/state-machine-machine`, `-category`, `-history`) work around it by listing the create files in `excludedFiles` and hand-editing their generated frontend; the next regeneration brings the create surface back (Backlog task T-221).

## What Changes

- `excludedOperations` accepts, next to the plain string, a layer-qualified entry: `{ operation: <op>, layers: [api | app | ui, ...] }`. A plain string keeps its current meaning: every layer the operation has.
- Three layers: `api` (the `@api` controller and resolver files of the operation, and every emission gated by them — barrel entries, the SDL mutation field), `app` (the `@app` handler AND service), `ui` (frontend route, New button, mutation document, detail-config mutation object, resolver options, dialog wiring).
- The loader validates the declaration at load. Every reader resolves the declared list through one pure function into a per-operation set of excluded layers, and nothing derived is stored on the schema. The exclusion helpers answer per layer; the frontend gates ask for `ui`, the path filter decides `api` vs `app` from the path prefix.
- A layer the operation does not have, an unknown layer name, or a malformed entry is a load-time error naming the module, the entry and the supported layers.
- The existing guards (`getRaw` on masked or tenant modules, `upsert` on tenant or `createOnly` modules, the frontend operation-name collision check) keep requiring the FULL exclusion of the operation.
- The official grammar grows a version: `aurora-2.1.json` in the external `aurora-json-schema` repository, with positive and negative fixtures and the catalog entry. Publishing to SchemaStore stays a human step.
- The qualifier is documented in the `catalyst-schema` skill (`types-reference.md`) and its packager mirror.
- The three state-machine YAMLs declare `{ operation: create, layers: [api, ui] }`, drop the create entries from their `excludedFiles`, and are regenerated: their hand edits of the create surface disappear, their create service and handler come back from the generator.
- Every YAML that lists plain strings today generates byte-identical output (AC #4 of T-221).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: the `excludedOperations` grammar gains the layer-qualified entry, its load-time validation and single resolution function, the byte-identical guarantee for plain strings, and the `aurora-2.1` grammar version.
- `backend-module-generator`: a layer-qualified exclusion splits `@api` from `@app` emission; operation-exclusion guards keep demanding full exclusion.
- `frontend-graphql-documents`: the frontend gates of "Frontend emission respects `excludedOperations` end-to-end" read the `ui` layer, and the collision guard keeps filtering only fully excluded operations.
- `create-only-property-semantics`: the `createOnly` ⇒ `upsert` guard is satisfied only by a full exclusion of `upsert`.

## Business rules affected

- `BR-TOOLS-STATE-MACHINE-006` — mantiene. "The client neither creates nor deletes machines or categories" stays true; the change only moves its create half from `excludedFiles` plus hand edits to a declaration the generator honors.
- `BR-TOOLS-STATE-MACHINE-004` — mantiene. The history API keeps exposing reads only; the create service the transitioner port uses stays in `@app`.
- `BR-TOOLS-STATE-MACHINE-005` — mantiene. The registrar port keeps creating machines and categories through the `@app` create service.

## Harness rules applicable

- `HR-CODEGEN-001` COMPLY — the state-machine frontend and backend files are regenerated and their `.origin` pairs reconciled hunk by hunk; no generated file is treated as untouchable.
- `HR-MODULES-001` COMPLY — the create surface is removed by a YAML declaration on the existing module; no parallel module is created.
- `HR-BARRELS-002` COMPLY — the regenerated `@app` and `@api` barrels keep exporting through `index.ts`; the `@bridges` adapters keep importing the create service through the module barrel.
- `HR-BARRELS-004` COMPLY — no new intra-module import shape is introduced; the regeneration keeps each emission site's decided specifier.
- `HR-FLOWS-001` COMPLY — no hand-written protocol flow is added or restructured.
- `HR-PERSISTENCE-001` COMPLY — no write handler's delta computation changes.
- `HR-ACL-001` COMPLY — the create service keeps importing `<Bc>Create<Mod>Input` from `@api/graphql`; no double cast.

## Impact

- CLI source (`packages/cli/src/generator/`): `utils/path-allowed.ts`, `domain/property-filters.ts`, `domain/schema-loader.ts`, `domain/model.ts`, `engine/file-manager.ts`, `engine/code-writer/code-writer.ts`, `handlers/back.handler.ts`, `handlers/front.handler.ts`, the sheets types (`sheets/domain/types.ts`) and the frontend templates that read `create`.
- CLI tests (`packages/cli/test/`): loader, path filter, property filters, frontend gates, routes, backend barrel output, and a back-compat equality test.
- External repository `aurora-json-schema`: new `aurora-2.1.json`, fixtures under `test/aurora-2.1/` and `negative_test/aurora-2.1/`, `catalog.json`.
- Docs: `.claude/skills/catalyst-schema/types-reference.md` and its mirror under `packages/cli/src/templates/monorepo/`.
- Application code (regenerated): `blueprint/tools/state-machine-{machine,category,history}.aurora.yaml`, `backend/src/@api/tools/state-machine-*`, `backend/src/@app/tools/state-machine-*`, `frontend/src/app/domains/admin/apps/tools/`.
- No new dependency, no runtime API change for plain-string YAMLs.
