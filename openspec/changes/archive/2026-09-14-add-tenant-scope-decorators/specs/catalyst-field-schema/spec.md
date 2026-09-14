## ADDED Requirements

### Requirement: query-statement.md states that the constraint argument is caller-supplied by default

The `queryStatement` vs `constraint` section of `references/query-statement.md` MUST state that BOTH
arguments arrive from the request on a generated endpoint — the generated resolver exposes the
constraint as `@Args('constraint')` and the generated controller takes it from the body — and MUST NOT
describe the constraint as "server-side scope … forwarded unchanged" without that qualification. The
current wording asserts a security property the code does not provide, and a reader who trusts it will
treat a caller-controlled input as trusted.

The section MUST then state what DOES make the constraint a server-side scope: a decorator on the
operation replaces that argument with a server-composed statement before the method body runs.
`@TenantConstraint()` is that mechanism for tenant scoping; the section MUST point to the
`tenant-scope-decorators` capability for its contract rather than restating it.

The section MUST keep, and MUST NOT weaken, the existing statement that the merge combines a non-empty
`where` on both sides under a conjunction and never wholesale-replaces one with the other — that is the
property the tenant predicate depends on.

The file exists in two byte-identical copies: the skill's own at
`backend/.claude/skills/catalyst-field-schema/references/query-statement.md` and the scaffold template at
`packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/query-statement.md`.
Both MUST be updated together; a generated project that inherits the stale copy inherits the false claim.

#### Scenario: AI reads the section to decide whether it can trust the constraint

- **WHEN** the AI reads the `queryStatement` vs `constraint` section
- **THEN** it learns that the constraint is caller-supplied on a generated endpoint
- **AND** it learns that a decorator replacing the argument is what turns it into a server-side scope

#### Scenario: The section names the tenant mechanism without restating it

- **WHEN** the section is read for how tenant isolation is applied
- **THEN** it names `@TenantConstraint()` and points to the `tenant-scope-decorators` capability
- **AND** it does not duplicate that capability's scenarios

#### Scenario: Both copies carry the same text

- **WHEN** the skill copy and the scaffold template copy are compared
- **THEN** they are identical
