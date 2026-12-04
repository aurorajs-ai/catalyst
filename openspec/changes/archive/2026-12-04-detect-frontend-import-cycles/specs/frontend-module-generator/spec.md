# Spec Delta

## ADDED Requirements

### Requirement: Generated resolvers import list-configs without closing a barrel cycle

A generated `<module>.resolvers.ts` SHALL import the `<X>_LIST_CONFIG` of a relationship's target module from that module's `data-access` sub-barrel when the target is ANOTHER module (HR-BARRELS-005 case 2), never from its root barrel. When the target is the resolver's OWN module (a self-referential relationship), the resolver SHALL import the list-config through the relative intra-module path `./<module>.list-config` (HR-BARRELS-005 case 6), never through a barrel that re-exports the resolver itself. A list-config symbol SHALL be imported once, whatever the number of relationships or resolvers that use it.

#### Scenario: Relationship to another module uses its data-access sub-barrel
- **WHEN** the resolver of `iam/account` has a relationship to `iam/tenant`
- **THEN** it imports `TENANT_LIST_CONFIG` from `'../../tenant/data-access'`

#### Scenario: Self-referential relationship uses the intra-module path
- **WHEN** the resolver of `iam/tenant` has the relationship `parentId` to `iam/tenant`
- **THEN** it imports `TENANT_LIST_CONFIG` from `'./tenant.list-config'`
- **AND** no import specifier of the file resolves to `tenant/data-access/index.ts` or `tenant/index.ts`

#### Scenario: Own list-config imported once
- **WHEN** the resolver of a self-referential module also emits its list resolver
- **THEN** the file holds exactly one import of its own `<X>_LIST_CONFIG`
