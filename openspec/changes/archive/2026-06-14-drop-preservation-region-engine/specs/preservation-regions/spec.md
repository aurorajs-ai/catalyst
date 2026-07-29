# preservation-regions Delta Specification

This change removes the preservation-regions capability in full. The single region the codegen shipped (`AURORA:FORM-FIELDS`) is redundant with `.origin` reconciliation and harmful (it froze the form field block, so template improvements never propagated on regen). `.origin` becomes the sole customization-vs-regeneration seam. Every requirement below is deleted; the engine functions, the `LockFile.regions` field, the markers, the tests, and the documentation go with them.

## REMOVED Requirements

### Requirement: Canonical preservation region markers

Removed — no template declares `AURORA:<NAME>-START/END` markers any longer; the marker grammar and HTML-scope recognition have no consumer.

### Requirement: Linear parser with stack, no backref regex

Removed — the region parser (`parseRegions`, `scanTokens`, token validation) is deleted along with the engine; nothing parses markers.

### Requirement: Region-aware integrity hash

Removed — `sha1WithPreservation`/`stripPreservationRegions` are deleted; file integrity is computed with plain `sha1(content)` over the whole file, the uniform rule for every generated file.

### Requirement: Region body hashing with normalization

Removed — `hashRegionBodies`/`normalizeRegionBody` are deleted; no per-region body hashes are computed or stored.

### Requirement: Per-region hash tracking

Removed — the `LockFile.regions` field is dropped; lockfile entries no longer persist per-region hashes, and old locks carrying a `regions` key are ignored on read.

### Requirement: Merge on regeneration

Removed — `mergePreservationRegions` is deleted; regeneration writes the template body in place when the file is unchanged, or emits an `.origin` of the template body when the file diverged. There is no per-region merge.

### Requirement: Interaction with ignored files

Removed — the ignored-file short-circuit no longer needs to coexist with region extraction; `FILE_TAGS` sentinels remain, but there is no region pipeline to skip.

### Requirement: Lockfile version bump

Removed as a region-specific requirement — `LOCK_JSON_VERSION` is bumped by this change to mark that `regions` is no longer written, but the version no longer governs region fallback behavior (there is none).

### Requirement: Prettier interaction

Removed — Prettier still runs over rendered content before writing, but there are no preserved region bodies to copy byte-for-byte; the "do not reformat preserved bodies" contract is moot.

### Requirement: Logging UX

Removed — the `[REGION UPDATED]`, `[REGION PRESERVED]`, and `[REGION DROPPED]` log lines are deleted; regeneration logs only the existing file-level messages (`[FILE OVERWRITE]`, `[FILE CREATED]`, `[ORIGIN FILE CREATED]`, `[IGNORED FILE]`).
