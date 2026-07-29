# Archive Memo — spec-08-form-extraction-detail-mode

**Archived:** 2026-04-25
**Memo authored:** 2026-05-06 (retroactively, during `restructure-claude-md-conventions`)

## Migration notes (extracted from CLAUDE.md on 2026-05-06)

### Source: `CLAUDE.md` "Frontend module emission matrix" section (line 246)

**Migration note (for upgrades from pre-SPEC-08):** The `AURORA:FORM-FIELDS-START/END` preservation region moved from `<mod>-detail.component.ts` to `<mod>-form.component.ts`. If a module had a custom body inside the old region, first regen after SPEC-08 will emit `[REGION DROPPED] .../<mod>-detail.component.ts: FORM-FIELDS` (always visible, red, no `--verbose`). Copy the old body into the new form file BEFORE regenerating to avoid losing it. Developers can always recover from git.

### Why this lives here now

This entry is a one-time migration warning aimed at projects upgrading from a pre-SPEC-08 baseline. Once a project has regenerated past SPEC-08, the warning is dead weight in `CLAUDE.md`. The convention introduced by `restructure-claude-md-conventions` (2026-05-06) is that one-shot migration prose lives in the archive memo of the change that introduced it.

The current present-state of the AURORA:FORM-FIELDS region (it lives in the form component) is documented in `CLAUDE.md` under the "Frontend module emission matrix" section without the SPEC-N tag.
