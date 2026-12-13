# Spec Delta

## MODIFIED Requirements

### Requirement: Every shipped test file has a runner that runs it

The emitted `test:catalog` script MUST cover every copied catalog subtree that ships tests —
`scripts/_catalog-runtime/`, `scripts/harness-rules/` and `scripts/business-rules/` — so no shipped test
file is distributed without a runner. Shipping a test nobody runs is the same defect this change fixes,
one level down: an asset that looks like a safety net while being inert.

#### Scenario: The harness-rules suite runs

- **WHEN** `pnpm test:catalog` runs in this repository or in a scaffolded app
- **THEN** it executes the test files of `scripts/_catalog-runtime/` AND of `scripts/harness-rules/`

#### Scenario: The business-rules suite runs

- **WHEN** `pnpm test:catalog` runs in this repository or in a scaffolded app
- **THEN** it also executes the test files of `scripts/business-rules/`

#### Scenario: Each copied subtree ships its own tests

- **WHEN** the emitted `scripts/_catalog-runtime/`, `scripts/harness-rules/` and
  `scripts/business-rules/` are inspected
- **THEN** each contains at least one `*.test.*` file
