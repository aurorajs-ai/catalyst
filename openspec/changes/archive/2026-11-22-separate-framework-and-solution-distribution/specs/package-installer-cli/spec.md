# Spec Delta

## REMOVED Requirements

### Requirement: The production-planning package SHALL install on top of identity and carry its own cross-BC adapter

**Reason**: `production-planning` is a client solution owned by Tradichem; the CLI no longer ships it and catalyst no longer holds its source (T-414).

**Migration**: Tradichem keeps the bounded context as project code: drop `production-planning` from its `aurora.lock.yaml`, upgrade, restore the files the merge deletes and register its wiring in `project.composition.ts`, following "Leave a package the CLI no longer ships" in `packages/cli/README.md`.
