# Proposal

Backlog task: T-531. Tier Medium.

## Why

`AUDITING_ENABLED` reads as the switch of all auditing, but it only disables the data-change log.
`HTTP_MONITORING_ENABLED` does not say that it belongs to auditing. A person who sets
`AUDITING_ENABLED=false` can believe that both logs are off while HTTP communications are still
recorded.

## What Changes

- **BREAKING**: `AUDITING_ENABLED` becomes `AUDITING_DATA_CHANGE_ENABLED`.
- **BREAKING**: `HTTP_MONITORING_ENABLED` becomes `AUDITING_HTTP_COMMUNICATION_ENABLED`.
- Each key now carries the name of its module of the `auditing` bounded context.
- The behaviour of each switch does not change: absent or `true` records, `false` disables with one
  boot warning, any other value fails the boot with an error that names the key.
- The backend does not read the old names. There is no alias and no detection of an old key.
- The manifest of the `tools` package declares the two new keys with the value `true`.
- The CLI changelog tells every environment how to migrate.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `data-change-audit-log`: the environment variable that switches data-change auditing off has a new
  name, and it is the only accepted one.
- `auditing-http-communication`: the environment variable that switches HTTP monitoring off has a new
  name, and it is the only accepted one.

## Processes affected

None

## Business rules affected

- BR-AUDITING-DATA-CHANGE-005 — mantiene. The invariant is the same (one server-side switch, read at
  boot); the rule text takes the new variable name in this change (design D3).
- BR-AUDITING-DATA-CHANGE-004 — mantiene. Its case 9 cites the variable and takes the new name.
- BR-AUDITING-HTTP-COMMUNICATION-005 — mantiene. Same treatment as BR-AUDITING-DATA-CHANGE-005.

## Harness rules applicable

- HR-BARRELS-002 — COMPLY: the parsers stay in the `adapters` sub-barrel of their module.
- HR-BARRELS-005 — COMPLY: the providers keep the import through the sub-barrel.
- HR-BRIDGES-004 — COMPLY: the switch is still resolved in `@bridges/providers/`.
- HR-ACL-002 — COMPLY: no cast is added to production code.
- HR-CODEGEN-001 — COMPLY: no generated file changes.
- HR-PERSISTENCE-001 — COMPLY: no persistence code changes.
- HR-FLOWS-001 — COMPLY: no protocol flow changes.

## Impact

- Backend: `@bridges/auditing/`, the two providers in `@bridges/providers/`, the comments of the two
  retention services and the acceptance tests of auditing.
- Package manifest: `blueprint/packages/tools.yaml`, and the CLI mirror that the packager regenerates.
- Every deployed environment: an old key with `false` has no effect after the upgrade, so its log
  starts to record again. The next CLI release must be a major version.
- Documentation: `blueprint/auditing/CONTEXT.md`, the `catalyst-tools` skill and the pages of the docs
  project that name the old keys.
