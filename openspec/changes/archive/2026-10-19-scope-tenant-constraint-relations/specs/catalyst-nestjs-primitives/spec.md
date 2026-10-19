## MODIFIED Requirements

### Requirement: SKILL.md documents the tenant decorators' contract

The body of `SKILL.md` MUST include a dedicated section for the two tenant decorators that states, at
minimum:

- the arguments each one takes (the tenant property name, the column shape, and the positional indices
  of the argument each operates on plus the account), and that a generated module receives them filled
  in by the generator rather than relying on defaults;
- for `@TenantConstraint`, the relation contract: it receives the aggregate's field schema, the relations
  declared traversable (`relationship.traversableInTenantScope` in the YAML) and the position of every
  caller-controlled query input; it rejects with a 400 — never strips — every relation path not
  declared, across `where`, `relations`, dotted `order`, dotted aggregation paths, the aggregated field
  argument and the client `constraint`; a declared relation is crossed one hop only; and a module that
  declares nothing rejects every relation;
- that the account is typed structurally — the decorators live in a package that MUST NOT import an IAM
  type, so the parameter is a shape carrying the caller's derived tenant list, not an IAM aggregate;
- that both fail closed: a missing principal is an error, and an empty tenant scope means "nothing",
  never "everything";
- that the enforcement boundary is the transport layer, so an internal caller that bypasses the
  resolver or controller is NOT scoped by them;
- a pointer to the `tenant-scope-decorators` capability spec for the behavioral contract, so the skill
  does not restate scenarios that live there.

The section MUST NOT describe the decorators as a persistence-level or database-level guarantee, and
MUST NOT describe a declared traversable relation as tenant-scoped.

#### Scenario: AI asked how to scope a module by tenant

- **WHEN** the AI reads `SKILL.md` to add tenant scoping to a module
- **THEN** the tenant section states the decorator arguments, the structural account type, the
  fail-closed behavior, and the transport-layer boundary
- **AND** it points to the `tenant-scope-decorators` capability spec rather than repeating its scenarios

#### Scenario: AI checks whether an internal caller is scoped

- **WHEN** the AI asks whether a cross-context service call is tenant-scoped by these decorators
- **THEN** `SKILL.md` answers no, and names the transport layer as the enforcement point

#### Scenario: AI needs a relation in a tenant-scoped screen

- **WHEN** the AI asks why a tenant-scoped read answers 400 to a `relations` or dotted `order` entry
- **THEN** `SKILL.md` names the deny-by-default relation contract and the YAML key that declares a
  relation traversable one hop
