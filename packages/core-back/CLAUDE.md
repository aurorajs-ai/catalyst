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

- `value-objects/` — 19+ value object types (Id, UUID, String, Int, Decimal, Boolean, Date,
  Timestamp, Encrypted, Password, JSON, Enum, Blob, Coordinate, etc.). All extend `ValueObject<T>`
  base class with validation rules in setters.
- `persistence/` — `IRepository<T>` interface (paginate, find, get, create, update, delete, etc.)
- `cqrs/` — Abstract `ICommandBus` / `IQueryBus` interfaces
- `types/` — Core types: `ValidationRules`, `DataValueObject`, `CQMetadata`, `AuditingMeta`,
  side-effect enums
- `shared/` — `AggregateBase`, `Mapper` interface, `Pagination`, `KeysetPagination`, `Crypt`
  (RSA+AES hybrid encryption, bcrypt hashing)
- `decorators/` — `@Auditing`, `@Permissions`, `@CurrentAccount`, `@ContentLanguage`, `@Timezone`
- `services/`, `mailer/` — Domain service interfaces

**`infrastructure/`** — Framework-specific implementations:

- `persistence/` — `SequelizeRepository` and `SequelizeCatalystRepository` implementing
  `IRepository`, criteria query building, auditing runner, `setSequelizeFunctions()` for SQL
  function composition (`::unaccent`, `::cast`, `::timestamp` syntax)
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
- **Sequelize function syntax**: Query keys like `'name::unaccent'` or `'age::cast::INTEGER'` are
  transformed into Sequelize.where/fn/cast calls.

## TypeScript

- `strict: true` in tsconfig. Value objects use `!` definite assignment assertions for properties
  set via setters.
- Build targets ESNext modules (`module: "ESNext"`, `moduleResolution: "bundler"`).
- Use default imports for CJS packages (`import dayjs from 'dayjs'`, not `import * as dayjs`).

## Commit Conventions

Conventional Commits enforced via commitlint + husky. Allowed types: `feat`, `fix`, `refactor`,
`docs`, `style`, `test`, `chore`, `perf`, `ci`, `build`, `revert`. Subject max 72 chars, header max
100 chars.

## File Naming

- `*.value-object.ts` — Value objects
- `*.controller.ts` / `*.resolver.ts` / `*.handler.ts` — API layer
- `*.service.ts` — Services
- `*.spec.ts` — Tests (colocated)

<!-- SKILLS-INDEX-START -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/commit:{SKILL.md}|skills/commit-pr:{SKILL.md}|skills/conventional-commits:{SKILL.md}|skills/openspec-apply-change:{SKILL.md}|skills/openspec-archive-change:{SKILL.md}|skills/openspec-explore:{SKILL.md}|skills/openspec-propose:{SKILL.md}|skills/prettier:{SKILL.md}|skills/skill-creator:{SKILL.md,SKILL-TEMPLATE.md}|commands:{apply.md,archive.md,explore.md,propose.md}
<!-- SKILLS-INDEX-END -->
