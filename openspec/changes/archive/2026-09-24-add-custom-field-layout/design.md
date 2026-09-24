## Context

See `proposal.md` (Why) for the motivation and `specs/` for the required behaviour. The current state that shapes the approach:

- The generated form (`packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`) and the form-embed render ONE `<au-custom-field-capture-form [fields] [groups]>` AFTER `form-body.eta`, i.e. outside the `<form>` element and, in a YAML-tabbed form, below every tab panel. The host orders groups with `sort ?? Infinity` (form template ~570, form-embed ~519); definitions are never ordered.
- `form-body.eta` owns the tab markup of YAML tabs (`widget.tab`), gated by `useFormTabs = hasFormTabs && !isDialog`. The form component owns `activeTab`, one `<tab>HasErrors` computed per YAML tab (`invalid && touched`) and `findFirstTabWithErrors()`.
- `view-frame.eta` wraps the form in one outer `<section hlmCard>` whose width depends on the static field count; `view-frame-tabbed.eta` omits it because each tab panel owns its card. Which frame the detail shell includes is decided at codegen time (`hasFormTabsProperties`).
- `au-custom-field-capture-form` is presentational: it renders one `<section>` per group with an `<h3 class="border-b pb-2 text-sm font-semibold">` header and each field with a per-type span class from `FIELD_COL_SPAN_CLASS`.
- The catalog reaches `@aurora` only through the `CustomFieldCatalogService` port (HR-PORTS-001); the `tools` adapter maps `Tools*` rows to the port's local types.
- Tailwind 4.3 only emits classes found in scanned sources; admin classes arrive at runtime from the database.
- The generator typecheck harness (`packages/cli/test/helpers/typecheck-rendered-frontend.ts`) stubs `@aurora`, `@angular/*` and Spartan: every new symbol a template emits needs a stub there.

## Goals / Non-Goals

**Goals:**

- One ordering rule, one error rule and one class-merge rule, each a pure function in `@aurora/components/custom-field-capture-form/lib/`, unit-tested once and reused by every host.
- A view-mode form decides flat vs tabbed at runtime without duplicating the static field markup and without changing the Save gate.
- Every template change asserted by a generator test, and each of the three shapes (no tabs, YAML tabs, dialog) typechecked.

**Non-Goals:**

- The generated list: its custom-field columns keep the catalog order (not part of T-185).
- A group-tab inside a dialog or a form-embed.
- Any backend behaviour beyond the regenerated columns: the write path, validation and search are untouched.
- A generic runtime tab-registration mechanism (see D1, alternative C).

## Decisions

### D1 — The generated host form owns the group-tabs (approach A)

The form template emits the YAML tabs statically, as today, followed by an `@for` over a runtime `customFieldTabGroups()` computed that emits one trigger and one panel per group-tab. `au-custom-field-capture-form` stays a presentational leaf: the host passes it a subset of groups per place (non-tab groups in the first panel, one group per group-tab panel).

Alternatives rejected (owner-approved in explore, 2026-09-24):

- **B — the capture component owns the tab strip.** It inverts ownership (the leaf would draw tabs around the host's static fields) and couples the leaf to YAML tab metadata it cannot see.
- **C — a generic runtime tab-registration token.** No second consumer exists; YAGNI.

### D2 — Which forms create group-tabs: one predicate, three readers

Group-tabs exist only in the standalone view-mode form: `hasCustomFields && detailMode !== 'dialog' && !embed`. In dialog mode the generator already ignores YAML tabs; the owner applied the same rule to group-tabs. The form-embed always renders inside a dialog (the parent's grid manager), so it follows the same rule even when the child is view-mode.

The predicate is read by three templates (the form component TS, `form-body.eta`, `view-frame.eta`). It becomes one generator domain helper under `packages/cli/src/generator/domain/`, re-exported through `property-filters.ts` like `getDialogWidthClass`, so the three cannot drift (the same reason `getEmittedFormFields` and `getFormHtmlId` exist).

Where group-tabs do not exist, the host keeps today's emission: one capture form after `form-body`, now fed with every ordered group (`isTab` included) as sections.

### D3 — Runtime shape of a view-mode form without YAML tabs

`form-body.eta` emits, for a D2 form without `widget.tab`:

- the static field grid ONCE inside `<ng-template #staticFields>`, rendered with `NgTemplateOutlet` in both branches, so the controls and their `[formField]` bindings are written once;
- `@if (customFieldTabGroups().length > 0)` → tabs: a first trigger `main` labelled `t('<bc>.<module>.<ModulePascal>')`, then one trigger per group-tab; a `main` panel with a card (`<ModulePascal>Details` header) holding the static fields and a capture form with the non-tab groups; one panel per group-tab;
- `@else` → one card, with the same header keys and field-count width the frame used to emit, holding the static fields and the capture form with the non-tab groups.

The panel id of the first tab is the literal `main` (safe: it only exists when there are no YAML tabs, and group-tab ids are group UUIDs). `activeTab` is a plain `signal('main')`: the catalog is fetched once, so the tab set changes at most once (empty → loaded), and `main` is correct both before and after.

Alternative rejected: emitting the static fields twice (one per branch). It doubles the markup of every field partial and invites drift between branches.

### D4 — View-mode form with YAML tabs

Group-tab triggers are appended after the YAML triggers in `<hlm-tabs-list>`, and group-tab panels after the YAML panels. The first YAML panel gains, after its grid, a capture form with the non-tab groups. No capture form renders outside a panel any more (the current post-`form-body` capture form is not emitted for a D2 form).

### D5 — The form owns its card when it can turn into tabs (frame decision)

For a `hasCustomFields` module `view-frame.eta` drops its outer `<section hlmCard>` and places the form tag directly under the toolbar; the form emits the card(s) itself (D3). Rationale: whether the page is flat (one outer card) or tabbed (one card per panel, no outer card) is known only at runtime, and only the form knows it. `view-frame-tabbed.eta` needs no change: it already omits the card, and a YAML-tabbed form's group-tab panels get their own card like the YAML panels.

The field-count width class (`max-w-lg` / `max-w-3xl` / none) is currently inline in `view-frame.eta`. It moves to a generator domain helper read by both `view-frame.eta` and the form template, so the flat card keeps exactly the width it has today.

Alternatives rejected:

- **Keep the outer card and draw the tabs inside it.** A tabbed custom-field form would look different from a YAML-tabbed one (tabs inside a card vs a card per panel).
- **Switch the detail shell to `view-frame-tabbed.eta` for `hasCustomFields`.** That frame resolves the relational bindings with `useFormTabs = true`, which drops every relational field without `widget.tab`: the shell would stop binding `<rel>Options` for a module that has no YAML tabs.

### D6 — Pure functions in the capture-form lib

One new file, `frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.ts`, exported through the folder's `index.ts` (HR-BARRELS-004), with no import from the `tools` domain (HR-PORTS-001):

- an ordering comparator over `{ sort, rowId }` (ascending, NULLs last, tie by `rowId`) and a function that returns the groups ordered with each group's definitions ordered. It replaces the host's `sort ?? Infinity` computed in the form and the form-embed. Implements the new ordering rule declared in the proposal.
- `customFieldGroupHasErrors(group, fields)`: `true` when any of the group's definitions has a field that is `invalid()` and `touched()` — the same semantics as the generated `<tab>HasErrors` computeds. A definition with no field in the record counts as no error.
- the class resolvers: the field class is `hlm(<per-type default>, definition.classes)` and the header class is `hlm(<default header classes>, group.headerClasses)`. `hlm()` (`@spartan-ng/helm/utils`, clsx + tailwind-merge) lets the admin class win only where it conflicts. `FIELD_COL_SPAN_CLASS` moves from the component into this file, so the default and the merge live together.

The host consumes them through computeds: `customFieldGroups` (ordered), `customFieldSectionGroups` (non-tab groups in a D2 form, every group elsewhere), `customFieldTabGroups` (D2 forms only), and a computed set of group-tab ids with errors, so the template never calls a function per change detection. The first tab's `HasErrors` (YAML or `main`) also ORs the section groups' errors. `findFirstTabWithErrors()` checks YAML tabs (or `main`) first, then group-tabs in order.

### D7 — Capture component changes stay presentational

- Fields and headers bind the D6 resolvers instead of the literal default classes.
- A group with `icon` renders `<img [src]="group.icon" alt="" class="size-4">` before its label in the section header; the host does the same on a group-tab trigger. Angular's URL sanitisation of `[src]` applies.
- New input `showGroupHeader` (default `true`). A group-tab panel passes `false`, because the panel's card title already shows the label; this also keeps `headerClasses` applying only to groups drawn as sections (including an `isTab` group drawn as a section in a dialog).

The class JSDoc keeps its presentational contract; it gains one line on who orders the groups (the host, through the lib).

### D8 — Schema and catalog contract

- `custom-field-group`: `isTab` (`boolean`, `nullable: false`, `defaultValue: false`), `headerClasses` (`varchar`, `maxLength: 510`), `icon` lengthened to `maxLength: 2046` (the byte-optimized URL length in `catalyst-schema/types-reference.md`) with its description rewritten as an image URL, and the `sort` description corrected to "NULLs last, ties by rowId".
- `custom-field-definition`: `sort` (`smallint`, `unsigned: true`, `nullable: true` — the same type as `group.sort`, so both orders share one comparator and one admin control), `classes` (`varchar`, `maxLength: 510`).
- Both modules are regenerated back and front with `catalyst generate ... --force` after `pnpm cli:build`; the `.origin` files are reconciled one by one, relevance first (HR-CODEGEN-001). The BC-scope files the regen rewrites without `.origin` (`tools.seed.ts`, `tools.navigation.ts`, `tools-icons.providers.ts`) are reverted unless a hunk belongs to this change.
- `pnpm db:generate --name add-custom-field-layout-columns` produces the drizzle migration; then `pnpm back:graphql:types` and `pnpm front:graphql:types`.
- The port types (`CustomFieldCatalogGroup`/`Definition`) and the capture types (`CustomFieldCaptureGroup`/`Definition`) gain `rowId`, `isTab`, `headerClasses`, `sort`, `classes`; the `tools` query maps them. No `order` is sent to the API: ordering is the lib's job, so it does not depend on API row order.

### D9 — Tailwind safelist as a documented contract

A new `@source inline(...)` block in `frontend/src/styles.css`, using brace expansion, lists `{,md:,lg:}col-span-{1..12}` and the margin and padding scale (`m`, `mx`, `my`, `mt`, `mr`, `mb`, `ml`, `p`, `px`, `py`, `pt`, `pr`, `pb`, `pl` over the default spacing steps). A comment block beside it states the contract: these classes are guaranteed in every build; anything else an administrator types is not; YAML `widget.span` does not rely on it because the generator writes those classes literally. The `catalyst-tools` skill's custom-fields section points to it. This directive is the architectural artifact recorded as owner-approved in the proposal (T-185, 2026-09-23).

AC #6 is verified by building the frontend and checking the emitted stylesheet for classes that appear in no source file (for example `lg:col-span-7`), not by a new kind of automated test: a CSS-build test would be a new test category, which the Architectural Artifact Gate reserves for the owner.

### D10 — Fixture coverage

The `fixture` BC front modules are regenerated: `custom-field-parent` (view mode, no YAML tabs) exercises D3 live, `custom-field-child` (dialog) exercises the section rule. No fixture gains a `widget.tab`: it would turn the only no-YAML-tabs fixture into a YAML-tabs one and lose the D3 case, and the YAML-tabs shape is covered by the generator test that renders and typechecks it (D11).

### D11 — Test strategy (TDD, test first)

- **Frontend** (`pnpm --filter aurora-front test -- --include 'src/@aurora/components/custom-field-capture-form/**'`, and the adapter spec under `src/app/domains/admin/apps/tools/custom-field-definition/data-access/`): lib spec for the ordering (NULLs last, `rowId` tie, definitions inside groups), for `customFieldGroupHasErrors` (invalid + touched, untouched, missing field) with a real Signal Form, and for the class resolvers, including the AC #5 case `md:col-span-4` → `col-span-12 md:col-span-4`; component spec for the merged classes, the icon image and `showGroupHeader`; adapter spec for the new mapped fields.
- **Generator** (`pnpm cli:test`, mocha): a new test file under `packages/cli/test/codegen/frontend/` rendering the form, form-embed, `form-body.eta` and `view-frame.eta` for a `hasCustomFields` module in the four cases (view without tabs, view with YAML tabs, dialog, embed), asserting the D2–D6 emission and running `typecheckRenderedFrontend` on each form; unit tests for the two new domain helpers under `packages/cli/test/generator/domain/`. The typecheck harness gains stubs for the new `@aurora` exports, the new capture-form input and `NgTemplateOutlet`. Existing tests that assert the old post-`form-body` placement for view-mode forms are updated to the new placement, never deleted.
- CLI-generated files (`@aurora-catalyst-generated`) are not TDD'd directly; they are covered at the `.eta` level.

## Risks / Trade-offs

- [The `tools` regen is mostly drift (as measured for `iam/account`)] → reconcile per file with `catalyst origin diff`, keep only hunks caused by the five new properties; restore the rest to `HEAD`.
- [Moving the capture form inside `<form>` makes Enter in a custom text field submit the form] → this is the Enter-to-submit contract the static fields already follow; the Save gate still decides.
- [A group-tab removed from the catalog while it is the active tab would leave no visible panel] → the catalog is fetched once per form instance, so the tab set changes at most once, from empty to loaded; `main` or the first YAML tab stays valid. Not guarded further (no incident).
- [An admin-supplied image URL makes the browser request an external host] → accepted by the owner; Angular sanitises unsafe URL schemes in `[src]`.
- [A class outside the safelist silently has no effect] → the contract comment says so, and the admin sees the result at a glance (no defensive fallback, golden rule 2).
- [Changing `view-frame.eta` for `hasCustomFields` touches every existing consumer] → today only the `fixture` BC declares `hasCustomFields`; it is regenerated in this change.
- [The packager mirror drifts] → regenerated after the business-rules promotion, before push.

## Migration Plan

1. The drizzle migration adds `is_tab boolean NOT NULL DEFAULT false`, `header_classes varchar(510)` to the group table, `sort smallint` and `classes varchar(510)` to the definition table, and widens `icon` to `varchar(2046)`. All changes are additive or widening, so existing rows and reads keep working (existing `icon` values stay as they are; none is rendered today).
2. Deploy backend and frontend together: the frontend catalog query requests the new fields.
3. Rollback: revert the frontend first; the added columns are harmless to the previous backend code. The migration is forward-only (drizzle has no down step); dropping the columns, if ever needed, is a new migration.
