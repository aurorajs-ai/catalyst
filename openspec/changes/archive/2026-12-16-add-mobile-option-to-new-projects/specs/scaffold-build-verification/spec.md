# Spec Delta

## ADDED Requirements

### Requirement: Continuous integration verifies a project with the mobile application
CI MUST, on every pull request that touches the mobile workspace, its template or what `catalyst new` reads, assemble a project with `--mobile` using the CLI built from that commit, install `identity`, and run the mobile build and the mobile tests. The job that assembles a project without the option MUST check that it has no mobile workspace.

#### Scenario: The mobile application does not compile
- **WHEN** the mobile build of the assembled project fails
- **THEN** the job fails at that named step

#### Scenario: The choice survives an upgrade
- **WHEN** `catalyst upgrade` runs in the assembled project with the same CLI
- **THEN** it reports that the project is up to date and `mobile/` is still present

#### Scenario: The committed mobile template is stale
- **WHEN** a pull request changes `mobile/` and does not regenerate its template
- **THEN** the template drift check fails
