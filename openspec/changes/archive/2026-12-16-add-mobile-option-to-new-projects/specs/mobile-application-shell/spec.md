# Spec Delta

## ADDED Requirements

### Requirement: Generated projects receive the mobile workspace only on request
A project created by the CLI SHALL receive the mobile workspace, its scripts and its skill only when it asks for the mobile application, and an upgrade MUST NOT add them to a project that did not ask.

#### Scenario: Base template content
- **WHEN** the packager produces the base project template
- **THEN** that template contains no mobile workspace, script, skill or dependency, and installs without errors

#### Scenario: Shared development scripts
- **WHEN** a script that every project receives also serves the mobile workspace, as the one that assigns the development ports does
- **THEN** it checks that the workspace exists, and behaves as before in a project without it

## REMOVED Requirements

### Requirement: Generated projects do not receive the mobile workspace
**Reason**: The CLI now supports the mobile application as an option of `catalyst new`.
**Migration**: "Generated projects receive the mobile workspace only on request" replaces it; a project without the option behaves as before.
