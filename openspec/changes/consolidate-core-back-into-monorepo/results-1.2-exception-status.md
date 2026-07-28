# Task 1.2 — observed outcome of the regression test

The plan (design D8) expected one of two readings on the unmigrated tree: red (the duplicated
`HttpException` degrades core-back's exceptions to 500) or green (the transports tolerate the
duplication). **Neither happened.** The measurement could not be taken at all, and that is itself
the finding.

## Before migrating — not measurable

```
Nest can't resolve dependencies of the CoreAddI18nConstraintService (CACHE_MANAGER, ?).
Please make sure that the argument ConfigService at index [1] is available in the SharedModule module.
```

`AppModule` never bootstrapped, so no request was ever issued and no status code was observed. All
4 cases failed on the same boot error.

**Control experiment.** Before attributing this to the topology, the pre-existing
`user-sensitive-fields-masking.e2e-spec.ts` — recorded green at 6/6 on 2026-07-26, commit
`0704b464` — was run unchanged on the same tree. It failed with the identical error. The failure
is environmental, not a defect of the new spec.

Two independent symptoms, one cause:

| Context | Failure |
|---|---|
| `nest start --watch` | did not compile — `TS2345` at `main.ts:85`, *"Types have separate declarations of a private property `internalConfig`"* |
| Jest e2e | `AppModule` DI could not resolve `ConfigService` for `CoreAddI18nConstraintService` |

The DI failure is worth recording precisely, because an earlier analysis in this change concluded
the opposite ("DI survives"). Both statements are about different wiring:

- `DrizzleConfigModule` does `imports: [ConfigModule]`, so it resolves **core-back's own**
  `ConfigService`. Self-consistent — this is the case that survives.
- `CoreAddI18nConstraintService` is exported by core-back and registered by the **consumer** in
  `SharedModule`. Its decorator metadata names core-back's `ConfigService` class, while
  `SharedModule` imports `ConfigModule.forRoot()` from the consumer's copy, which provides the
  consumer's class. Different token, unresolvable. This is the case that breaks.

Likely trigger for the regression between 2026-07-26 and 2026-07-27: core-back's `dist` was rebuilt
during this session in order to publish. `CoreAddI18nConstraintService` began injecting
`ConfigService` in `c6f1dca` (2026-07-04), so a `dist` frozen before that date would not have
carried the dependency. Not provable after the fact — the previous `dist` was removed by
`rimraf` — and not load-bearing for the change either way.

## After migrating — 6/6 green

The spec was restructured during review into two groups, because the original four cases did not
reach the code they claimed to guard (see "What the four transport cases actually prove" below).

**Group A — the package boundary.** Calls core-back's `DrizzleCatalystRepository` directly, through
the container-resolved `IamDrizzleTagRepository`.

| # | Call | Assertion |
|---|---|---|
| A1 | `updateById({ id: <missing> })` | rejects with `instanceof` the BACKEND's `HttpException`; `getStatus()` 404; message `IamTag not found` |
| A2 | `deleteById(<missing>)` | same three |

**Group B — transport mapping.** Unchanged operations, now asserting the response message as well
as the status.

| # | Transport | Operation | Status | Message |
|---|---|---|---|---|
| B1 | REST | `PUT /iam/tag/update`, missing id | 404 | `IamTag with id: <uuid>, not found` |
| B2 | REST | `DELETE /iam/tag/delete/:id`, missing id | 404 | same |
| B3 | GraphQL | `iamUpdateTagById`, missing id | 404 | same |
| B4 | GraphQL | `iamDeleteTagById`, missing id | 404 | same |

## What the four transport cases actually prove

Not what the original file claimed. `IamUpdateTagByIdHandler` and `IamDeleteTagByIdHandler`
PRE-CHECK with `findByIdService` and throw their OWN `NotFoundException`, imported from the
consumer's `@nestjs/common` — the copy that was never duplicated:

```ts
const tag = await this.findByIdService.main(payload.id, constraint, handlerMeta);
if (!tag) throw new NotFoundException(`IamTag with id: ${payload.id}, not found`);
```

core-back's throw sites are therefore **unreachable** through those endpoints. The four cases
exercise the handler's not-found path and each transport's mapping of it — worth guarding, but
silent about the package boundary. They were also status-only, so a plain routing 404 would have
satisfied them; they now assert the message too.

## Honest reading of this result

The comparison is **"could not boot" → "404 on both transports"**, not "500 → 404". The predicted
500 degradation was never observed, because the process died earlier than the code path that would
have produced it. The prediction remains mechanically sound — `instanceof` fails and
`HttpException` exposes no `statusCode`, both verified directly — but it is unproven end-to-end,
and should not be described as measured.

What this test guarantees going forward is **group A only**: if the package boundary ever
reintroduces a second physical `@nestjs/common`, the exception core-back constructs stops being an
instance of the backend's `HttpException` and A1/A2 fail. Group B would stay green throughout,
because its exceptions never crossed the boundary in the first place. The earlier claim that "these
four cases fail" if a second `HttpException` appears was false as written.

One mutation was run on group A, and it is worth stating exactly what it showed and what it did
not. Forcing the EXPECTED message to a wrong value turns A1/A2 red with
`Received: "IamTag not found"`. That mutates the test, not the code: it proves the assertion is
reached and that the object carrying it is a real core-back error rather than a stub or an
undefined that silently satisfies a loose matcher. It says nothing about the `instanceof` guard
this section calls load-bearing — only a second physical `@nestjs/common` in the tree can exercise
that, which is precisely the state the consolidation removes and cannot be reproduced without
undoing it.

The static half of the same property — that every resolvable peer is one physical file — is
guarded separately and cheaply by `scripts/check-peer-singleton.ts` (`pnpm test:peer-singleton`),
which does not need a database or an application boot.

## Incidental fix, not a product finding

The first post-migration run failed 3 of 4 with
`TypeError: The "string" argument must be of type string ... Received an instance of Object`,
raised inside superagent, not the application. Cause: the harness's `mime` mock (`jest-e2e.json`
`moduleNameMapper`) makes superagent's implicit `.type('json')` resolve to `null`, breaking body
serialization. Case 2 passed only because a DELETE carries no body. Fixed by setting
`Content-Type: application/json` explicitly — the same documented workaround already carried by
`user-sensitive-fields-masking.e2e-spec.ts`.
