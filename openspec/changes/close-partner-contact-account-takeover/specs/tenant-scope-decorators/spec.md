## ADDED Requirements

### Requirement: An eager-loaded relation is scoped to the caller's tenant scope

A read that eager-loads a relation SHALL apply the tenant predicate to that relation's rows whenever the relation is DECLARED as tenant-scoped for that endpoint. The predicate applied to a relation follows the same semantics the capability already defines for the root table: a scalar or a multi-valued tenant column, an optional NULL-is-global widening, and a fail-closed empty scope.

The existing requirement "A read on a tenant-scoped aggregate returns only rows inside the caller's tenant scope" constrains the ROOT table only. This requirement extends the guarantee to the traversal, because a caller that cannot read a row directly SHALL NOT read it as a child of a row it can read.

A relation is scoped only when BOTH conditions hold: the endpoint DECLARES that relation as tenant-scoped, AND the caller actually requested it. An undeclared relation is left untouched, so this requirement never silently changes the meaning of an endpoint that was not reviewed. A declared relation the caller did not request SHALL NOT be added to the response, so the shape of the response is decided by the caller, never by the scoping.

The caller's own filter on a relation SHALL be combined with the relation's tenant predicate under a conjunction, never replaced by it and never placed as one operand of a caller-supplied disjunction. This mirrors the requirement "The caller's own filter can narrow the tenant scope but never widen or cancel it", applied one level down.

The declaration SHALL be OPTIONAL. An endpoint that declares no tenant-scoped relation behaves exactly as it does today.

#### Scenario: A child row outside the caller's scope is not returned through a relation
- **GIVEN** a caller whose tenant scope is `{T1}`, a parent row in `T1`, and two child rows of that parent, one in `T1` and one in `T2`
- **WHEN** the caller reads the parent and requests the child relation, which the endpoint declares as tenant-scoped
- **THEN** the parent SHALL be returned
- **AND** only the child in `T1` SHALL appear under the relation
- **AND** the child in `T2` SHALL NOT appear, nor SHALL any of its properties

#### Scenario: A caller filter on the relation narrows but does not widen
- **GIVEN** a caller whose tenant scope is `{T1}` and children in `T1` and `T2`
- **WHEN** the caller requests the relation with a filter of its own, including one naming the tenant property of the child
- **THEN** the relation's tenant predicate SHALL still be applied
- **AND** no child outside `T1` SHALL be returned

#### Scenario: A caller disjunction on the relation stays inside the scope
- **GIVEN** a caller whose tenant scope is `{T1}` and children in `T1` and `T2`
- **WHEN** the caller requests the relation with a disjunction of two or more predicates, none of which mentions the tenant property
- **THEN** every returned child SHALL belong to `T1`
- **AND** no operand of the caller's disjunction SHALL be evaluated free of the relation's tenant predicate

#### Scenario: A relation the caller did not request is not added
- **GIVEN** an endpoint that declares a relation as tenant-scoped
- **WHEN** the caller reads without requesting that relation
- **THEN** the response SHALL NOT contain the relation
- **AND** the response SHALL be identical to the response the same read produced before the declaration existed

#### Scenario: An undeclared relation is left untouched
- **GIVEN** an endpoint that declares one relation as tenant-scoped and eager-loads a second, undeclared relation
- **WHEN** the caller requests both relations
- **THEN** the declared relation SHALL be scoped
- **AND** the undeclared relation SHALL be returned unchanged

#### Scenario: An empty tenant scope matches no child
- **GIVEN** a caller whose tenant scope is empty
- **WHEN** the caller reads a parent and requests a declared tenant-scoped relation
- **THEN** the relation SHALL contain no rows
- **AND** the outcome SHALL NOT be an unrestricted read

### Requirement: Relation scoping is declared at the transport layer, alongside the root declaration

The declaration of which relations are tenant-scoped SHALL live at the SAME enforcement boundary the capability already names for the root predicate — the transport layer, next to the endpoint's own tenant declaration — and SHALL NOT live in the persistence layer.

This keeps one reviewable place per endpoint. A reader of an endpoint SHALL be able to see, without leaving that file, both which table and which relations the endpoint scopes.

An internal caller that bypasses the transport layer remains uncovered, exactly as the requirement "The enforcement boundary is the transport layer, and the spec says so" already states for the root predicate.

#### Scenario: The declaration is visible on the endpoint
- **WHEN** a reader opens an endpoint that scopes a relation
- **THEN** the relation's name and the tenant property it is scoped by SHALL be declared on that endpoint
- **AND** no persistence-layer file SHALL need to be read to know which relations that endpoint scopes

#### Scenario: An internal call is not covered
- **GIVEN** application code that reads the aggregate without going through the transport layer
- **WHEN** it eager-loads the relation
- **THEN** no relation tenant predicate SHALL be applied
- **AND** the spec SHALL NOT claim that path is protected
