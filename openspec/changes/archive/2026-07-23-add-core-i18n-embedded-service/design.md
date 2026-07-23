## Context

`@aurorajs.dev/core-back` is the framework package consumed by every Aurora Catalyst backend. It
already ships `CoreGetLangsService` — an abstract port (`get<T>(): Promise<T[]>`) with two swappable
adapters per project (JSON catalog in `@aurora`, `CommonLang` table in `@app/common`) — as the
single source of truth for the system-language catalog.

The `aurora-catalyst-cli` embedded-i18n codegen (change `emit-embedded-i18n-locale-validation`) will
emit write handlers that call a framework service to validate i18n-map locale keys and recompute
derived columns (`<field>_i18n_search_text`, `translated_locales`). That service does not exist yet.
The behavioral contract is fully specified in the cross-repo briefing at
`aurora-catalyst-cli/openspec/changes/emit-embedded-i18n-locale-validation/briefings/aurora-core-back.md`.

The reference implementation being generalized is the hand-written
`ToolsCustomFieldI18nService` in the `aurora-catalyst` consumer
(`backend/src/@app/tools/shared/services/tools-custom-field-i18n.service.ts`) — hard-coded to a
single field (`labelI18n`). This change lifts that logic into the framework, generalized to an
arbitrary `Record<string, string>` map.

This is a Complex-tier change per the orchestration policy (new framework symbol, hand-written
logic, cross-repo release ordering), which is why it carries a design document even though the code
surface is a single small service.

## Goals / Non-Goals

**Goals:**

- Ship `CoreI18nEmbeddedService` in the framework with the exact behavioral contract the CLI assumes.
- Keep the framework package decoupled from any consumer's generated code.
- Reuse the existing `CoreGetLangsService` port verbatim — no new config surface, no new provider.
- Surface the symbol at the package root (`@aurorajs.dev/core-back`), mirroring `CoreGetLangsService`.
- Establish the first framework unit-test conventions for a domain service (only value-objects are
  tested today), red→green TDD since this is hand-written logic.

**Non-Goals:**

- Wiring the CLI templates — that lives in the counterpart change in `aurora-catalyst-cli`, released
  AFTER this one.
- Validating regional variants (`ietf`) — only `iso6392` is compared (briefing §4; out of scope).
- Computing the cross-field `translated_locales` union — that is the consuming handler/template's
  responsibility; this service is per-map only (briefing §7).
- Adding a caching layer — caching stays in the `CoreGetLangsService` adapters (briefing §5/consumer).
- Migrating the existing `ToolsCustomFieldI18nService` in `aurora-catalyst` — a later follow-up in
  that consumer, not part of this framework change.

## Decisions

### Decision 1: Error shape — plain-message `BadRequestException`

`assertActiveLocales` throws a NestJS `BadRequestException` with a plain string message naming the
invalid locales, exactly as the reference does.

- **Rationale**: This mirrors the ONLY error idiom present in core-back source. Grep of `src/`
  shows every thrown error is a built-in NestJS HTTP exception (or plain `Error`) with a plain
  string message — `BadRequestException` (`mock.repository.ts`, `drizzle.repository.ts`,
  `sanitize-record.function.ts`), `ConflictException`, `NotFoundException`,
  `InternalServerErrorException`. There is NO `{ translation, params }` error body anywhere in the
  framework package.
- **Alternative considered**: a `{ translation, params }` body (the Aurora error pipeline that turns
  backend errors into localized toasts on the frontend). Rejected: that convention lives in the
  CONSUMER (`aurora-catalyst`'s GraphQL error link + `GRAPHQL_ERROR_HANDLER`), not in the framework
  package. Introducing it here would invent a new error mechanism with no precedent in this repo and
  would couple the framework to a consumer-side pipeline. The reference service itself throws a
  plain-message `BadRequestException`, so fidelity and repo precedent agree.
- **Refinement (found during review)**: `assertActiveLocales(map, fieldName?)` gained an optional
  second parameter. An aggregate with N `isI18n` fields calls the method once per field; without a
  field identifier the message ("i18n map contains locale(s)...") is undiagnosable about which
  field failed. When `fieldName` is supplied, the message names that field instead of the generic
  `'i18n map'` default. Purely additive — omitting the argument preserves the original message.

### Decision 2: Consumer-decoupled language typing via a local structural type

The service defines a minimal `interface CoreI18nLang { isActive: boolean; iso6392: string }` and
calls `getLangsService.get<CoreI18nLang>()`.

- **Rationale**: `CoreGetLangsService.get<T>()` is generic. The reference service types it with
  `CoreLang` from the consumer's `@api/graphql` — a generated type the framework package CANNOT
  import (it does not exist in core-back, and depending on consumer-generated code would invert the
  dependency direction). A local structural interface exposing only the two fields the logic reads
  (`isActive`, `iso6392`) is sufficient and fully decoupled.
- **Alternative considered**: reuse an existing canonical lang type from `src/domain/types/`.
  Rejected for now: no such lang type with `isActive`/`iso6392` exists in core-back today
  (briefing §2 verified). If one is later introduced it can replace the local interface without a
  contract change. Defining a heavier public type now would be speculative.

### Decision 3: No new provider wiring; reuse the existing port's module

The service is `@Injectable()` and depends only on `CoreGetLangsService` by constructor injection.
It requires no dedicated provider beyond being available in the module where `CoreGetLangsService`
is already registered. The concrete adapter is composed per project
(`@config/lang/lang.providers.ts` in the consumer) and is untouched.

- **Rationale**: The port already has a project-level binding; a service that only consumes it needs
  nothing more. Adding a bespoke provider would duplicate wiring the consumer already owns.

### Decision 4: No caching layer in the new service

`assertActiveLocales` calls `getLangsService.get()` on each invocation and does not memoize the
active-locale set.

- **Rationale**: The `CoreGetLangsService` adapters already cache (cache key `common/langs`). Adding
  a second cache in the service would duplicate that concern and risk staleness after a catalog
  change. The briefing explicitly leaves caching to the port's adapters.
- **Trade-off**: one `get()` call per write. Acceptable — writes are low-frequency versus reads, and
  the adapter cache absorbs the cost.

### Decision 5: `translated_locales` union stays with the consumer

`computeTranslatedLocales(map)` returns a SINGLE map's keys (`Object.keys`). When an aggregate has N
i18n fields, the emitted handler computes the UNION across fields; when create-many validates, the
handler unions the per-element maps and calls `assertActiveLocales` once per field. The service API
is deliberately per-map.

- **Rationale**: Briefing §7 assigns the union and the non-destructive jsonb override guards to the
  CLI template, not the service. Keeping the service per-map makes it a small, orthogonal primitive
  that composes cleanly for any field count.

### Decision 6: Public API via the existing barrel chain

Add `export * from './core-i18n-embedded.service';` to `src/domain/services/index.ts`. That barrel
is already re-exported by `src/domain/index.ts` → `src/index.ts`, so the symbol reaches the package
root automatically — the identical path `CoreGetLangsService` uses today. No `src/index.ts` edit is
needed.

- **Rationale**: Verified barrel chain (`src/index.ts` → `./domain` → `./services`). Mirroring the
  existing port's export path guarantees consumers import from `@aurorajs.dev/core-back` unchanged.

### Decision 7: First domain-service unit-test conventions (TDD)

Add a colocated `core-i18n-embedded.service.spec.ts` (Jest + ts-jest, `*.spec.ts`, `rootDir: src`).
The `CoreGetLangsService` dependency is faked with a stub whose `get()` returns a controlled array
of `{ isActive, iso6392 }` rows. Tests use `toThrow` (Jest 30 removed `toThrowError`) and cover: the
async validation happy path, the invalid-locale rejection (single and multiple), the null/undefined
no-op (asserting the port is NOT queried), and the three synchronous methods' outputs and null
returns. Since this is hand-written framework logic, follow red→green: write the failing spec first,
see it fail, then implement.

- **Rationale**: No service `*.spec.ts` exists yet in the repo (only value-objects are tested), so
  this establishes the pattern. A stub of the abstract port avoids any real adapter/DB.

## Risks / Trade-offs

- **Release-order coupling** → The CLI change is gated on this symbol shipping. Mitigation: publish a
  `@aurorajs.dev/core-back` release exposing `CoreI18nEmbeddedService` BEFORE the CLI change is
  released; the tasks and proposal both call this out.
- **Signature drift vs. the CLI's assumption** → the CLI assumes an exact method surface. Mitigation:
  the signatures in this design/spec are copied verbatim from the briefing (the CLI's own contract),
  and the spec scenarios pin each method's observable behavior.
- **One catalog fetch per write (no memoization)** → see Decision 4; absorbed by the adapter cache.
- **Local structural type may diverge from a future canonical lang type** → Decision 2; the local
  interface is private to the service file and can be swapped without changing the public contract.

## Migration Plan

1. Implement the service + colocated spec (TDD red→green), export via the services barrel, format.
2. `pnpm test` green; `pnpm run build` produces the dual CJS+ESM output exposing the symbol.
3. Publish a `@aurorajs.dev/core-back` release exposing `CoreI18nEmbeddedService`.
4. Only THEN release the `aurora-catalyst-cli` counterpart change that emits calls to it.

Rollback: the change is purely additive (new file + one barrel line); reverting the two edits
removes the symbol with no impact on existing consumers, since nothing in this repo consumes it yet.

## Open Questions

None. The briefing is self-contained and its open questions (regional-variant validation, the
residual role of `isActive`) are explicitly resolved or scoped out there (briefing §4).
