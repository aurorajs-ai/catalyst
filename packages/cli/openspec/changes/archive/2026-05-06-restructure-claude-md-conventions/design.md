## Context

`CLAUDE.md` is loaded into every Claude session as project-level context (per the user's global setup that auto-mounts project CLAUDE.md files). It SHOULD give the model a fast, accurate snapshot of the project's current state — conventions, commands, architecture, non-obvious invariants. It SHOULD NOT contain transient migration prose that decays over time.

Today (2026-05-06), the file contains entries shaped like the following representative samples:

| Sample | Type | Decay class |
|---|---|---|
| "**Migration note (SPEC-18):** modules with boolean properties regenerated after this SPEC will get a diff in `<mod>.columns.ts`..." | One-shot regen warning | Dead once everyone migrated |
| "**Boolean cell dispatch (SPEC-18).** For each property with `type: boolean` (excluding ID and many-to-one), the `<mod>.columns.ts` template emits..." | Current convention | Live forever — but the SPEC-18 tag is ballast |
| "**`grid-elements-manager` deferred to SPEC-10.** When a YAML declares `widget.type: 'grid-elements-manager'`, the dispatch emits a `console.warn` and skips the field..." | Active deferral | Live until SPEC-10 ships, then dead |
| "**Cell renderer reactivity gotcha (SPEC-18).** Cell components in `cells/` MUST expose values from the `CellContext` via a getter (`get value()`)..." | Hidden invariant | Live forever — SPEC-18 tag is ballast |

Categorically, three classes of content collide:
- **A: Live conventions** (Boolean cell dispatch, Cells folder rule, reactivity gotcha) — keep, strip SPEC-N tag.
- **B: Dead migration notes** (one-shot regen diffs, "modules upgraded from pre-SPEC-N will see X") — move to archive memo of the change that introduced them.
- **C: Active deferrals** (grid-elements-manager / grid-select-multiple-elements) — keep but reformulate as present-state invariants ("widget is currently disabled at codegen") so they read as "what is" rather than "what changed".

OpenSpec already provides the right home for B: each archived change has its own directory under `openspec/changes/archive/<date>-<name>/`, and `fix-codegen-template-emission-bugs` (just archived as `2026-05-06-fix-codegen-template-emission-bugs`) introduced the `archive-memo.md` convention. We extend that convention retroactively for older changes that never had one.

## Goals / Non-Goals

**Goals:**

- A reader opening `CLAUDE.md` cold sees current state only — no SPEC-N tags, no "migration note" subsections, no time-bound prose.
- Every present-state invariant currently captured under a SPEC-N tag is preserved verbatim, just with the tag removed and the prose reformulated where needed.
- Migration notes that are NOT preserved in CLAUDE.md are not lost — they live in `archive-memo.md` files attached to the change that introduced them.
- The new convention is documented in CLAUDE.md itself so future contributors know where to put migration notes.

**Non-Goals:**

- Auto-enforcement (a linter or pre-commit hook). Manual discipline + the proposed convention is enough for the team's size.
- Restructuring `openspec/specs/<capability>/spec.md` files. Those are governed by OpenSpec and follow their own format.
- Renaming SPEC-N to a different identifier scheme. The OpenSpec change names (slug + archive date) ARE the identifier; SPEC-N tags in CLAUDE.md are redundant pointers.
- Touching `design.md` files inside archived changes. They're frozen historical record.

## Decisions

### Decision 1 — Three-bucket categorization for every SPEC-N entry

For each existing entry tagged with a SPEC-N reference in `CLAUDE.md`, route it into one of three buckets:

- **Bucket A (keep, strip tag)**: durable conventions about how the codegen, runtime, or YAML schema works *today*. Examples: "Cells folder convention", "Boolean cell dispatch", "FK column auto-include", "Spartan dialog convention". Strip the SPEC-N tag from the heading; reformulate the prose to read as present-state if it currently reads as past-tense.
- **Bucket B (move to archive memo)**: prose that describes a one-shot transition — "regenerated modules will see a diff", "if you had a custom body in the old region, recover it from git". Move to `openspec/changes/archive/<date>-<spec-N-change>/archive-memo.md`. Create the archive memo file if missing.
- **Bucket C (reformulate as present-state)**: active deferrals like "grid-elements-manager deferred to SPEC-10" or "grid-select-multiple-elements deferred to SPEC-19". Rewrite as: "widget X is currently disabled at codegen — schemas may declare it, but the form skips it. Tracking: see `openspec/changes/<active-or-future-change>/`." Keep the path pointer; drop the SPEC-N tag; flip the verb tense.

**Why over alternative (single bucket "drop everything tagged SPEC-N"):** that loses real conventions. Why over "keep everything as-is": that's the status quo we're rejecting.

### Decision 2 — Archive memos are authored at archive time going forward

The `fix-codegen-template-emission-bugs` change (just archived) introduced `archive-memo.md` as a per-change file. Make this the standard:

- Every `/opsx:archive` invocation should produce or extend an `archive-memo.md` inside the archived change directory if there are migration notes to record.
- The `/opsx:archive` slash command's task list (or the user's discipline) determines what goes in the memo.
- CLAUDE.md does not receive new migration notes for new changes. Period.

This decision is encoded in the new `documentation-conventions` capability spec.

**Why over alternative ("just keep adding to CLAUDE.md"):** that's the failure mode we're correcting.

### Decision 3 — Backfill scope: only changes whose CLAUDE.md content is being moved

We do NOT backfill `archive-memo.md` for every archived change retroactively. We backfill ONLY for the specific changes whose migration prose is currently in CLAUDE.md and is being moved out. Other archived changes (which never had migration notes in CLAUDE.md) are left alone.

**Why:** scope discipline. A blanket retroactive backfill is a different change.

## Risks / Trade-offs

- **[Risk] A reformulation of a present-state invariant could subtly alter the rule.**
  Example: rewriting "Cell components in `cells/` MUST expose values via getter" might lose the MUST emphasis. → Mitigation: keep MUST/SHALL verbatim. The audit-pass tasks include a per-entry review.

- **[Risk] An archive memo for a SPEC-08 change might not exist; creating one retroactively risks fabricating context.**
  Mitigation: only copy verbatim from CLAUDE.md into the memo, do NOT enrich with backstory we don't have. The memo can be a single section "Migration notes (extracted from CLAUDE.md on 2026-05-06)".

- **[Trade-off] CLAUDE.md becomes shorter but contributors lose the inline "things changed in SPEC-N" trail.**
  That's a feature, not a bug. The trail still exists — just in archive memos and OpenSpec change history. CLAUDE.md is for present-state.

- **[Risk] Future Claude sessions won't see the SPEC-N changelog history at all unless we link it.**
  Mitigation: the new "Documentation conventions" section in CLAUDE.md tells future Claude where to look (`openspec/changes/archive/`).

## Migration Plan

1. Identify every SPEC-N tagged entry in current `CLAUDE.md` (estimated 6-12 entries).
2. For each entry, assign a bucket (A / B / C).
3. For Bucket B entries: locate the archived change directory under `openspec/changes/archive/`. Create or extend `archive-memo.md` with the moved prose. Delete from CLAUDE.md.
4. For Bucket A entries: edit in place — strip the SPEC-N tag, reformulate to present tense if needed.
5. For Bucket C entries: rewrite the heading and lead sentence to present-state ("widget X is currently disabled at codegen"). Keep the body explanation. Link to the relevant active or future change.
6. Add a new "Documentation conventions" section near the top of CLAUDE.md documenting the rule.
7. Manual review: read the resulting CLAUDE.md cold, ensure it reads as present-state.

**Rollback**: revert `CLAUDE.md` to its pre-change state. Archive memos are additive — leaving them does no harm.

## Open Questions

- Should the Bucket B archive memos also note which CLAUDE.md sections were moved out of? Likely yes for traceability — the memo can include a one-line "Source: extracted from CLAUDE.md `<section heading>` on 2026-05-06".
- Should the audit be done in this change's apply phase, or split into a follow-up? Decision: in-scope here. The change is small enough.
