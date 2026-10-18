## MODIFIED Requirements

### Requirement: Deployment provider is declared, never inferred
`catalyst provision` and `catalyst provision audit` SHALL read the deployment provider from `deployment.provider` in the root `aurora.yaml`. The only accepted value is `coolify`. When the key is absent or holds any other value, both commands MUST fail before any network or remote action, with an error that names the key and lists the accepted values. Commands that do not provision (`deploy`, `env`, `sheets`, `pipeline`) MUST NOT require the key.

#### Scenario: Missing provider
- **WHEN** the developer runs `catalyst provision` with an `aurora.yaml` that has no `deployment.provider`
- **THEN** the command exits non-zero without contacting any server, and the error names `deployment.provider` and the value `coolify`

#### Scenario: Unknown provider
- **WHEN** `deployment.provider` is `azure`
- **THEN** the command exits non-zero before any remote action, and the error lists the accepted values

#### Scenario: Retired Plesk provider
- **WHEN** `deployment.provider` is `plesk` and the developer runs `catalyst provision` or `catalyst provision audit`
- **THEN** the command exits non-zero before any remote action, the error names `deployment.provider` and the value `coolify`, and no DNS, hosting or CI/CD operation runs

#### Scenario: Other commands unaffected
- **WHEN** the developer runs `catalyst deploy --env dev --dry-run` with an `aurora.yaml` that has no `deployment` section
- **THEN** the command behaves exactly as before this change

## REMOVED Requirements

### Requirement: Plesk provisioning is unchanged
**Reason**: The owner retired Plesk as a deployment target (T-160, T-160.2). Coolify is the only provider `catalyst provision` supports, and the CLI no longer ships the Plesk DNS, hosting and CI/CD sequence.
**Migration**: Declare `deployment.provider: coolify` with the Coolify declarations that the requirement "Coolify deployment declaration is validated" lists, and provision the server with `catalyst provision`. Remove the Plesk-only keys (`ftp_login`, `startup_file`, `dns_record_type`, `dns_value`, `server.plan`) from `aurora.yaml`; the CLI ignores them.
