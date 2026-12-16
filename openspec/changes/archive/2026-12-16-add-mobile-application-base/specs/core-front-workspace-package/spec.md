# Spec Delta

## ADDED Requirements

### Requirement: The package serves the web and mobile applications
`packages/core-front` SHALL contain the code that both `frontend` and `mobile` use, and MUST NOT depend on a UI library, on browser storage or on the configuration of an application.

#### Scenario: Forbidden dependency
- **WHEN** a file of the package imports Spartan, Ionic, Capacitor or an application `environment`
- **THEN** an automated check fails and names the file

#### Scenario: Web surface unchanged
- **WHEN** code moves from `frontend/src/@aurora` to the package
- **THEN** every existing `@aurora` import of the web application still resolves

### Requirement: Peers resolve once for each consumer
Every peer declared by `packages/core-front` MUST resolve to one physical copy when it is checked from `frontend` and when it is checked from `mobile`.

#### Scenario: Fork in the mobile application
- **WHEN** `mobile` declares a range that resolves a shared peer to a second copy
- **THEN** the peer check fails and names the peer and the consumer
