# Spec Delta

## REMOVED Requirements

### Requirement: Explore checks the archive before proposing options

**Reason**: The step came from an audit as a collateral fix with no incident behind it (archived proposal `2026-07-30-inject-skill-triggers-on-prompt`, proposal.md:89-93). It has been absent from the explore procedure since 2026-08-28 (commit 9cb405355b, an `openspec update` that regenerated the explore skill) with no recorded incident, and OpenSpec 2.0 deletes `.claude/commands/opsx/explore.md`, one of the two copies the requirement names. With no proven failure to prevent, keeping the requirement would mean building for a supposition.

**Migration**: None. No file carries the step today and none is added; the root `CLAUDE.md` is not changed.
