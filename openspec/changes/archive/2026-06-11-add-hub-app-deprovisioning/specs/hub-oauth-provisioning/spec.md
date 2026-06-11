## MODIFIED Requirements

### Requirement: Single-owner OAuth provisioning

The HUB `create-app` use case SHALL be the ONLY route that provisions OAuth clients for satellite
applications, and the HUB `delete-app` use case SHALL be the ONLY route that deprovisions them. No
other code path SHALL create OR hard-delete an `OAuthApplication` + `OAuthClient` + pivot triple on
behalf of a satellite app. Both provisioning and deprovisioning SHALL go exclusively through the
cross-BC write port; the HUB handlers SHALL inject only the port token and never import an
`@app/o-auth` service or repository directly (HR-BRIDGES-001). This two-directional single ownership
guarantees there is no drift between the HUB catalog and the real OAuth identities: every satellite
`OAuthApplication` is born from a HUB registration and dies from a HUB deletion. (The deprovisioning
side is specified in full in the `hub-app-deprovisioning` capability.)

#### Scenario: Provisioning routes through the port

- **WHEN** a `HubApp` is registered
- **THEN** the OAuth triple is created by the provisioning adapter invoked through the port token
- **AND** the HUB create handler holds no direct reference to any `@app/o-auth` service

#### Scenario: Deprovisioning routes through the port

- **WHEN** a `HubApp` is deleted
- **THEN** the OAuth identity is torn down by the same adapter invoked through the port token's
  `deprovision` method
- **AND** the HUB delete handler holds no direct reference to any `@app/o-auth` service or repository

#### Scenario: No second route creates or deletes satellite OAuth identities

- **WHEN** any code other than the HUB create-app / delete-app use cases attempts to create or
  hard-delete a satellite `OAuthApplication` + `OAuthClient` + pivot
- **THEN** no such route exists — the hexagonal boundary keeps `@app/hub` from importing `@app/o-auth`,
  and the adapter is the single owner of the create/delete orchestration
