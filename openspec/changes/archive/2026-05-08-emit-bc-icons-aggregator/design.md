## Context

The Aurora frontend sidebar registers icons via Angular's DI: `nav-main.ts` declares `providers: [provideIcons({ lucideShield, lucideTag, ... })]` and child components (`nav-sub-items.ts`) inherit those registrations. `<ng-icon [name]="item.icon" />` looks up the icon by name in the DI registry — if the name is unregistered, the element renders empty (no SVG, no error).

The codegen splits responsibilities across two layers:

- **Application templates** (`src/templates/frontend/application/`): one-shot scaffold copied at project init. Includes `nav-main.ts`. Hand-maintained after the initial copy. Not regenerated.
- **Codegen templates** (`src/templates/codegen/frontend/module/`): regenerated on every `aurora load front module ...`. Includes `<bc>.navigation.ts` (initial scaffold) plus AST-level mutations performed by `code-writer.ts` (e.g., `generateFrontNavigation` adds `NavItem` entries to the existing array, with optional `icon: 'lucideXxx'`).

The mismatch: codegen routinely adds icons to `<bc>.navigation.ts` but never updates `nav-main.ts`. The hand-maintained loop is fragile — every developer who adds a new module with an outline icon must remember to also touch `nav-main.ts`. Two real cases were observed in `aurora-catalyst` on 2026-05-08 (`lucideUserCog2` for Accounts, `lucideUsers` for Roles) where the icon appeared in `iam.navigation.ts` but the corresponding `<ng-icon>` rendered empty until a manual fix.

## Goals / Non-Goals

**Goals:**

- Eliminate the silent drift between `<bc>.navigation.ts` and `nav-main.ts` provideIcons.
- Establish a clear ownership boundary: BC-specific icons are codegen-owned (in a per-BC aggregator); framework-level icons (sidebar chrome — `lucideSquareTerminal`, `lucideChevronRight`, `lucideLayoutDashboard`) stay inline in `nav-main.ts`.
- Keep the code-writer's mutation surface tightly scoped: write the per-BC aggregator (full overwrite, idempotent), and add ONE `import` + ONE spread to `nav-main.ts` exactly once per BC.
- Keep existing `nav-main.ts` modifications (template syntax, sidebar group rendering, custom logic) untouched — the bootstrap operates ONLY on the imports list and the `provideIcons` argument object.

**Non-Goals:**

- Generating `nav-main.ts` from scratch as a codegen-target. Mass-rewriting it on every module regen would clobber any framework-level customization developers add (custom logic, different sidebar layouts, etc.).
- Pruning unused icons. The aggregator regenerates from the current `<bc>.navigation.ts` content — when a NavItem is removed, its icon naturally drops from the next regen. There is no incremental-prune logic.
- Per-module aggregators (e.g., `iam-tag-icons.providers.ts`). The granularity is per-BC because that matches the lifecycle of `<bc>.navigation.ts` and keeps the aggregator count manageable as the system scales.
- Migrating framework chrome icons out of `nav-main.ts`. Those belong to the sidebar shell, not to any BC; they have a different lifecycle and should not be touched.
- Cross-icon-library support. The aggregator hardcodes `@ng-icons/lucide`. If a future BC adopts a different icon library, that's a separate change with its own design.

## Decisions

### Decision 1 — Per-BC aggregator file, full rewrite each regen

The aggregator file `<bc>-icons.providers.ts` is fully rewritten on every regen, deterministically derived from `<bc>.navigation.ts`. No partial updates, no diff merging. Shape:

```ts
/**
 * @aurora-catalyst-generated
 * @source frontend/src/app/domains/admin/bounded-contexts/<bc>/<bc>.navigation.ts
 */
import { lucideShield, lucideTag, lucideUsers } from '@ng-icons/lucide';

export const iamIcons = {
  lucideShield,
  lucideTag,
  lucideUsers,
};
```

Icons are sorted alphabetically (deterministic output). The `iconN: lucideXxx` keys use the icon's identifier name verbatim — no aliasing — so the spread `{...iamIcons}` works without renaming collisions, and so the developer reading the file recognizes the names from the `@ng-icons/lucide` library.

**Alternative considered:** emit per-BC aggregators as a Map or Record< string, IconNamespace > and let `nav-main.ts` iterate. Rejected — the current Aurora convention uses a plain object literal for `provideIcons`, and shifting to a Map would require touching every consumer that introspects the icon registry. Object literal with verbatim identifier keys is the simplest fit.

**Alternative considered:** maintain the aggregator incrementally (append on add, remove on delete). Rejected — full rewrite is simpler, cheaper, and impossible to drift out of sync with the source. The cost of a full rewrite is ~10 lines of TypeScript per BC.

### Decision 2 — `nav-main.ts` consumes aggregators via spread, framework icons stay inline

After bootstrap, `nav-main.ts` looks like:

```ts
import { iamIcons } from '../../bounded-contexts/iam/iam-icons.providers';
// ... other BC aggregators

@Component({
  providers: [
    provideIcons({
      // Framework icons (sidebar chrome — hand-maintained)
      lucideSquareTerminal,
      lucideBot,
      lucideBookOpen,
      lucideSettings2,
      lucideLayoutDashboard,
      lucideChevronRight,
      // BC aggregators (codegen-owned)
      ...iamIcons,
      // ...
    }),
  ],
  // ...
})
```

The visual separation (comment lines) is intentional — it signals to a future maintainer which icons are codegen-owned and which are not. The bootstrap places aggregator spreads AFTER framework icons and AFTER any pre-existing BC spreads, in alphabetical order by BC name. Framework icons keep their existing order (no reshuffling).

**Alternative considered:** store framework icons in their own aggregator file (`framework-icons.providers.ts`) for symmetry. Rejected — framework icons have a fundamentally different lifecycle (they belong to the sidebar shell, not to any BC), and a `framework-icons.providers.ts` would be a hand-maintained file just like `nav-main.ts` is today, providing no automation benefit while adding a layer of indirection.

### Decision 3 — Code-writer split: aggregator helper + one-shot bootstrap

Two distinct code-writer methods:

- `generateFrontIconsProviders(srcDir, boundedContextName)` — reads `<bc>.navigation.ts` via ts-morph, walks the `NavItem` tree, collects `icon` strings (deduplicated), and rewrites `<bc>-icons.providers.ts`. Runs on EVERY module regen (cheap, idempotent).
- `registerBcAggregatorInNavMain(srcDir, boundedContextName)` — mutates `nav-main.ts` to add the `import` and the spread. Idempotent: detects existing entries and returns early.

Both run from `front.handler.ts` after `generateFrontNavigation` (line 340). The bootstrap method is invoked unconditionally — its idempotence guarantees that calling it on every regen is safe and only does work the first time.

**Alternative considered:** invoke the bootstrap only on `aurora load front bounded-context` (the BC scaffold command) instead of on every module regen. Rejected — increases the surface area of "things that must be in the right state before module regen works." Idempotent unconditional invocation is the simpler model.

### Decision 4 — Lucide-only import path; future libraries deferred

The aggregator hardcodes `import { ... } from '@ng-icons/lucide'`. Aurora's existing convention for icons is lucide-only (every existing icon name in the codebase starts with `lucide`). A future BC using a different library (`@ng-icons/heroicons`, etc.) would need to extend the helper to dispatch by icon-name prefix and emit multiple imports — out of scope for this iteration because no such case exists today.

If/when it does, the helper can branch: `lucide*` → `@ng-icons/lucide`, `hero*` → `@ng-icons/heroicons`, etc., without changing the aggregator's shape (still a single object literal — Angular's `provideIcons` doesn't care about library origin).

### Decision 5 — Icons collected from `<bc>.navigation.ts` only, not from per-component declarations

The aggregator collects icons strictly from the `NavItem.icon` and `NavSubItem.icon` fields in `<bc>.navigation.ts`. It does NOT scan generated component files for inline icon usage (e.g., `name="lucideXxx"` in a list-component template), because:

- Those icons are scoped to their component's `provideIcons`, not to the sidebar.
- Scanning component templates is fragile (string heuristics, not AST).
- The sidebar is the only consumer that needs the centralized registry.

The aggregator's source of truth is exactly `<bc>.navigation.ts` — same file the existing `generateFrontNavigation` already maintains.

## Risks / Trade-offs

- **[Risk] Bootstrap on `nav-main.ts` is AST-level mutation of an application-template file.** If a developer customizes `nav-main.ts` (adds a new framework icon, reorders existing icons, restructures the providers array), the bootstrap could either fail to detect the existing structure or place new entries in the wrong location. Mitigation: the bootstrap is conservative — it appends to the imports list (alphabetical insertion) and to the `provideIcons` argument object (after the last existing spread; or end of object if none); it does not reorder existing entries; it does not delete anything. Developers who restructure `nav-main.ts` heavily can opt out by manually wiring aggregator imports.

- **[Risk] If a developer hand-edits `<bc>-icons.providers.ts` (e.g., to add a manual icon override), the next regen overwrites the change.** Acceptable: the file carries the `@aurora-catalyst-generated` header and has no preservation regions. The intended workflow is to add icons via `<bc>.navigation.ts` (which is the source of truth). Manual edits to the aggregator are a misuse pattern.

- **[Risk] An existing project's `nav-main.ts` may not be in a shape the bootstrap understands.** For example, if the developer wrote `provideIcons({ ...allIcons })` where `allIcons` is a custom variable, the bootstrap may not know where to insert the BC spread. Mitigation: detect the canonical shape (object literal as direct argument to `provideIcons`); if not present, log a warning and skip the bootstrap (developer wires manually). The aggregator file still gets emitted, so the developer can add the spread by hand.

- **[Risk] The bootstrap touches `nav-main.ts` only on FRONTEND module regens. If the BC has no modules yet (just a scaffold), the bootstrap never runs.** Mitigation: the same bootstrap can be invoked from a future `aurora load front bounded-context` step (out of scope for this proposal but a clean extension). For now, the first module regen of a BC triggers the bootstrap.

- **[Trade-off] Two new code-writer methods add ~80-120 LOC to maintain.** Acceptable — the alternative is silent visual drift that costs a developer ~10 minutes to diagnose every time it occurs (icon missing in sidebar). One-time codegen investment vs recurring per-module manual sync.

- **[Trade-off] One-time migration cost for `aurora-catalyst`** to refactor its current `nav-main.ts` (which lists ~13 icons inline) into framework-icons + iam aggregator. Documented in the migration plan; does not block the change.

## Migration Plan

1. Land the codegen change (helper + bootstrap + scaffold-template update) in a single commit on `aurora-catalyst-cli`.
2. In `aurora-catalyst`:
   - Run `aurora load front module -n iam/<any module>` to trigger `generateFrontIconsProviders` for `iam` — emits `iam-icons.providers.ts`.
   - The bootstrap appends `import { iamIcons }` and `...iamIcons` to `nav-main.ts`.
   - Manually remove from `nav-main.ts` the BC-specific icons that now live in `iamIcons` (e.g., `lucideShield`, `lucidePuzzle`, `lucideTag`, `lucideGitFork`, `lucideUserCog2`, `lucideUsers`). Framework icons stay (`lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight`).
   - Verify in browser: every icon still renders.
3. Repeat step 2 per BC if more bounded contexts exist (currently only `iam`).
4. Rollback: revert the codegen commit, regenerate the BC, and the aggregator file disappears (the import in `nav-main.ts` becomes a dead reference; clean up by hand).
