# frontend-import-cycle-guard Specification

## Purpose

Keep runtime import cycles out of the frontend source, because a cycle can make a standalone component reach another component's `imports:` as `undefined` and break a screen with NG0919 while the compiler and the unit tests stay green.

## Requirements

### Requirement: The frontend workspace reports runtime import cycles

The frontend workspace SHALL provide a `cycles` script that analyses every `.ts` file under `frontend/src/`, resolves the workspace TypeScript path aliases, and exits non-zero when it finds at least one import cycle. Imports that exist only at type level (`import type`, type-only specifiers) SHALL NOT count, because they are erased before runtime. The analysis tool SHALL be a `devDependency` pinned to an exact version and recorded in the lockfile, never fetched at run time.

#### Scenario: A runtime cycle fails the check
- **WHEN** `a.ts` imports a value from `b.ts` and `b.ts` imports a value from `a.ts`
- **THEN** `cycles` exits non-zero and names both files of the cycle

#### Scenario: A type-only cycle passes the check
- **WHEN** `a.ts` imports a value from `b.ts` and `b.ts` imports only a type from `a.ts`
- **THEN** `cycles` exits zero

#### Scenario: The tool version is reproducible
- **WHEN** a developer runs `cycles` after `pnpm install --frozen-lockfile`
- **THEN** the analysis runs the version recorded in the lockfile, with no network download

### Requirement: The pre-commit hook blocks a commit that leaves a cycle

The shared Husky `pre-commit` hook SHALL run `cycles` when the commit stages at least one `.ts` file under `frontend/src/`, and SHALL abort the commit when `cycles` exits non-zero. When no such file is staged, the hook SHALL NOT run the analysis. The hook SHALL be identical in the monorepo and in the scaffold that `catalyst new` and `catalyst upgrade` deliver.

#### Scenario: A commit that closes a cycle is refused
- **WHEN** a developer commits a frontend `.ts` change that closes a runtime import cycle
- **THEN** the commit is aborted and the hook output names the cycle

#### Scenario: A commit without frontend TypeScript skips the analysis
- **WHEN** a commit stages only backend or documentation files
- **THEN** the hook does not run `cycles`

#### Scenario: A scaffolded project receives the same gate
- **WHEN** a project is created with `catalyst new`
- **THEN** its `.husky/pre-commit` and its frontend `cycles` script are the same as the monorepo's

### Requirement: Catalyst ships frontend source with no runtime cycle

The monorepo `frontend/src/`, the frontend package templates, and the frontend of a fresh `catalyst new` application with the `identity` package SHALL contain zero runtime import cycles, so the gate is blocking from its first commit.

#### Scenario: A fresh application is clean
- **WHEN** `cycles` runs in a fresh `catalyst new` application after `catalyst add identity`
- **THEN** it exits zero
