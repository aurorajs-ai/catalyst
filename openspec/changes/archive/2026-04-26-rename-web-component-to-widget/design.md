## Context

The YAML `webComponent` namespace (introduced before SPEC-08) is technically
mis-named: a "Web Component" is a W3C standard (Custom Elements + Shadow DOM
+ HTML Templates), but the values rendered by Aurora are Angular components.
The mistake propagated through ~50 files and is about to bleed into SPEC-12
(tabs / groups), where new requirements would be authored as
`webComponent.tab`, `webComponent.detailSort`, etc.

Renaming now is cheaper than later: the change is purely lexical, the
generated TypeScript is byte-identical for any module that updates its YAML,
and SPEC-12 can be authored from line 1 with the correct term.

Related state already covered in archive:
- SPEC-08 (`detailMode` + form extraction): archived 2026-04-25.
- SPEC-09 (relational `webComponent.type` dispatch): archived 2026-04-26.
  The "webComponent" wording is frozen in that archive — it documents the
  decision at that moment in time.

Related decisions taken during explore mode (this session):
- **Hilo A**: dedicated SPEC for the rename (not bundled with SPEC-12).
- **Hilo B**: hard cutover, no alias.
- **Hilo C**: sub-keys (`type`, `group`, `tab`, `detailSort`, `isDetailHidden`,
  `listSort`, `isListHidden`, `displayFields`, `className`) are NOT renamed.
  The `is`/`has` prefix carries type information in YAML where TS types are
  invisible, and matches the schema's existing convention (`isI18n`,
  `isDenormalized`).
- **Hilo D**: docs sweep covers active artefacts only; archived OpenSpec
  changes stay frozen.
- **Hilo E**: SPEC name is `rename-web-component-to-widget` (descriptive,
  no number).

## Goals / Non-Goals

**Goals:**

- Replace the namespace `webComponent` → `widget` consistently across the
  entire active codebase (CLI source, templates, YAMLs, docs, target spec,
  skill `catalyst-form-composer-auditor`).
- Keep the rename purely lexical: zero runtime behavior change.
- Update the JSON schema (`aurora-json-schema/aurora-1.4.json`) so external
  validators stay aligned.
- Leave archived OpenSpec changes untouched (snapshots of past decisions).

**Non-Goals:**

- Renaming any sub-key under `widget` (`type`, `group`, `tab`, `detailSort`,
  etc.). The `is`/`has` prefix on booleans is intentional and stays.
- Changing semantics of any field. Pure rename.
- Bumping the JSON schema major version. The minor `1.4` rename is sufficient
  (decision below).
- Touching the `<aurora-async-select-search>`, `<aurora-grid-select-element>`,
  etc. component files in the runtime — those don't reference YAML keys.
- Adding new functionality (tabs, sort, etc.). That's SPEC-12.

## Decisions

### Decision 1 — Sub-keys retain their current names

**Chosen:** Keep `widget.type`, `widget.group`, `widget.tab`,
`widget.detailSort`, `widget.isDetailHidden`, `widget.listSort`,
`widget.isListHidden`, `widget.displayFields`, `widget.className`. No
rename of any sub-key.

**Alternatives considered:**

- *Drop the `is` prefix on booleans (`isDetailHidden` → `detailHidden`).*
  Rejected. The `is`/`has` prefix carries type information in YAML, where
  TypeScript type signatures are invisible to the reader. `hidden: true`
  is ambiguous (could be boolean, enum string, or number); `isHidden: true`
  is unambiguous. The Aurora schema already uses `isI18n` and
  `isDenormalized` — keeping `isDetailHidden` matches internal consistency.
- *Collapse to `widget.sort: { detail, list }` and `widget.hidden: { detail, list }`.*
  Rejected. Adds nesting for scalar values; verbose for the common case.
- *Default `sort` + override pair (`widget.sort: 1` + `widget.detailSort: 2`).*
  Rejected. Priority resolution rules complicate the mental model with no
  clear win for the typical case.

**Rationale:** The `webComponent → widget` rename is the technically
required correction. Sub-keys are a separate debate with no clear winner;
inertia + internal consistency wins.

### Decision 2 — Hard cutover (no alias)

**Chosen:** YAMLs that still declare `webComponent` after the cutover fail
to load with a descriptive `TypeError` from the schema validator.

**Alternatives considered:**

- *Alias period (accept both `webComponent` and `widget` for N versions).*
  Rejected. This is an internal monorepo, not a public API. The cost of a
  one-shot sweep is small; the cost of dual-loading logic + deprecation
  warnings + coordination of removal is larger.
- *Migration command (`aurora migrate-yaml`).* Rejected for the same reason
  — a single `sd 'webComponent:' 'widget:' blueprint/**/*.yaml` covers every
  file in the same commit as the CLI rename.

**Rationale:** Zero deuda técnica. The rename is committed atomically across
CLI source + YAMLs + docs.

### Decision 3 — JSON schema in-place (no version bump)

**Chosen:** Update `aurora-json-schema/aurora-1.4.json` directly. Rename
the `webComponent` property and the `webComponentDefinition` definition to
`widget` and `widgetDefinition`. No bump to `aurora-1.5.json`.

**Alternatives considered:**

- *Bump to `aurora-1.5.json` as a new file.* Standard convention for
  versioned schemas. Rejected because:
  - The 1.4 file has not been consumed by external projects (verified: no
    references in `aurora-catalyst/blueprint/**` to a `$schema` URI pointing
    to 1.4 specifically).
  - Maintaining two parallel files for an internal pure-rename adds
    maintenance cost without protecting anyone real.
  - The `additionalProperties: false` constraint on the schema means any
    consumer was already strict — adding `widget` and removing `webComponent`
    is a flat replacement.
- *Bump to 1.5 AND keep 1.4 as legacy.* Worst of both worlds.

**Rationale:** No external consumers + same monorepo controls both producer
and consumers + atomic commit makes in-place safe.

**Reversibility:** If at any point this proves wrong (e.g. we discover an
external project pinned to 1.4 that we missed), we can publish a 1.4-legacy
file from git history.

### Decision 4 — Archived OpenSpec changes are frozen

**Chosen:** `openspec/changes/archive/**` is read-only. The wording
`webComponent` stays in archived proposals/designs/specs/tasks because they
are historical snapshots — they document what was decided at that moment.

**Alternatives considered:**

- *Sweep archived changes too for terminology consistency.* Rejected. An
  archive whose wording shifts retroactively is no longer a snapshot — it
  is a moving target. Future readers couldn't tell what the team actually
  said at that moment.

**Rationale:** Archives are records, not active documentation.

## Risks / Trade-offs

- **[Risk]** Aurora schema 1.4 is consumed by `aurora-catalyst/blueprint/*.yaml`
  via VS Code / IntelliJ schema integration. After rename, any developer
  with an open IDE will see "unknown property `webComponent`" errors until
  they pull. → **Mitigation:** the rename lands in the same commit/PR for
  CLI + schema + blueprint YAMLs; any pull integrates everything together.
- **[Risk]** External monorepos (other Aurora installations beyond
  aurora-catalyst) may be using the schema. → **Mitigation:** none today —
  the user has confirmed no external consumers. If one surfaces later, a
  legacy schema file can be re-published from git.
- **[Risk]** Archived changes referencing `webComponent` may confuse readers
  who aren't aware of the rename history. → **Mitigation:** add a short
  note in `CLAUDE.md` ("Note: `webComponent` was renamed to `widget` in
  `archive/.../rename-web-component-to-widget`. Archived changes before that
  date use the old wording") so future contributors find the rename
  reference quickly.
- **[Trade-off]** Sub-keys keep `is`/`has` prefix. Some readers expect
  Angular-style boolean naming (no prefix) and might find `isHidden`
  redundant. The decision favors the YAML-level signal value of the prefix
  over an Angular-coding-style consistency that doesn't transfer to schema
  authoring contexts.

## Migration Plan

1. **Update schema first** (`aurora-json-schema/aurora-1.4.json`): rename
   `webComponent` property + `webComponentDefinition` → `widget` /
   `widgetDefinition`. This unblocks IDE validators.

2. **Update CLI source** (`src/generator/domain/model.ts`): rename interface
   `PropertyWebComponent` → `PropertyWidget` and field `Property.webComponent?`
   → `Property.widget?`. Cascading TS errors guide the rename across all
   helpers (`property-mappers.ts`, `property-filters.ts`,
   `property-predicates.ts`, `property-validators.ts`, `front.handler.ts`,
   `src/sheets/domain/types.ts`).

3. **Update eta templates**: every read of `it.property.webComponent` or
   `it.schema.aggregateProperties[*].webComponent` becomes `widget` (form-body,
   form, detail, list, resolver, all 5 relationship partials, the deprecated
   `grid-elements-manager-web-component.eta` reference file).

4. **Update YAMLs in `aurora-catalyst/blueprint/`**: 17 files. Single sweep
   `sd 'webComponent:' 'widget:' blueprint/**/*.aurora.yaml` from the project
   root.

5. **Update docs**: `CLAUDE.md`, `ROADMAP.md`, the active target spec
   (`openspec/specs/frontend-module-generator/spec.md`), and the skill
   `catalyst-form-composer-auditor` (in
   `aurora-catalyst/frontend/.claude/skills/`). Verify no live reference
   uses `webComponent` post-sweep.

6. **Type-check**: `pnpm exec tsc --noEmit` clean.

7. **Schema validate**: `openspec validate frontend-module-generator --strict`
   passes.

8. **Smoke test**: regenerate one module that uses widgets (e.g.
   `iam/permission`) and verify the output matches the previous regeneration
   byte-for-byte after both branches share the post-rename state.

**Rollback strategy:** revert the commit. All consumers go back to
`webComponent` in lockstep. Zero data migration risk because the rename is
purely lexical.

## Open Questions

None remaining — Hilos A/B/C/D/E all closed during explore mode.
