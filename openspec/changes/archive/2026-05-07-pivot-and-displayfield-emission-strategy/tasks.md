## 1. Supersession status

- [x] 1.1 All implementation tasks originally proposed in this umbrella change are superseded by sub-changes A (`add-front-display-field`), B (`skip-pivot-frontend-emission`), and C (`grid-multi-manager-pattern-emission`). See `archive-memo.md` in this change directory for the supersession map and the rationale for the split.
- [x] 1.2 The umbrella's `proposal.md`, `design.md`, and `specs/frontend-module-generator/spec.md` artifacts are preserved as historical reference for the unifying architectural rule (pivots are NEVER first-class frontend subjects). Future changes touching pivot or `front.displayField` semantics SHOULD read these artifacts before redesigning.
- [x] 1.3 The umbrella's spec delta is NOT synced to the main `frontend-module-generator/spec.md` because A, B, and C already synced their respective scopes piecewise. Archiving this umbrella with `--skip-specs` is the correct operation.
