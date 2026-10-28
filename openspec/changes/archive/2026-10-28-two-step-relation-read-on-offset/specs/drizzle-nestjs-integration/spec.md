## ADDED Requirements

### Requirement: Pool connections run with JIT disabled

The pool that `DrizzleConfigModule` builds SHALL open every connection with PostgreSQL JIT
compilation disabled. Transactional list and detail queries do tens of milliseconds of real work, and
JIT compilation added 575 to 861 ms to each of them at 60 000 rows. Analytic queries that benefit
from JIT SHALL use a pool of their own, as the report engine does.

#### Scenario: Every pool connection disables JIT

- **WHEN** the module builds the pool from `ConfigService`
- **THEN** each connection of that pool starts with the PostgreSQL setting `jit=off`
