## ADDED Requirements

### Requirement: A data hand-off with no answer uses a declaration and a collector, not a port

When a bounded context only hands data to another bounded context and expects no answer, the
dependency SHALL be broken with a declaration and a collector, not with a port. Registering its IAM
bounded context and permissions is one case. Contributing report cubes is another. The contributing
bounded context provides a framework-owned declaration value in its own module. The receiving bounded
context discovers every declaration at boot. Neither bounded context imports the other.

When a bounded context needs an answer at runtime, the dependency SHALL stay a port in `@bridges/` with
an adapter in the supplier (HR-BRIDGES-002). One example is `o-auth` reading the impersonation
deny-list from the `tools` key-value store. That dependency is real, and the package that carries the
consumer SHALL also carry the supplier.

The skill `catalyst-cross-bounded-context-ports` SHALL document this boundary in its own section, with
both examples. The doc comment of the core-back declaration class SHALL state the same boundary.

#### Scenario: A hand-off with no answer is not modelled as a port

- **WHEN** a bounded context needs only to register data in another bounded context and reads nothing back
- **THEN** it provides a declaration value in its own module
- **AND** no port, token, adapter or bridge provider is created for that hand-off

#### Scenario: A runtime read stays a port

- **WHEN** a bounded context reads a value from another bounded context while serving a request
- **THEN** it injects a port token whose adapter lives in the supplier's `@bridges/<supplier-bc>/`
- **AND** the package that distributes the consumer also distributes the supplier

#### Scenario: The skill documents the boundary

- **WHEN** `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` is read
- **THEN** it contains a section that states when to use a declaration and a collector and when to use a port, with the IAM registration and the `o-auth` deny-list read as examples
- **AND** it no longer cites `IAM_BOUNDED_CONTEXT_SEEDER` or `IAM_PERMISSION_SEEDER` as live examples
