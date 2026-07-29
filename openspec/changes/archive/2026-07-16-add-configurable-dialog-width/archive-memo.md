# Archive memo — `add-configurable-dialog-width`

## Root cause (found via live browser verification, not just unit assertion)

The create/edit dialog "danced": its width tracked whatever value the user
picked in an `<hlm-select>`, visibly resizing as form contents changed. The
template never gave `<hlm-dialog-content>` a **definite** width — it emitted
`sm:max-w-2xl`, a content-driven cap layered on a shrink-to-fit portal panel.

Fixing this is not as simple as adding `w-[min(92vw,<cap>)]` to the class list.
Spartan's `HlmDialogContent` host already carries a base `sm:max-w-md`
(448px) `max-width` class. `width` and `max-width` are different CSS
properties, so a bare `w-[min(...)]` utility does **not** override that host
cap — `twMerge` only drops the host's `sm:max-w-md` when a **later**
`sm:max-w-*` utility appears in the merged class list. Without an explicit
`sm:max-w-none` alongside the width utility, every token except `sm` (which
happens to equal 448px) would render silently clipped at 448px regardless of
the token declared. This was confirmed by driving the actual rendered dialog
in a browser — a unit test asserting the class string would not have caught
the clipping, since the string was "correct" and the clipping only showed up
against the live Spartan host CSS. See `design.md` Decision §1b for the full
writeup, and `dialog-width-emission.test.ts` for the test-limitation note.

The fix: `front.dialogWidth` accepts five named tokens (`sm | md | lg | xl |
full`, default `md`), each mapped by `getDialogWidthClass()` to a definite,
viewport-bounded class that always carries `sm:max-w-none` — e.g. `md` →
`w-[min(92vw,42rem)] sm:max-w-none`. Named tokens (not raw CSS) are the guard
rail: both operands of the `min()` formula are viewport- or absolute-defined,
so the width can never again become content-driven.

## Fleet-wide regen fix, not a forced sweep

`dialogWidth` only applies to `front.detailMode: dialog` aggregates. The
`md` default replaces the old hard-coded `sm:max-w-2xl` literal in
`dialog-frame.eta`, so **any** already-generated dialog module that does not
declare `dialogWidth` picks up the fix the next time it is regenerated for
any reason — the diff (`sm:max-w-2xl` → `w-[min(92vw,42rem)] sm:max-w-none`)
IS the bug fix landing, not a regression to review defensively. There is no
forced manual sweep of the ~27 existing dialog modules in the consumer repo;
each adopts the fix organically on its next regen. `equipment` is the sole
exception — it was hand-patched to the `md` class as an early preview of
this change in the consumer repo, so it alone sees zero diff on regen.
Modules opt into a width other than `md` only by declaring
`front.dialogWidth` in their `*.aurora.yaml` and regenerating.

## Companion repo: `aurora-json-schema`

The JSON-schema side of this change (`dialogWidth` enum in `frontDefinition`,
schema version bump, `catalog.json` update, example YAML) was delivered
separately in **`aurora-json-schema` PR #1** (a different repo, out of scope
for this apply pass). Tasks 8.1–8.3 in `tasks.md` are marked done with a
pointer to that PR rather than re-implemented here.

## Status

Implemented and merged to `main` via PR #14 (this repo). Archived on
2026-07-16 after confirming the artifacts (proposal, design, spec delta,
tasks) were already on `main` and only the archive step (spec merge + folder
move) was outstanding.
