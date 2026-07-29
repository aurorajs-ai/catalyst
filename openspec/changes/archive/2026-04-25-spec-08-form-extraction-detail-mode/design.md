## Context

The frontend module templates were authored with the assumption that every
aggregate CRUD lives as a routed detail page. Three downstream needs push
against that assumption:

1. **SPEC-06 `grid-elements-manager`** (already landed) embeds a child
   aggregate's form inside a grid row. Today it has to inline a copy of the
   form body because the form is buried inside `*-detail.component.ts`.
2. **SPEC-09 relational `webComponent.types` dispatch** (next after this)
   needs the same form-as-a-component story to compose relational editors.
3. **Dialog-based CRUD** is a common pattern for short/simple aggregates
   (iam/permission, iam/tag, pivots). Today the `front.detailMode: 'dialog'`
   flag only tweaks the form grid tier inside `form-body.eta` — the detail
   shell is still emitted as a routed page.

The generator also lacks any knob for developers who want a **fully custom
form**. Their only option today is to edit the detail component after
generation and fight the lockfile / preservation-regions machinery every
regeneration cycle.

The relevant current state:

- `src/templates/codegen/partials/form/form-body.eta` (140 LOC) renders the
  `<form>` + field body, included as a partial from `*-detail.component.ts.eta`.
- `*-detail.component.ts.eta` (236 LOC) declares `FormBuilder`, `signalModel`,
  `signalForm`, validators, and `onSubmit()`. It owns both the form AND the
  mutation layer via `useGraphqlDetail`.
- `AURORA:FORM-FIELDS-START/END` preservation region lives inside that detail
  template, wrapping the `form-body.eta` include.
- `*-list.component.ts.eta` has no dialog markup; it emits only standalone
  list + toolbar + routerLinks to `/new` and `/edit/:id`.
- `*-.routes.ts.eta` currently emits an empty `Routes` array placeholder
  — route entries for `/new` / `/edit/:id` are NOT emitted today at all at
  the BC level. Per-module route entries are a hand-wired concern in the
  current frontend. SPEC-08 does NOT introduce route emission per module; it
  only specifies what future route emission MUST look like when it lands.
  (This discovery is called out in Open Questions.)
- `front.detailMode` is NOT currently declared in the `ModuleDefinitionSchema`
  TypeScript type (`src/generator/domain/model.ts:288`). It is read only from
  `form-body.eta:56` as `it.schema.front?.detailMode === 'dialog'` with no
  validation anywhere.

## Goals / Non-Goals

**Goals:**

- Decouple the form (dumb, embeddable) from the shell (routed view / dialog / grid child).
- Make `detailMode: 'dialog'` actually deliver its semantic: form inside a modal, inside the list.
- Relocate the `AURORA:FORM-FIELDS-START/END` preservation region from the detail component to the new form component, where it belongs logically — the existing region already covers "fully custom form" without a new schema flag.
- Publish a reusable `useAggregateShell` composable so view and dialog shells share identical data-access wiring.
- Preserve zero-regression for modules that do not opt into `detailMode: 'dialog'`.

**Non-Goals:**

- Automated migration of the `FORM-FIELDS` preservation region body from the old detail file to the new form file. Developers flipping modes copy bodies manually.
- Regenerating `iam/permission` / `iam/tag` as part of this change. That is a smoke-test step the developer runs post-landing, documented in the proposal.
- SPEC-09 dispatch of relational `webComponent.types` in `grid-elements-manager`. SPEC-08 only makes the form embeddable; the dispatch logic is SPEC-09.
- Emitting per-module route entries into `*.routes.ts.eta` for the first time. The change only specifies the SHAPE of the emission when/if it lands; it does not wire up a full routing emitter if none exists.

## Decisions

### Decision 1 — Extract to a NEW template, do not retarget the partial

**Chosen:** Create a new top-level template
`src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
that **includes** `/partials/form/form-body.eta` unchanged.

**Alternatives considered:**

- *Retarget `form-body.eta` to emit a full component.* Rejected — the partial
  is a pure body chunk with no component scaffolding; retargeting breaks its
  reuse potential from SPEC-09 / grid-elements-manager, which still want to
  include just the body inside their own containers.
- *Inline the form component template inside detail.* Rejected — the whole
  point is to make the form standalone and embeddable.

**Rationale:** Partial stays small and reusable. The new top-level template
owns the component scaffold (imports, decorator, class, `signalForm`,
validators, save/cancel event emitters). The detail template trims down to
a thin shell that imports `<bc-module-form />`.

### Decision 2 — Emission matrix driven by `detailMode` alone, no `formMode`

**Chosen:** Only `detailMode ∈ {'view' (default), 'dialog'}` drives emission.
A previously-considered second flag `formMode: 'composed' | 'generated'` is
NOT introduced.

**Alternatives considered:**

- *`formMode: 'composed'` to emit an empty preservation region for fully custom forms.*
  Rejected during review — this duplicates functionality the
  `AURORA:FORM-FIELDS-START/END` preservation region already provides. Per
  `openspec/specs/preservation-regions/spec.md` § "Per-region hash tracking",
  any dev edit inside the region markers is preserved byte-for-byte across
  regens. A `composed` flag would only affect the *first* emission (empty
  skeleton vs. populated fields); after the first edit, behavior is
  identical because the region mechanism takes over. One flag less to
  validate, strip, document, and branch on in templates.
- *Single enum (`shellMode: 'view' | 'dialog' | 'composed'`).* Rejected —
  same duplication problem, and conflates shell choice with body
  customization.

**Rationale:** Smallest surface that delivers the capability. `view` is the
zero-regression default. Full-custom forms are handled by the preservation
region, not by a schema flag.

### Decision 3 — Dumb form, explicit `mode` input, no chrome, public `submit()`

**Chosen:** The form owns `FormGroup` + validators + the `<form>` body
(fields grid only) but NOT mutations AND NOT any chrome (no `<section hlmCard>`,
no `<hlm-dialog-content>`, no header, no footer, no action buttons). Its
contract:

- `@Input() initial: T | null`
- `@Input() mode: 'new' | 'edit'` (explicit, not derived from `initial?.id`)
- `@Output() save = new EventEmitter<T>()`
- `@Output() cancel = new EventEmitter<void>()`
- `submit(): void` — public method the shell calls from its own Save button; validates and emits `save` if valid

Each shell is responsible for its own chrome + buttons. Two reusable
partials extract the chrome boilerplate:

- `src/templates/codegen/partials/form/card-chrome.eta` — view-mode shell: `<section hlmCard>` + header + `<bc-form #f>` + toolbar above the section with Cancel (`router.back()`) and Save (`f.submit()`).
- `src/templates/codegen/partials/form/dialog-chrome.eta` — dialog-mode shell: `<hlm-dialog-content *hlmDialogPortal="let ctx">` + `<hlm-dialog-header>` + `<bc-form #f>` + `<hlm-dialog-footer>` with Cancel (`ctx.close()`) and Save (`f.submit()`).

The inputs / outputs use Angular's signal-based `input()` / `output()` API
(confirmed convention in `aurora-catalyst-prototype/src/.../customer-dialog.ts`
lines 157-158), NOT the legacy `@Input()` / `@Output()` decorators.
`mode` is `input.required<'new' | 'edit'>()` so a shell omitting it is a
compile error — the explicit-mode footgun prevention.

**Alternatives considered:**

- *Derive `mode` from `initial?.id != null`.* Rejected — footgun for
  "clone existing row as new" flows (SPEC-06 grid-elements-manager already
  hit this). Clone wants `[initial]=existingRow, [mode]='new'`.
- *Form owns mutations via `useGraphqlDetail`.* Rejected — couples the form
  to Apollo and to a single aggregate's config, defeating the embeddable goal.
- *Form owns its chrome via `[chrome]="'card' | 'dialog' | 'bare'"` input.*
  Rejected — forces the form to know about every envelope it can live in.
  New shells (SPEC-09 grid, future ones) would require modifying the form
  instead of adding a shell. Separation of concerns > input-flag switchboard.
- *Shell triggers submit via a shared signal (`submitRequest: Signal<number>`).*
  Rejected — more indirection than a template reference + public method.

**Rationale:** Standard Angular "presentational component" pattern. Shells
become the composition root; the form is a leaf. The `submit()` public
method is the minimal surface the shell needs to fire validation + emit.

### Decision 4 — `useAggregateShell` lives in runtime, not in templates

**Chosen:** `useAggregateShell` is a hand-authored file at
`aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts`. It is
NOT generated by the CLI. Generated shells import it from `@aurora`.

**Alternatives considered:**

- *Emit `use-aggregate-shell.ts` per module.* Rejected — behavior is
  identical across modules; emitting it N times means N places to update.
- *Inline the logic in every shell.* Rejected — duplicates identical code
  between view detail shell and dialog list shell.

**Rationale:** Shared, stable, aggregate-generic logic belongs in the
runtime library where it can evolve without touching the CLI or triggering
regeneration across every module.

### Decision 5 — No auto-migration of the preservation region

**Chosen:** The `AURORA:FORM-FIELDS-START/END` region moves from the detail
template to the form template. On first regeneration after SPEC-08, the old
region in the detail file is reported as `[REGION DROPPED]` per existing
preservation-regions semantics (see `openspec/specs/preservation-regions/spec.md`
§ Per-region hash tracking, "Region removed from template (dropped)"
scenario). Developers with custom field bodies copy them manually to the
new form file.

**Alternatives considered:**

- *Detect the old detail region and inject its body into the new form file.*
  Rejected — cross-file body migration is outside the preservation-regions
  contract ("regions function WITHIN a single file"). Building it here would
  create a one-off special case that future region relocations cannot rely
  on and would need to reinvent.

**Rationale:** Preservation regions are explicitly scoped per-file. The
`[REGION DROPPED]` warning is already visible-without-verbose and names the
region, so developers are notified. One-time manual copy is an acceptable
upgrade cost for the cleanup.

### Decision 6 — Fetch-before-open for dialog edit

**Chosen:** In `detailMode: 'dialog'`, when the user edits a row, the list
component awaits `shell.fetchForEdit(row.id)` BEFORE opening the dialog.
The list row payload is NOT reused directly as `[initial]`.

**Alternatives considered:**

- *Use the row payload from the list query as `[initial]`.* Rejected — the
  list query typically projects a shallow shape that omits relational
  includes needed by the form. Using it would silently lose relational
  fields in edit flows.

**Rationale:** Correct > fast. One extra fetch per edit-open is acceptable;
losing relations is not. `fetchForEdit` is the standardized call that
includes everything `detailConfig` declares.

### Decision 7 — Schema fields default at read time, strip at write time

**Chosen:** `detailMode` follows the same pattern as
`front.gender`: `addDefaults()` injects the default when the field is
absent; `stripDefaults()` removes it before persisting so YAML stays clean
for modules on the default.

**Alternatives considered:**

- *Require the field in every YAML.* Rejected — defeats the "zero regression"
  goal and noisy YAML.
- *Treat "unset" as the effective value throughout the codebase.* Rejected
  — templates and helpers would need `?? 'view'` at every read site.

**Rationale:** Matches existing `gender` precedent, keeps templates simple,
YAML clean.

## Risks / Trade-offs

- **[Risk]** Developers who had hand-edited their detail-component form body will lose it on first regen after SPEC-08 if they don't copy it. → **Mitigation:** `[REGION DROPPED]` warning is always visible (red, no --verbose needed). Document the migration step in the change's release notes and in the proposal's criterios de aceptación. Developers can always recover from git.

- **[Risk]** The new form component's embeddability contract is a public API for SPEC-09 — getting it wrong now means breaking SPEC-09 later. → **Mitigation:** Contract (`[initial]`/`[mode]`/`(save)`/`(cancel)`) is explicit in specs and validated in the smoke test. The `mode` being explicit (not derived) was specifically chosen to unblock clone-from-existing in SPEC-06 and SPEC-09.

- **[Risk]** `fetchForEdit` before dialog open introduces a visible latency vs. "open instantly, use row data". → **Mitigation:** Acceptable trade-off for correctness. The dialog can show a spinner while `shell.loading()` is true. If latency becomes a pain point, we can add an optional fast-path later (pre-fetch on row hover), but the correct default is fetch-before-open.

- **[Trade-off]** `useAggregateShell` is a new concept in `@aurora/lib/`. Developers must learn it. → This is a one-time cost; the concept is small (~5 methods) and parallel to the already-understood `useGraphqlDetail`.

- **[Trade-off]** Two-cell emission matrix (view | dialog) is still more surface area to test than the pre-SPEC-08 single path. → Mitigated by the zero-regression smoke test (default view cell matches pre-SPEC-08 byte-for-byte on runtime behavior) plus the dialog-mode smoke test on iam/permission + iam/tag.

## Migration Plan

1. **Ship the new form template** (`*-form.component.ts.eta`) plus the
   `useAggregateShell` composable in `aurora-catalyst/frontend/src/@aurora/lib/`
   with unit tests. No behavioral change for consumers yet at this step.

2. **Update detail template** to become the thin shell (view mode only) that
   imports `<au-form />` and uses `useAggregateShell`. Update list template
   for dialog-mode branching. Update the schema model + loader + validator
   for `detailMode`.

3. **Regenerate defaults locally** on a throwaway project and diff the
   generated output against pre-SPEC-08 generation. Confirm zero runtime
   change for unset flags.

4. **Smoke-test dialog mode** by regenerating `iam/permission` and
   `iam/tag` (both already declare `detailMode: 'dialog'`) and manually
   exercising: create (dialog opens empty), edit (dialog opens with full
   aggregate), cancel (dialog closes, no mutation), save (dialog closes,
   list refreshes), delete (list refreshes).

5. **Rollback strategy:** revert the change commit. Consumers whose
   modules had `detailMode: 'dialog'` set will need to regenerate once
   against the reverted generator; their preservation region bodies are
   safe because `[REGION DROPPED]` already warned them and they copied
   bodies manually.

## Open Questions

- **Per-module route emission.** ~~Pending.~~ **Resolved during `/opsx:apply`:**
  routes are not emitted through `*.routes.ts.eta`; they are generated by a
  `ts-morph`-based codewriter. SPEC-08 leaves `routes.ts.eta` untouched and
  does NOT modify the codewriter. Making the codewriter aware of `detailMode`
  (view → `/new` + `/edit/:id`; dialog → only `/`) is a separate, follow-up
  change. The spec in this proposal describes the target route shape purely
  as documentation of intent; no code in this PR enforces it.

- **`HlmDialog` import surface.** ~~Pending.~~ **Resolved during `/opsx:apply`:**
  confirmed against `aurora-catalyst-prototype/src/app/.../customers/customers-list.ts`
  and `.../customer-dialog.ts`. The dialog primitives come from a single
  import: `import { HlmDialogImports } from '@spartan-ng/helm/dialog'`
  (covers `<hlm-dialog>`, `<hlm-dialog-content>`, `<hlm-dialog-header>`,
  `<hlm-dialog-footer>`, `hlmDialogTitle`, `hlmDialogDescription`,
  `*hlmDialogPortal`). The `<hlm-dialog>` wrapper binds `[state]="..."
  ? 'open' : 'closed'` (string, NOT boolean `[open]`) and listens to
  `(closed)` (not `(close)`).
