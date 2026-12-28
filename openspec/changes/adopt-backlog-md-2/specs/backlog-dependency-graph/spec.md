## REMOVED Requirements

### Requirement: Flat-list view of open-task dependencies

**Reason**: Backlog.md 2 ships the view itself, computed on each call.

**Migration**: Read it with `backlog task flow`, the Flow view of `backlog browser`, or `V` on the terminal
board.

### Requirement: On-demand query of the view

**Reason**: `backlog task flow --json` is the interface an automated consumer reads.

**Migration**: Replace `pnpm backlog:graph` with `backlog task flow`.

### Requirement: Graph-holder task mirrors the view

**Reason**: The holder existed because the 1.x board showed no dependency. The flow counts it as open work.

**Migration**: Archive the task that carries `board:graph` and remove the label from `.backlog/config.yml`.

### Requirement: The graph workflow refreshes the holder on every board push to main

**Reason**: There is no holder to refresh.

**Migration**: Delete `.github/workflows/backlog-graph.yml`.

### Requirement: The graph workflow neither loops nor runs concurrently

**Reason**: The workflow is removed.

**Migration**: None.
