# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this
repository.

## Project Overview

`@aurorajs.dev/core-back` is an NPM library package providing core DDD/CQRS infrastructure for
NestJS microservices. It is not a standalone application — it is consumed by Aurora-based backend
projects.

## Commands

```bash
# Build (CJS, via tsc: rimraf dist && tsc)
pnpm run build

# Dev mode with watch
pnpm run start:dev

# Run all tests
pnpm test

# Run a single test file
pnpm exec jest --testPathPatterns="path/to/file.spec.ts" --no-coverage

# Run tests with coverage
pnpm run test:cov

# Format
pnpm run format

# Lint with autofix
pnpm run lint
```

## Testing

- Jest 30 with ts-jest. Test files use `*.spec.ts` suffix, colocated with source files.
- ts-jest overrides tsconfig to use `module: "CommonJS"` with `esModuleInterop: true` (configured in
  package.json jest section).
- Use `toThrow` (not `toThrowError` — removed in Jest 30).
- Mock classes extend the abstract value objects with `public readonly type: string = 'MockXxx'`.
- Missing external modules in tests require `jest.mock('module', factory, { virtual: true })`.

## Architecture

### Two-layer DDD structure under `src/`

**`domain/`** — Pure domain logic, no framework dependencies beyond NestJS decorators:

- `value-objects/` — 18 value object types (Id, UUID, String, Int, Decimal, Boolean, Date,
  Timestamp, Password, JSON, Enum, Blob, Coordinate, etc.). All extend `ValueObject<T>` base class
  with validation rules in setters. `Encrypted` was retired in `e16c0d1`; the secret handling it
  covered lives in the `secret` type handler.
- `persistence/` — `IRepository<T>` interface (paginate, find, get, create, update, delete, etc.)
- `cqrs/` — Abstract `ICommandBus` / `IQueryBus` interfaces
- `types/` — Core types: `ValidationRules`, `DataValueObject`, `CQMetadata`, `AuditingMeta`,
  side-effect enums
- `shared/` — `AggregateBase`, `Mapper` interface, `Pagination`, `KeysetPagination`, `Crypt`
  (RSA+AES hybrid encryption, bcrypt hashing)
- `decorators/` — `@Auditing`, `@Permissions`, `@CurrentAccount`, `@ContentLanguage`, `@Timezone`,
  and the tenant-scoping method decorators `@TenantConstraint` / `@TenantPolicy` (account typed
  structurally as `TenantScopedAccount`, never an IAM type)
- `services/`, `mailer/` — Domain service interfaces

**`infrastructure/`** — Framework-specific implementations:

- `persistence/` — `drizzle/` and `mock/`. `drizzle/` holds `DrizzleRepository` and
  `DrizzleCatalystRepository` (both over the shared `DrizzleRepositoryBase`) implementing
  `IRepository`, `DrizzleCriteria` for query building, `DrizzleAuditingAgent`, and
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
- **CQMetadata**: Carries timezone, content language, and auditing context through the CQRS
  pipeline.
- **Query DSL translation**: `DrizzleCriteria` translates an Aurora `QueryStatement` (`where`,
  `relations`, `order`, `aggregation`, `limit`, `offset`) into Drizzle's RQB v2 `where` and `with`
  shapes. `setDrizzleIncrementFunction` rewrites numeric payload values into `"column" + value` SQL
  expressions, so `updateAndIncrement` adds to the current value instead of overwriting it.

## TypeScript

- `strict: true` in tsconfig. Value objects use `!` definite assignment assertions for properties
  set via setters.
- Build targets CommonJS (`module: "commonjs"`, `moduleResolution: "node"`, `target: "ES2021"`) —
  which is what `main`/`exports` point at inside `dist`.
- Use default imports for CJS packages (`import dayjs from 'dayjs'`, not `import * as dayjs`).
- `WrapperType<T> = T` (`domain/types/aurora.types.ts`) is an identity alias for a decorated
  property or constructor parameter typed with a class that can sit in an import cycle.
  `emitDecoratorMetadata` reads a direct class reference eagerly into `design:type`; a generic
  alias makes it emit `Object` instead, which is what stops native ESM's per-binding TDZ from
  throwing when the cycle has not finished evaluating.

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
