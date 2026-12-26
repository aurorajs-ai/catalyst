# Spec Delta

## MODIFIED Requirements

### Requirement: Data-change auditing can be switched off globally with an environment variable

The backend SHALL read `AUDITING_DATA_CHANGE_ENABLED` once at boot: absent or `true` enables auditing, `false` disables it and logs one boot line saying so, any other value fails the boot. Disabled, no repository writes an audit record; `auditing.isActive` declarations are unchanged and the retention purge keeps running. No runtime setting (such as a key-value key) SHALL switch auditing off, and the backend SHALL accept no other variable name for this switch. Implements BR-AUDITING-DATA-CHANGE-005.

#### Scenario: Auditing is enabled by default

- **GIVEN** a backend booted without `AUDITING_DATA_CHANGE_ENABLED`
- **WHEN** an audited entity is updated
- **THEN** a data-change record of the update exists

#### Scenario: Disabled auditing writes no record

- **GIVEN** a backend booted with `AUDITING_DATA_CHANGE_ENABLED=false`
- **WHEN** an audited entity is created, updated and deleted
- **THEN** the entity writes succeed
- **AND** no data-change record is written

#### Scenario: The disabled state is visible at boot

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=false`
- **WHEN** the backend boots
- **THEN** the boot log holds exactly one line stating that data-change auditing is disabled

#### Scenario: An invalid value fails the boot

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=yes`
- **WHEN** the backend boots
- **THEN** the boot fails with an error naming `AUDITING_DATA_CHANGE_ENABLED` and the value `yes`

#### Scenario: The purge keeps running while auditing is disabled

- **GIVEN** `AUDITING_DATA_CHANGE_ENABLED=false`, retention `30` and records created 31 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist
