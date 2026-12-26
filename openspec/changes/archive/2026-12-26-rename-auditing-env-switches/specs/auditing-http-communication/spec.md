# Spec Delta

## MODIFIED Requirements

### Requirement: HTTP monitoring can be switched off with an environment variable

The backend SHALL read `AUDITING_HTTP_COMMUNICATION_ENABLED` once at boot. Absent or `true` enables
recording. `false` disables it and logs one boot line saying so. Any other value SHALL fail the boot,
naming the variable. When disabled, monitored clients SHALL still make the real call and SHALL record nothing.
The switch SHALL NOT affect data-change auditing or the retention purge. The backend SHALL accept no
other variable name for this switch. Implements BR-AUDITING-HTTP-COMMUNICATION-005.

#### Scenario: Disabled monitoring records nothing

- **GIVEN** a backend booted with `AUDITING_HTTP_COMMUNICATION_ENABLED=false`
- **WHEN** a monitored client makes a call
- **THEN** the call returns its normal result and no communication record is written

#### Scenario: Invalid value fails the boot

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=yes`
- **WHEN** the backend boots
- **THEN** the boot fails with an error naming `AUDITING_HTTP_COMMUNICATION_ENABLED` and the value `yes`

#### Scenario: Data-change auditing is independent

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=false` and `AUDITING_DATA_CHANGE_ENABLED` absent
- **WHEN** an audited entity is updated
- **THEN** a data-change record of the update exists

#### Scenario: The purge keeps running while disabled

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=false`, retention `30` and records created 31 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist
