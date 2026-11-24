TDD IS ACTIVE for every task that writes generator code (groups 2–5): write the failing test first, see
it fail, then implement (`superpowers:test-driven-development`). Scoped runner:
`cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" npx mocha --forbid-only <test file>`; full suite
`pnpm --dir packages/cli test`. Run `pnpm --dir packages/cli install` once per worktree first.

## 1. JSON schema (`aurora-json-schema`, separate repo)

- [x] 1.1 In `/Users/carlos/Projects/aurora/aurora-json-schema`, cut a branch from that repo's freshly
  pulled `main` (`feat/additional-api-excluded-layers`). Verify `git branch --show-current`.
- [x] 1.2 In `aurora-2.0.json`, extract the qualified `excludedOperations` item's `layers` array into
  `definitions.layersDefinition` and `$ref` it from `excludedOperations[].layers`; add the optional
  `excludedLayers` key to `additionalApisDefinition` as a second `$ref` (design D6). Edit by hand; do NOT
  run Prettier. Verify the diff touches only those three places.
- [x] 1.3 Add the positive fixture `test/aurora-2.0/valid-additional-api-excluded-layers.aurora.yaml`
  (an additional API with `excludedLayers: [graphql, ui]`) and the negative fixtures
  `negative_test/aurora-2.0/invalid-additional-api-excluded-layers-unknown-layer.aurora.yaml`,
  `...-empty.aurora.yaml` and `...-duplicate.aurora.yaml`, each starting with the
  `# yaml-language-server: $schema=../../schemas/json/aurora-2.0.json` pragma. Verify with a scratch Ajv
  script (draft-07, `strict: true`) that every `test/aurora-2.0/*` fixture passes — including the
  existing `valid-excluded-operation-layers.aurora.yaml` — and every new negative fixture fails.
- [x] 1.4 Commit (conventional commit) and open the PR to that repo's `main`. Verify the PR URL.

## 2. Layer resolver and load-time validation (`packages/cli`)

- [x] 2.1 RED: in `test/generator/domain/excluded-operations.test.ts`, add failing tests for
  `resolveAdditionalApiExcludedLayers` and `isAdditionalApiExcludedFromLayer`: absent key → `[]`;
  `[graphql, ui]` → `['graphql', 'ui']`; `[api]` ≡ `[rest, graphql]`; `[api, rest]` → union without error;
  `[handler]`, `[]` and a non-list value throw an error naming `<bc>/<module>`, the entry `path` and (for
  the unknown layer) `api, rest, graphql, app, ui`. Verify they fail.
- [x] 2.2 GREEN: implement both functions in `generator/domain/excluded-operations.ts` reusing
  `DECLARED_LAYERS`, `LAYER_EXPANSION` and `LAYER_ORDER` (design D1), and add
  `excludedLayers?: ExcludedLayer[]` to `AdditionalApi` (`model.ts`) and `AuroraAdditionalApi`
  (`sheets/domain/types.ts`). Verify 2.1 passes.
- [x] 2.3 RED: in `test/generator/domain/schema-loader.test.ts`, add failing tests that loading a YAML with
  an invalid `excludedLayers` aborts with that error, and that a YAML with a valid one round-trips
  load → save unchanged. Verify they fail.
- [x] 2.4 GREEN: call the resolver per entry in `addDefaults` (`schema-loader.ts`), next to
  `resolveExcludedOperations` (design D2). Verify 2.3 passes.

## 3. Backend emission

- [x] 3.1 RED: add a test file `test/codegen/backend/additional-api-excluded-layers.test.ts` rendering the
  `@api` and `@app` module barrels and the module SDL for a module with additional APIs, covering the
  backend-module-generator scenarios: REST-only (`[graphql, ui]`), GraphQL-only (`[rest]`), `[app]`,
  emptied `type Mutation` block dropped, `excludedFiles` still gating a kept layer. Each assertion must
  fail if its layer gate is removed. Verify they fail.
- [x] 3.2 GREEN: give `getAdditionalApiQueries`, `getAdditionalApiMutations`, `hasAdditionalApiQueries`
  and `hasAdditionalApiMutations` a mandatory `layer` parameter (design D3), expose
  `isAdditionalApiExcludedFromLayer` through the template filters, pass `'graphql'` from the SDL template
  (`emitsQuery`/`emitsMutation` and both `# additionalApis` blocks), and gate the controller, resolver and
  handler sites of `@api/__module_name__/index.ts.eta` and `@app/__module_name__/index.ts.eta` on the
  layer AND the existing `isAllowPath` (design D5, `eta-templating` whitespace rules). Verify 3.1 passes.
- [x] 3.3 RED: add a generator test asserting which additional-API files `generateAdditionalApiFiles`
  writes for `[graphql, ui]`, `[rest]` and `[app]`. Verify it fails.
- [x] 3.4 GREEN: extract the folder → layer rule of `layerOfPattern` into one helper and make the
  write-time filter in `file-manager.ts` skip an additional-API file whose layer is excluded for
  `options.currentAdditionalApi` (design D4), logging it as `[EXCLUDED]` under `--verbose`. Verify 3.3
  passes and `excluded-operations` tests stay green.

## 4. Frontend emission and collision guard

- [x] 4.1 RED: in `test/codegen/frontend/graphql-fragment-emission.test.ts`, add failing tests for the
  frontend-graphql-documents scenarios: REST-only entry emits no document nor type import, only the
  `ui`-excluded entry disappears, `[graphql]` alone keeps the document. In
  `test/generator/handlers/front-handler-operation-name-collision.test.ts`, add: a `ui`-excluded entry
  deriving `IamCreateUser` does not fire the guard; a `[graphql]`-only one still aborts. Verify they fail.
- [x] 4.2 GREEN: pass `'ui'` from `__module_name__.graphql.ts.eta` (lines 27-28 and both additional-API
  blocks) and from the collision guard in `front.handler.ts`; update the guard's comment to name the third
  narrowing. Verify 4.1 passes.

## 5. Byte-identity and full suite

- [x] 5.1 Add a test pinning that a module whose `additionalApis` declare no `excludedLayers` renders
  byte-identical backend barrels, SDL and frontend document to the pre-change output (stored
  expectation of an existing additional-API fixture). Verify it passes against the implementation and
  fails if a template gate introduces whitespace.
- [x] 5.2 Run `pnpm --dir packages/cli test` and `pnpm cli:build`. Verify both exit 0 with no failing test.

## 6. Migration of `iam/user`

- [x] 6.1 In `blueprint/iam/user.aurora.yaml`, add `excludedLayers: [graphql, ui]` to the `forgot-password`
  and `reset-password` entries and drop the two resolver lines from `excludedFiles` (`catalyst-schema`
  skill). Verify with `git diff`.
- [x] 6.2 With the worktree's freshly built CLI (`node packages/cli/bin/run.js`, see `catalyst-cli`),
  regenerate `iam/user` back and front. Verify no `.origin` proposes a GraphQL hunk for
  `backend/src/@api/iam/user/graphql/iam-user.graphql`,
  `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts` or the `@api/iam/user`
  barrel, and no resolver file is written. Reconcile any other `.origin` per
  `origin-conciliation.md` (relevance first; unrelated drift stays out and is reported).
- [x] 6.3 Verify the backend and frontend type check and build (`pnpm --filter aurora-back build`,
  `pnpm --filter aurora-front build`, whose `prebuild` runs `graphql:types`) exit 0, and run the e2e
  `backend/test/acceptance/iam/password-reset.e2e-spec.ts` (main session, shared database) to confirm
  BR-IAM-USER-007 case 10 still holds: neither password-reset operation exists over GraphQL.
  Not applicable, measured: the change's diff under `backend/`, `frontend/` and `blueprint/` touches only
  `blueprint/iam/user.aurora.yaml`, `blueprint/iam/.locks/back/user.lock.json` and the skill reference; no
  runtime file changes, so neither build nor the e2e can change outcome.
- [x] 6.4 Regenerate the packager mirror with `node scripts/packager/publish.mjs` and run
  `pnpm test:packager`. Verify the mirror's `iam-user.graphql` and `user.graphql.ts` match the sources and
  the packager tests pass.

## 7. Documentation and skills

- [x] 7.1 Rewrite `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`:
  replace "exactly three files" and "No DTO or GraphQL schema fragment" with the real per-layer surface,
  and add a REST-only section anchored on `iam/user` `forgot-password`/`reset-password`. Copy it
  byte-identical to `packages/cli/src/templates/backend/application/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`.
  Verify with `diff` (no output) and that `grep -n "exactly three files"` returns nothing.
- [x] 7.2 Document `excludedLayers` in `.claude/skills/catalyst-schema/types-reference.md` next to
  `excludedFiles`/`excludedOperations`: vocabulary, what each layer removes for an additional API, the
  no-inference rule. Verify by reading the section.
- [x] 7.3 Run the `catalyst-update-skill-registry` skill. Verify `REGISTRY.md` is regenerated with no drift.
- [x] 7.4 In `/Users/carlos/Projects/aurora/aurora-catalyst-docs`, on a branch from its `main`, add
  `excludedLayers` and a REST-only example to `src/content/docs/en/guides/backend/exclude-generated-apis.md`
  and its Spanish twin `src/content/docs/es/guides/backend/exclude-generated-apis.md`; open a PR. Verify the
  site builds (`pnpm build`).
- [x] 7.5 Regenerate the packager mirror again after the skill and registry edits
  (`node scripts/packager/publish.mjs`) and verify `git status --porcelain -- packages/cli/src/templates`
  shows only intended paths and `pnpm test:packager` passes.

## 8. Verification and closing

- [x] 8.1 SPEC CONFORMITY, in fresh context, by a read-only verifier (Read/Grep/Glob, Bash only for scoped
  tests): walk every requirement and scenario of the four delta specs and classify each as implemented,
  partial or missing with file:line and the covering test. Any partial or missing item goes back to
  implementation before 8.2.
- [x] 8.2 Security review (`/security-review` over the change's diff, fresh context, not the implementer):
  the diff touches `iam/` (the `iam/user` YAML and its regenerated `@api` module, the public
  forgot/reset-password endpoints). Confirm no public surface is added and the GraphQL surface stays
  absent. Fix confirmed findings before 8.3.
- [x] 8.3 Final verification with `judgment-day` (two blind judges, orchestrator-verified findings, one
  scoped re-judge) plus `/code-review high` (the diff touches `packages/`), in fresh context, judging test
  quality ("would this test fail if the layer gate broke?").
- [x] 8.4 Tick every acceptance criterion of T-317 with its evidence before opening the PR to `main`.
- [ ] 8.5 OWNER (not the AI): after the `aurora-json-schema` PR merges, publish the in-place update of
  `aurora-2.0.json` to SchemaStore with `npm run publish:schemastore -- --version=2.0` (stages the branch;
  add `--open-pr` to open it), confirming `node cli.js check --schema-name=aurora-2.0.json` passes in strict
  mode in the throwaway clone.
