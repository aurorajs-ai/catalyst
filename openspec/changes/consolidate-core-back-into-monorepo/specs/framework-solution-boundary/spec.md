## ADDED Requirements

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

### Requirement: The boundary is checked by the existing lint invocation

The boundary rule MUST be evaluated by the lint command the project already runs, not by a separate opt-in step, so that a violation is caught by the same gate that already enforces the cross-bounded-context rules.

#### Scenario: A violation is caught without extra commands

- **WHEN** the project's standard lint command runs over a tree containing a violating import
- **THEN** it exits non-zero and reports the boundary violation
