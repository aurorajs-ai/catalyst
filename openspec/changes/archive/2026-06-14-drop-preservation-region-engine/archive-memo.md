# Archive Memo: drop-preservation-region-engine

## Consumer transition (one-time, first regen after this change)

The preservation-region engine is removed. Existing form files on disk still carry
`<!-- #region AURORA:FORM-FIELDS-START/END -->` markers (they were emitted by the
old template). The new template no longer emits them.

On the first `catalyst generate front module --name=<bc>/<module>` run after this
change, the lock entry's `integrity` was computed by the old engine using
`sha1WithPreservation` (stripped-skeleton hash, body excluded). The new engine
compares against `sha1(full content)`. Because the full content includes the marker
lines (and possibly a custom body), the hashes will NOT match → the file is left
untouched and an `.origin` is created with the new (marker-free) template body.

### For the 12 standard modules (no custom form body)

```bash
catalyst origin accept frontend/src/app/domains/admin/bounded-contexts/<bc>/<mod>/features/<mod>-form.component.ts
```

The diff shows only the marker lines removed plus any Signal Forms improvements.
Accept the proposal.

### For the 2 custom modules (hub/app, o-auth/application)

These modules have hand-written form body inside the old region:

1. Review the diff: `catalyst origin diff <path>`  
2. Note your custom field markup in the current file (inside the old region)
3. Accept the proposal: `catalyst origin accept <path>`
4. Re-apply your custom markup on top of the accepted template body

## Supersedes `migrate-codegen-to-signal-forms` references

The `migrate-codegen-to-signal-forms` proposal (lines 22 and 93) listed:
> "**PRESERVED** — `AURORA:FORM-FIELDS-START/END` preservation regions"

Those regions are now gone. The Signal Forms migration's custom-body audit still
happens — via `.origin`, not via a region wrapper.

## What changed

- **Engine removed**: `extractPreservationRegions`, `stripPreservationRegions`,
  `sha1WithPreservation`, `normalizeRegionBody`, `hashRegionBodies`,
  `mergePreservationRegions`, and all internal parser helpers are deleted from
  `src/generator/engine/lock-file.ts`.
- **Integrity is now plain `sha1(content)`** for all files.
- **`LockFile.regions`** field removed from the model; old lock entries with
  `regions` keys are ignored on read.
- **`LOCK_JSON_VERSION` bumped to `0.2.0`** to mark the format change.
- **Concern 2 fixed**: scalar-array fields with a relational widget (e.g.
  `scopeOptions` with `multiple-search-select`) now emit `readonly <propCamel> = input<Option[]>([])` and null-filter their `init` projection.
