## MODIFIED Requirements

### Requirement: Queues are inspectable only via explicit registration in queue-manager

The `queue-manager` BC SHALL own a single-source registry of inspectable queue names: one static list in its registry providers, with one name entry and one retention entry (completed and failed job retention) per queue. The registry lists `sap-sync`, `business-partner-portal-document-extraction` and `sap-pull`. The panel MUST enumerate only the queues present in that registry (no Redis key-scanning, no central registry file). A bounded context that adds a queue MUST add its name entry and its retention entry to that list.

#### Scenario: A registered queue is visible to the panel

- **WHEN** `sap-pull` is listed in the `queue-manager` registry
- **THEN** that queue appears in the panel's queue list

#### Scenario: An unregistered queue is not surfaced

- **WHEN** a queue exists in Redis but its name is not in the `queue-manager` registry
- **THEN** the panel does not list it

#### Scenario: Every registered queue carries a retention entry

- **WHEN** the registry is built
- **THEN** each queue name in the list has a retention entry holding its completed-job and failed-job retention policy
