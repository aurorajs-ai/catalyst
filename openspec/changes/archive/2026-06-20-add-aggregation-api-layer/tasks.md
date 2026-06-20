## 1. @app handlers for sum/max/min (tenant-aware)

- [x] 1.1 Create `@app/__module_name__/application/sum/__bounded_context_name__-sum-__module_name__.handler.ts.eta`, mirroring the `count` handler: inject `<Bc>Sum<Module>Service`; signature `main(column, <% if hasTenant %>account: IamAccountResponse,<% } %> queryStatement?, constraint?, handlerMeta?)` with `column` at index 0; conditionally push the `IamAccountResponse` import on `hasTenant` (path `${APP_CONTAINER}/iam/account`); delegate `this.sumService.main(column, queryStatement, constraint, handlerMeta)` — do NOT forward `account`. Use `it.gen.importManager(...)`.
- [x] 1.2 Create the equivalent `max` handler template under `application/max/` (same tenant pattern).
- [x] 1.3 Create the equivalent `min` handler template under `application/min/` (same tenant pattern).
- [x] 1.4 Confirm `count` handler already accepts `account` conditionally and leave it unchanged.
- [x] 1.5 Leave the `count`/`sum`/`max`/`min` **services untouched** — `account` is a handler/transport concern, services stay tenant-agnostic (consistent with `paginate`/`count`).

## 2. @api GraphQL resolvers

- [x] 2.1 Create `@api/__module_name__/resolvers/__bounded_context_name__-count-__module_name__.resolver.ts.eta` modeled on the `paginate` resolver: inject `<Bc>Count<Module>Handler`, `@Query('<bc>Count<Module>')`, `@Auth('<bc>.<module>.get')` under `hasOAuth`, and under `hasTenant` emit `@TenantConstraint()` + `@CurrentAccount() account: IamAccountResponse` and dispatch `handler.main(account, query, constraint, {...})`. Forward `query`/`constraint` (+ i18n/timezone params as `paginate` does), return `Promise<number>`.
- [x] 2.2 Create `sum`/`max`/`min` resolver templates with `@Args('field') field: string`; dispatch `handler.main(field, query, constraint, {...})` non-tenant and `handler.main(field, account, query, constraint, {...})` under `hasTenant` (field first), returning `Promise<number>`.

## 3. @api REST controllers

- [x] 3.1 Create `@api/__module_name__/controllers/__bounded_context_name__-count-__module_name__.controller.ts.eta`, modeled on the `paginate` controller, injecting the same `<Bc>Count<Module>Handler`; under `hasTenant` thread `@CurrentAccount() account` (+ tenant decorators as the paginate controller does) and dispatch `handler.main(account, query, constraint, {...})`.
- [x] 3.2 Create `sum`/`max`/`min` controller templates accepting the `field` argument, dispatching `handler.main(field, [account,] query, constraint, {...})` with `field` first.

## 4. GraphQL SDL query fields

- [x] 4.1 In `@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`, add a `<bc>Count<Module>(query: QueryStatement, constraint: QueryStatement): Int` field inside `type Query`, guarded by `isAllowPath(it.schema, 'count', ...resolver path...)`.
- [x] 4.2 Add `<bc>Sum<Module>(field: String!, query: QueryStatement, constraint: QueryStatement): Float` and the equivalent `Max`/`Min` fields, each guarded by the matching `isAllowPath` for `sum`/`max`/`min`.

## 5. Barrel registration

- [x] 5.1 In `@api/__module_name__/index.ts.eta`, add the four resolver imports + entries to the `<Bc><Module>ApiResolvers` array (and the `// 3 - export resolvers` re-export block), each under an `isAllowPath(..., 'resolvers', '<file>')` guard.
- [x] 5.2 Add the four controller imports + entries to the `<Bc><Module>ApiControllers` array (and the `// 2 - export controllers` re-export block), each under the matching `isAllowPath(..., 'controllers', '<file>')` guard.

## 6. excludedOperations support

- [x] 6.1 In `src/generator/utils/path-allowed.ts`, extend `OPERATIONS_PATTERN_PATHS` entries for `count`, `sum`, `max`, `min` with the new `@api` controller + resolver paths (`.ts` and `.spec.ts`), so excluding the op suppresses the full `@api` + `@app` vertical.
- [x] 6.2 `@app` `handler.ts`/`handler.spec.ts` paths for `sum`/`max`/`min` were already present in `OPERATIONS_PATTERN_PATHS` (no change needed — now that handlers generate, those paths are correct).

## 7. Verification

- [x] 7.1 Ran `pnpm build` (by user) so `dist/templates` and `dist/generator` reflect the new templates and `path-allowed.ts` change.
- [ ] 7.2 (DEFERRED TO USER — needs `dist/`) Generate a sample aggregate and confirm the four resolvers, four controllers, four `Query` fields, and the sum/max/min handlers are emitted, registered in the barrel, and wired into the module. Template-level emission is already verified by `test/codegen/backend/aggregation-api-layer.test.ts` (renders from `src/templates`).
- [x] 7.3 Confirm that listing `count` in `excludedOperations` suppresses the field/entry — covered by the new test (SDL `omits an excluded aggregation field` + barrel `drops an excluded operation`). Full end-to-end file suppression is exercised by the existing `path-allowed` unit tests.
- [x] 7.4 Ran `pnpm exec mocha` on the new test (17 passing) and the full `test/codegen/backend` suite (131 passing); lint clean on `path-allowed.ts` (only pre-existing `max-params` warnings). Added `test/codegen/backend/aggregation-api-layer.test.ts` covering aggregation `@api` emission, tenant threading, and exclusion.
- [x] 7.5 Updated `CLAUDE.md` with a "Backend aggregation endpoints" present-state invariant section, including the deferred `sum`/`max`/`min` field-hardening follow-up.
