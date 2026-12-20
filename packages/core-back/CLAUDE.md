# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this
repository.

## Project Overview

`@aurorajs.dev/core-back` is an NPM library package providing core DDD/CQRS infrastructure for
NestJS microservices. It is not a standalone application — it is consumed by Aurora-based backend
projects.

## Commands

```bash
# Build (native ESM, via tsc: rimraf dist && tsc)
pnpm run build

# Dev mode with watch
pnpm run start:dev

# Run all tests
pnpm test

# Run a single test file
pnpm exec vitest run path/to/file.spec.ts

# Run tests with coverage
pnpm run test:cov

# Format
pnpm run format

# Lint (oxlint, type-aware)
pnpm run lint
```

## Testing

- Vitest. Test files use `*.spec.ts` suffix, colocated with source files.
- Configured in `vitest.config.ts` (`globals: true`); no separate transform override — the
  package's own `tsconfig.json` (native ESM, `module`/`moduleResolution: nodenext`) is what Vitest
  compiles against.
- Use `toThrow` (not `toThrowError` — removed upstream).
- Mock classes extend the abstract value objects with `public readonly type: string = 'MockXxx'`.
- A module with no real export to stand in for still needs a `vi.mock('module', factory)` — the
  factory return value IS the module's exports, so every export the code under test reads must be
  present on it.

## Architecture

### Two-layer DDD structure under `src/`

**`domain/`** — Pure domain logic, no framework dependencies beyond NestJS decorators:

- `value-objects/` — 18 value object types (Id, UUID, String, Int, Decimal, Boolean, Date,
  Timestamp, Password, JSON, Enum, Blob, Coordinate, etc.). All extend `ValueObject<T>` base class
  with validation rules in setters. `Encrypted` was retired in `e16c0d1` and stays retired as a
  value object; reversible encryption at rest is the `encrypted` type handler, not a value object.
- `persistence/` — `IRepository<T>` interface (paginate, find, get, create, update, delete, etc.)
- `cqrs/` — Abstract `ICommandBus` / `IQueryBus` interfaces
- `types/` — Core types: `ValidationRules`, `DataValueObject`, `CQMetadata`, side-effect
  enums
- `shared/` — `AggregateBase`, `Mapper` interface, `Pagination`, `KeysetPagination`, `Crypt`
  (RSA+AES hybrid encryption, bcrypt hashing)
- `decorators/` — `@Permissions`, `@CurrentAccount`, `@ContentLanguage`, `@Timezone`,
  and the tenant-scoping method decorators `@TenantConstraint` / `@TenantPolicy` (account typed
  structurally as `TenantScopedAccount`, never an IAM type)
- `services/`, `mailer/` — Domain service interfaces

**`infrastructure/`** — Framework-specific implementations:

- `persistence/` — `drizzle/` and `mock/`. `drizzle/` holds `DrizzleRepository` and
  `DrizzleCatalystRepository` (both over the shared `DrizzleRepositoryBase`) implementing
  `IRepository`, `DrizzleCriteria` for query building, `DrizzleAuditingAgent` (builds the audit
  records and hands them to the `AuditingWriter` port on the write's transaction), and
  `DrizzleConfigModule` wiring a `pg.Pool` from `ConfigService`. `mock/` holds `MockRepository` and
  `MockSeeder` for tests. Sequelize was removed in `c6f1dca`; it survives only in comments naming
  the behaviour the Drizzle successor had to match.
- `@api/` — REST controllers, GraphQL resolvers, and CQRS handlers for common operations
- `cqrs/` — `NestCommandBus` / `NestQueryBus` adapting NestJS CQRS module
- `guards/` — Authorization and permission guards
- `i18n/` — Language constraint services

### Key patterns

- **Barrel exports**: Every directory has `index.ts` (or `public-api.ts` → `index.ts`). All public
  API surfaces through `src/index.ts`.
- **Value Object validation**: Validation happens in setters via `ValidationRules` (nullable,
  undefinable, maxLength, minLength, length, decimals, unsigned, enumOptions, default).
- **CQMetadata**: Carries timezone, content language and repository options through the CQRS
  pipeline.
- **Query DSL translation**: `DrizzleCriteria` translates an Aurora `QueryStatement` (`where`,
  `relations`, `order`, `aggregation`, `limit`, `offset`) into one `DrizzleQueryTranslation`: RQB v2
  `where` and `with` shapes plus the classified `order`. Every read runs two steps: the core select
  builder (`buildSelect`) selects the parent rows (filter, order, limit, offset), then
  `attachRelations` loads the requested relations for those rows through RQB v2.
  `setDrizzleIncrementFunction` rewrites numeric payload values into `"column" + value` SQL
  expressions, so `updateAndIncrement` adds to the current value instead of overwriting it.

## TypeScript

- `strict: true` in tsconfig. Value objects use `!` definite assignment assertions for properties
  set via setters.
- Native ESM (`"type": "module"` in `package.json`; `module`/`moduleResolution: nodenext`,
  `resolvePackageJsonExports: true` in `tsconfig.json`) — `main`/`exports` inside `dist` point at
  `.js` files with no `require` condition. Version `3.0.0` today; the format change is breaking for
  any consumer, so it is released as a major (`4.0.0`) via `pnpm release:core-back`, not hand-edited
  in a feature change.
- Every relative import specifier is explicit: `./x.js` for a file, `./x/index.js` for a barrel
  directory carrying an `index.ts`. A bare package specifier (`@nestjs/common`, `dayjs`) is
  untouched.
- Use default imports for CJS-era packages (`import dayjs from 'dayjs'`, not `import * as dayjs`);
  a dayjs plugin subpath needs its own explicit `.js` extension (`dayjs/plugin/utc.js`) — the
  package's `exports` map does not cover the plugin subpaths.
- `WrapperType<T> = T` (`domain/types/aurora.types.ts`) is an identity alias for a decorated
  property or constructor parameter typed with a class that can sit in an import cycle.
  `emitDecoratorMetadata` reads a direct class reference eagerly into `design:type`; a generic
  alias makes it emit `Object` instead, which is what stops native ESM's per-binding TDZ from
  throwing when the cycle has not finished evaluating.

## Database exception filter

`DatabaseExceptionFilter` (`infrastructure/filters/`) is the only `APP_FILTER` of the app,
registered once in `backend/src/@aurora/core.module.ts`. It catches `DrizzleQueryError` and nothing
else: 22P02 becomes a 400, any other database error a generic 500, both carrying `translation` and
the correlation id, with the full detail in the server log. Business errors do not belong in it:
they stay `HttpException`s thrown where the rule is detected. Do not wrap database errors in the
repositories: `o-auth`, `file-storage` and `mailbox` read `error.cause.code` of the original error.

## Database exception filter

`DatabaseExceptionFilter` (`infrastructure/filters/`) is the only `APP_FILTER` of the app, registered
once in `backend/src/@aurora/core.module.ts`. It catches `DrizzleQueryError` and nothing else: 22P02
becomes a 400, any other database error a generic 500, both carrying `translation` and the
correlation id, with the full detail in the server log. Business errors do not belong in it: they
stay `HttpException`s thrown where the rule is detected. Do not wrap database errors in the
repositories: `o-auth`, `file-storage` and `mailbox` read `error.cause.code` of the original error.

## Commit Conventions

Conventional Commits, enforced from the MONOREPO ROOT: this package no longer carries its own
`commitlint.config.js` or `.husky/commit-msg` — the root `commitlint.config.js` and the root husky
hook govern every commit in the repository, including those touching this package. Allowed types:
`feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`, `perf`, `ci`, `build`, `revert`. Header
max 100 chars; no subject length limit is configured.

## File Naming

- `*.value-object.ts` — Value objects
- `*.controller.ts` / `*.resolver.ts` / `*.handler.ts` — API layer
- `*.service.ts` — Services
- `*.spec.ts` — Tests (colocated)
