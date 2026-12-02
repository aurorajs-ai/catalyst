# Spec Delta

## ADDED Requirements

### Requirement: The session surface exposes the account's direct tenants

The `CurrentAccountService` port SHALL expose the session account's DIRECT tenants (id and name) as a `tenants` signal, never the descendants that `dTenants` may add. The IAM-coupled adapter MUST populate it from `iamMeAccount`, whose selection MUST request `tenants { id name }`. The anonymous adapter SHALL expose an empty list. The `@aurora` framework keeps only the abstraction (HR-PORTS-001).

#### Scenario: Account with two direct tenants

- **GIVEN** an account assigned to tenants `T1` and `T2`, with `hasAddChildTenants` true and a child tenant `C` of `T1`
- **WHEN** the session loads
- **THEN** `tenants` holds `T1` and `T2` with their names, and not `C`

#### Scenario: Before the load resolves

- **WHEN** the session has not loaded yet
- **THEN** `tenants` is empty

#### Scenario: Without IAM

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** `tenants` is empty and no query is issued
