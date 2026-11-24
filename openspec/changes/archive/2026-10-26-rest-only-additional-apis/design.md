## Context

See `proposal.md` (Why) for the motivation. The facts that shape the approach, measured in this worktree:

- `packages/cli/src/generator/domain/excluded-operations.ts` already owns the layer vocabulary for `excludedOperations`: `EXCLUDED_LAYER`, the private `DECLARED_LAYERS` (declared order, used in errors) and `LAYER_EXPANSION` (`api` → `rest` + `graphql`), plus `entryError` for load-time messages. `layerOfPattern` in `generator/utils/path-allowed.ts` classifies an `@api` folder as `rest` (`controllers`, `dto`) or `graphql` (`resolvers`) and anything under `@app` as `app`.
- An additional API is modelled as `AdditionalApi { httpMethod, path, resolverType }` (`generator/domain/model.ts:291-295`) and `AuroraAdditionalApi` (`sheets/domain/types.ts:96-103`). The loader (`schema-loader.ts:714`) defaults the list and validates `excludedOperations` with `resolveExcludedOperations`; there is no runtime JSON-schema validation, so every new key is validated by hand there.
- Emission sites of an additional API:
  - files: `back.handler.ts:786-837` walks `additional-@api` (controller + resolver) and `additional-@app` (handler) per entry; the write-time filter is `isFilePathAllowed` in `file-manager.ts:203,235`;
  - barrels: `@api/__module_name__/index.ts.eta` (controllers and resolvers: imports, exports, module arrays) and `@app/__module_name__/index.ts.eta` (handler), each gated today only by `isAllowPath` on `excludedFiles`;
  - SDL: the module `.graphql.eta` (`emitsQuery`/`emitsMutation` and the two `# additionalApis` blocks), fed by `getAdditionalApiQueries/Mutations` and `hasAdditionalApi*` in `property-filters.ts:927-947`;
  - frontend: `__module_name__.graphql.ts.eta` (documents and type imports), fed by the same four filters;
  - collision guard: `front.handler.ts:848-889`, which CALLS the same two `get*` filters so it checks exactly what the template emits.
- `iam/user` reaches REST-only today through `excludedFiles` on the two resolvers plus a hand-trimmed SDL and frontend document, which the generator re-proposes as `.origin` hunks on each regen.

## Goals / Non-Goals

**Goals:**

- One layer vocabulary and one `api` expansion, read by both `excludedOperations` and `additionalApis[].excludedLayers`.
- Every emission site of an additional API decides through one resolved form, so no two sites can disagree.
- A YAML without `excludedLayers` generates byte-identical output.

**Non-Goals:**

- Adding `additionalProperties: false` to `additionalApisDefinition` in the JSON schema: it would invalidate existing YAMLs with stray keys, a backward-incompatible change no incident asks for.
- Coherence checks between layers (for example warning on `[graphql]` without `ui`): the golden rule forbids inferring or guarding; inconsistent declarations fail visibly at the consumer's type check and build.
- The T-280 endpoint, and the custom SDL shapes of `hub/app` and `dashboard/layout`.

## Decisions

### D1 — The additional-API resolver lives beside the operation resolver

`excluded-operations.ts` gains two exports:

- `resolveAdditionalApiExcludedLayers(api, moduleLabel): ResolvedExcludedLayer[]` — validates `api.excludedLayers` (absent → `[]`; otherwise a non-empty list of strings from `DECLARED_LAYERS`) and expands it through `LAYER_EXPANSION`, returning the canonical `LAYER_ORDER` subset. Errors follow `entryError`'s style: `YAML schema error in "<bc>/<module>": additionalApis entry "<path>" <reason>`, listing the valid layers for an unknown name.
- `isAdditionalApiExcludedFromLayer(api, layer: ExcludedLayer): boolean` — resolves and asks the same "every expanded layer is excluded" question as `isExcludedFromLayer`.

Alternative rejected: a second vocabulary module for additional APIs. `DECLARED_LAYERS` and `LAYER_EXPANSION` are private constants of this module; a copy elsewhere is exactly the drift the existing requirement ("one pure function, nothing derived stored") forbids. The "layer the operation lacks" check (`getSupportedLayers`) does not apply: every additional API has all four layers.

### D2 — Validation at load, nothing stored

`addDefaults` in `schema-loader.ts` calls `resolveAdditionalApiExcludedLayers` for each entry right after `resolveExcludedOperations`, so a malformed declaration aborts before any file is written. The resolved list is not stored on the schema; every reader resolves from the declared value, as `excludedOperations` does. `AdditionalApi` and `AuroraAdditionalApi` gain `excludedLayers?: ExcludedLayer[]`; `stripDefaults` needs nothing (an absent optional key stays absent, so load → save round-trips are unchanged).

### D3 — The four additional-API filters take a mandatory layer

`getAdditionalApiQueries(apis, layer)`, `getAdditionalApiMutations(apis, layer)`, `hasAdditionalApiQueries(apis, layer)` and `hasAdditionalApiMutations(apis, layer)` filter out entries excluded from `layer`. The SDL template passes `'graphql'`; the frontend document template and the collision guard pass `'ui'`. The parameter is REQUIRED, with no default: adding it makes the type checker (and the Eta render, which calls with too few arguments) flag every caller at the change, instead of a default silently keeping the old behaviour at a forgotten site. Because the guard already calls these same filters, it stays aligned with the template by construction.

Alternative rejected: filtering inside each template. That repeats the rule at four sites and breaks the guard/template alignment the guard's comment pins.

### D4 — One write-time gate for the files

`isFilePathAllowed` is the existing write-time decision for every generated file. When the walk renders an additional API (`options.currentAdditionalApi` set), the file manager also skips a file whose layer is excluded for that entry. The layer of the target path is derived by the same folder rule `layerOfPattern` uses (`controllers` → `rest`, `resolvers` → `graphql`, under `@app` → `app`); that rule is extracted into one helper both callers use, so the classification exists once. The `[EXCLUDED]` verbose log covers these skips too.

Alternative considered: split `generateAdditionalApiFiles` into per-layer walks (skip the `additional-@app` walk when `app` is excluded, and walk `controllers`/`resolvers` separately). Rejected because it requires re-rooting the `additional-@api` template walk and moves the decision away from the single write-time gate every other exclusion already uses.

### D5 — Barrels gate on the layer AND on `excludedFiles`

In `@api/__module_name__/index.ts.eta` every additional-API controller site (import, export, module array) adds `!it.filters.isAdditionalApiExcludedFromLayer(additionalApi, 'rest')` in front of the existing `isAllowPath`; every resolver site does the same with `'graphql'`. `@app/__module_name__/index.ts.eta` does it with `'app'` at its three handler sites. `isAdditionalApiExcludedFromLayer` is exposed through `it.filters`. Whitespace control follows the `eta-templating` skill: the condition joins the existing control line, so no blank line is introduced and the no-`excludedLayers` output stays byte-identical.

### D6 — JSON schema: one `layersDefinition`

In `aurora-2.0.json` the `layers` array of the qualified `excludedOperations` item (`type: array`, `minItems: 1`, `uniqueItems: true`, `items.enum: [api, rest, graphql, app, ui]`) moves to `definitions.layersDefinition`, keeping its description generic. `excludedOperations[].layers` becomes a `$ref` with its own description; `additionalApisDefinition.properties.excludedLayers` is a second `$ref` with a description naming what each layer removes for an additional API. Draft-07 ignores siblings of `$ref`, so each description sits on the definition or is expressed as the generic one; the implementation checks the result under Ajv strict mode. The file is edited by hand, never run through Prettier (the repo's CLAUDE.md). Work happens on a branch cut from that repo's `main`.

### D7 — Migration of `iam/user` proves the feature

`blueprint/iam/user.aurora.yaml` declares `excludedLayers: [graphql, ui]` on `forgot-password` and `reset-password` and drops the two resolver lines from `excludedFiles`. Regenerating back and front with the worktree's freshly built CLI must propose no GraphQL hunk: the SDL and frontend document the generator emits now equal the hand-trimmed files. BR-IAM-USER-007 (case 10) and BR-IAM-USER-008 keep holding; the e2e `password-reset.e2e-spec.ts` "exposes neither password-reset operation over GraphQL" is the behavioural check. The packager mirror carries both files, so it is regenerated with `scripts/packager/publish.mjs`.

### D8 — Test strategy

TDD with the CLI's mocha suite: `pnpm --dir packages/cli install` once per worktree, then scoped runs `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" npx mocha --forbid-only <test file>`, and the full `pnpm --dir packages/cli test` before review. Each behaviour gets its failing test first, beside the existing suites:

- resolver and validation: `test/generator/domain/excluded-operations.test.ts` and `schema-loader.test.ts`;
- SDL and barrels: `test/codegen/backend/graphql-sdl-empty-operation-blocks.test.ts` (and a new additional-API layer test in `test/codegen/backend/` following the same render helpers);
- file walk: a generator test asserting which additional-API files are written;
- frontend and guard: `test/codegen/frontend/graphql-fragment-emission.test.ts` and `test/generator/handlers/front-handler-operation-name-collision.test.ts`.

Each test must FAIL if the layer gate it covers is removed. Byte-identity for schemas without `excludedLayers` is pinned by rendering an existing additional-API fixture before and after. JSON-schema fixtures are validated with Ajv (draft-07, strict) from a scratch script; the packager mirror is checked with `pnpm test:packager`.

### Business and harness rules

BR-IAM-USER-007 and BR-IAM-USER-008 are kept (`mantiene`); no rule is created. The harness rules listed in `proposal.md` are complied with: the regenerated `iam/user` files are reconciled through `.origin` (HR-CODEGEN-001), the barrels keep their shape (HR-BARRELS-001..005), and no shadow module appears (HR-MODULES-001).

## Risks / Trade-offs

- [A mandatory `layer` parameter breaks every call site at once] → intended: the type checker and the template render list them; there are exactly four template sites and one guard.
- [Byte-identity regression in templates through whitespace] → a pinned before/after render of an additional-API fixture without `excludedLayers`.
- [The hand-trimmed `iam/user` files differ from generation in more than the GraphQL hunks] → reconcile per `catalyst-cli`'s `origin-conciliation.md`: only hunks born of this change are adopted; unrelated drift is left out and reported.
- [SchemaStore strict mode rejects description siblings of `$ref`] → validate under Ajv strict before handing the publish to the owner.

## Migration Plan

1. Schema repo branch + fixtures (independent of the CLI; nothing validates against it at runtime).
2. CLI changes, test-first.
3. Build the CLI in the worktree, migrate `iam/user`, regenerate, reconcile, regenerate the packager mirror.
4. Docs and skills, then the skill registry.
5. Owner publishes the schema to SchemaStore with `scripts/publish-to-schemastore.js`.

Rollback: revert the commits; YAMLs without `excludedLayers` are unaffected, and `iam/user` falls back to its `excludedFiles` lines.
