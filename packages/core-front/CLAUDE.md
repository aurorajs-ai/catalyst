# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this
repository.

## Project Overview

`@aurorajs.dev/core-front` is an NPM library package providing shared Angular infrastructure
(pipes, decorators, the Query DSL vocabulary) for Aurora frontend projects. It is not a standalone
application — it is consumed by Aurora-based frontend projects as `@aurorajs.dev/core-front`.

These instructions govern working INSIDE this package while developing it in the monorepo, under
human direction in an interactive session. They never reach a downstream consumer: a published
install only ever sees `dist/`, which does not contain this file.

## Commands

```bash
# Build (Angular Package Format, via ng-packagr)
pnpm --filter @aurorajs.dev/core-front build

# Run all tests
pnpm --filter @aurorajs.dev/core-front test

# Run a single test file
pnpm --filter @aurorajs.dev/core-front exec jest --testPathPatterns="path/to/file.spec.ts" --no-coverage

# Run tests with coverage
pnpm --filter @aurorajs.dev/core-front test:cov

# Format
pnpm --filter @aurorajs.dev/core-front format

# Lint with autofix
pnpm --filter @aurorajs.dev/core-front lint
```

## Testing

- Jest 30 with ts-jest. Test files use `*.spec.ts` suffix, colocated with source files.
- `rootDir: "src"` — Jest only looks inside `src/`.

## Architecture

### `src/` layout

- `domain/pipes/` — Angular pipes (`EnumOrderPipe` — imports `Pipe`/`PipeTransform` from
  `@angular/core`).
- `domain/decorators/` — Angular decorators (`@BlurActiveElement`).
- `domain/persistence/query-dsl/` — the Query DSL vocabulary (`Operator`, `QueryStatement`) shared
  with `@aurorajs.dev/core-back`'s query-building layer.
- `domain/authentication/` — PKCE generation and JWT claim readers. No storage: the application
  keeps the credentials.
- `domain/graphql/` — extraction of displayable messages from GraphQL errors. Takes a structural
  `GraphQLErrorLike`, so the package does not depend on `graphql`.
- `domain/dates/` — the display formats of Aurora `date` and `dateTime` values.
- `domain/i18n/` — `resolveI18nValue`; the base language is a parameter.
- Barrel exports throughout: every directory has `index.ts`; the public surface is `src/index.ts`.

### Build

- `ng-packagr` (Angular Package Format) builds this package; `ng-package.json` is the build config
  (`entryFile: src/index.ts`, `dest: dist`).
- The published artifact is symlinked from `packages/core-front/dist` via `publishConfig.directory`
  in `package.json` — never hand-mirror `main`/`module`/`exports` at the package root; `ng-packagr`
  already generates a correct `dist/package.json`.

## TypeScript

- `strict: true` in `tsconfig.json`. Decorators enabled (`emitDecoratorMetadata`,
  `experimentalDecorators`) for Angular's DI metadata.
- `tsconfig.lib.json` extends the base with `angularCompilerOptions.compilationMode: "partial"` —
  ng-packagr's Ivy partial compilation for a publishable library.

## Commit Conventions

Conventional Commits, enforced from the MONOREPO ROOT: the root `commitlint.config.js` and the root
husky hook govern every commit in the repository, including those touching this package. Allowed
types:
`feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`, `perf`, `ci`, `build`, `revert`.

## File Naming

- `*.pipe.ts` — Angular pipes
- `*.decorator.ts` — Angular decorators
- `*.spec.ts` — Tests (colocated)
