# framework-solution-boundary Specification

## Purpose
TBD - created by archiving change consolidate-core-back-into-monorepo. Update Purpose after archive.
## Requirements
### Requirement: Framework code must not import solution code

Code under `packages/core-back/` MUST NOT import from `backend/src/@app/`. The dependency direction is one-way: the solution consumes the framework, never the reverse. While the two lived in separate repositories this was guaranteed physically; sharing a repository removes that guarantee, so it becomes a lint-enforced rule instead. This mirrors the direction `HR-PORTS-001` establishes for `@aurora ↔ app` at the layer boundary, applied here at the package boundary.

#### Scenario: An import from solution code is rejected

- **WHEN** a file under `packages/core-back/` imports a module under `backend/src/@app/`
- **THEN** linting fails with an error naming the offending import and explaining that the framework package cannot depend on solution code

#### Scenario: Imports inside the package are unaffected

- **WHEN** a file under `packages/core-back/` imports another file from the same package
- **THEN** linting passes

#### Scenario: The backend keeps consuming the package normally

- **WHEN** a file under `backend/src/` imports `@aurorajs.dev/core-back`
- **THEN** linting passes, because the constraint applies only in the framework-to-solution direction

### Requirement: The boundary is enforced by an automated gate

The boundary rule MUST be exercised by an automated check that no one has to opt into, and continuous integration MUST run that check on every pull request touching the package or the files that determine how it resolves.

Neither existing lint invocation can serve as that gate. `pnpm back:lint` globs `{src,apps,libs,test}/**` relative to `backend/`, so it never visits `packages/core-back/**` and would evaluate the rule against nothing. The package's own lint does visit those files, but is already red for unrelated reasons: measured non-destructively (`eslint --no-fix "src/**/*.ts"` from the package) it reports 132 errors, 128 of them auto-fixable. The package's `lint` script carries `--fix`, so the 4 errors it prints are what survives a rewrite of the sources, not what the tree contains. Either way a boundary violation would land inside a command that is already red and teaches everyone to ignore it. The gate is therefore a dedicated check — `pnpm test:boundary` — that lints one generated fixture and asserts this one rule fires.

#### Scenario: The rule is exercised rather than assumed

- **WHEN** `pnpm test:boundary` runs
- **THEN** it writes a file under `packages/core-back/src/` that imports solution code, spawns ESLint over it from the package directory, and fails unless the boundary rule reports an error naming that import

#### Scenario: Continuous integration runs the guard unattended

- **WHEN** a pull request modifies files under `packages/core-back/`, `backend/package.json`, or the workspace's resolution files
- **THEN** the workflow running the package's suite also runs the boundary guard, and a violation fails the pull request
