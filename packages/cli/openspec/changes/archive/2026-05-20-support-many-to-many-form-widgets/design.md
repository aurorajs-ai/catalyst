## Context

The frontend codegen emits Spartan-migrated form components from per-aggregate YAML schemas. The form-body partial (`partials/form/form-body.eta`) already dispatches each property's `widget.type` to the right relational partial — including the three many-to-many variants (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`). Each of those partials emits `formControlName="<singularName>Ids"` against the form's `FormGroup`.

The bug: the FormGroup itself is built by a separate loop in `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:289`, and that loop currently calls `isAllowProperty(...{ allowManyToManyRelationShip: false })` — explicitly excluding every m2m property from the FormGroup. So the template emits a `formControlName` for a control that does not exist, and Angular throws `Cannot find control with name: applicationIds` at runtime.

Three companion gaps surface once the FormGroup gate is removed:

1. **Edit-mode hydration.** The form's existing `effect(() => signalForm.reset(init))` receives `init: T | null` shaped like the read aggregate (denormalized — `init.applications: OAuthApplication[]`). The FormControl for m2m is named `<singular>Ids` and expects `string[]`. A direct `reset` would never populate it.

2. **Required validation.** Angular's built-in `Validators.required` rejects `null`/`undefined` but accepts `[]`. For an m2m property declared `nullable: false`, "required" must also reject empty arrays.

3. **Output type honesty.** Today `save = output<<%= aggregate %>>()` types the form's output as the read aggregate, even though for m2m the emitted shape carries `applicationIds: string[]` (a key the read aggregate does NOT have). This was already a latent misalignment for m2m even before this change — m2o didn't surface it because FK ids exist in both read and write shapes. This change does NOT attempt to fix it; see Non-Goals.

The explore phase rejected three alternatives explicitly:

- **Move the mapping to the backend repository hook** (i.e. accept `applications: [{id}]` in the GraphQL input and unwrap server-side). Rejected because the field name would lie about its content, the symmetry is aesthetic rather than structural (write still needs a distinct `Ref` input type), and the change radius spans every existing m2m aggregate, every external API consumer, and every adapter.
- **Add `applicationIds` to the domain aggregate as a denormalized field.** Rejected because the aggregate represents the semantic relationship (denormalized `applications`); `applicationIds` is a write-side normalization artifact bound to a specific persistence strategy.
- **Auto-default a widget when m2m is declared without one.** Rejected — m2m widget presence is intentional opt-in per side of the relationship, controlling whether the m2m is gestionada from one endpoint, the other, or both.

## Goals / Non-Goals

**Goals:**

- M2M properties declared with one of the three m2m widget variants render a working form control with a `<singular>Ids: string[]` shape.
- Edit-mode initial values from the denormalized read aggregate populate the m2m FormControl correctly.
- Non-nullable m2m properties enforce "at least one selection" via a composable validator that integrates with the existing `getValidators` pipeline.
- The async-multiple-search-select variant works alongside the sync variants with zero additional template branching (the existing `needsOnSearch` flag in `relMeta` already wires the search/loadMore/loading I/O).
- Backend codegen, GraphQL schema, and repository hooks remain untouched — the `applicationIds: [ID]` mutation contract is preserved.

**Non-Goals:**

- Fixing the `save = output<<%= aggregate %>>()` typing misalignment. Tracked separately as `fix-form-output-typing`.
- Activating the `grid-select-multiple-elements` widget. Remains deferred pending `useRelationshipPivot` orchestration.
- Adding a default widget for m2m properties without `widget.type`. Opt-in stays opt-in.
- Changing the existing m2o behavior or the `select`/`search-select`/`async-search-select` widgets.
- Performance optimization of large-option m2m menus (a separate concern owned by the runtime components, not codegen).

## Decisions

### Decision 1: Map `applications → applicationIds` inside the form, not in the shell

The form component owns the projection from denormalized read shape to normalized write shape. The shell continues to pass `initial: <ReadAggregate> | null` unchanged.

**Why**: The shell is a generic data-access wrapper (`useAggregateShell`). Pushing form-specific shape concerns into it couples it to one consumer (this form) and prevents reuse for non-form contexts. The form already knows which properties are m2m (the same `relMeta` it uses to emit `<rel>Options` inputs); reusing that metadata to project the initial value keeps the knowledge in one place.

**Alternatives considered**:

- Shell pre-flattens `applications → applicationIds` before forwarding `initial`. Rejected: couples a generic composable to a specific form layout and breaks the "useAggregateShell does data, the form does UI shape" separation.
- Form receives two inputs (`initial` + `initialRelationIds`). Rejected: doubles the I/O surface for a problem the form can solve internally with no extra ports.

### Decision 2: `arrayMinLengthValidator(min: number)` is hand-authored, NOT codegen

The validator lives at `aurora-catalyst/frontend/src/@aurora/lib/validators/array-min-length.validator.ts` and is re-exported from the `@aurora` barrel. The codegen IMPORTS it; it does not emit it.

**Why**: Angular's built-in `Validators` set has no array-length validator. The function is small (≤10 lines), domain-agnostic, and the same instance is consumed across every m2m form. Putting it in the lib follows the precedent of `useAggregateShell` and other runtime primitives — codegen depends on stable lib symbols rather than re-emitting them per aggregate.

**Alternatives considered**:

- Inline as an anonymous function in every generated form. Rejected: duplicates the same closure across N forms; harder to unit test in isolation; cluttered diffs on regen.
- Build it inside the `@angular/forms`-side helpers (e.g., a wrapper around `Validators.minLength`). Rejected: `Validators.minLength` operates on strings (uses `.length` semantically tied to strings); applying it to `string[]` works by accident, not by contract, and silently passes `null` values. A dedicated array validator is more honest.

### Decision 3: Validator emission lives in `getValidators`, not in the template

The decision "this m2m needs `Validators.required + arrayMinLengthValidator(1)`" is computed inside `src/generator/domain/property-validators.ts` and rendered as a string array consumed by the form template's existing loop. The template stays declarative.

**Why**: `property-validators.ts` is already the single source of truth for "what validators does this property get". Extending it keeps the rule discoverable in one place and avoids spreading widget-specific logic across templates. The template's job is to splice the rendered array into the FormGroup definition, exactly as it does today for non-relational properties.

### Decision 4: Preserve the `applicationIds: [ID]` GraphQL contract

The mutation input contract (`OAuthCreateClientInput.applicationIds: [ID]`), the backend repository hook (`createdAggregateHook` / `updatedByIdAggregateHook` reading `aggregate.applicationIds`), and `aurora.types.ts` (generated by `graphql-codegen`, not by this CLI) all remain unchanged.

**Why**: The asymmetry between read (denormalized `applications`) and write (normalized `applicationIds`) is intentional and honest about the shape of the data crossing the wire. Forcing symmetry via a `[{id}]` wrapper trades honest naming for cosmetic parity, requires changing every existing m2m aggregate, and breaks any external consumer of the API. The form is the right place to absorb the read/write shape translation because that is literally its role as a UI adapter.

This decision was reviewed in the explore phase against the empirical patterns of major commercial APIs (Salesforce, Stripe, Shopify, Linear, HubSpot, Airtable all use ID references in writes; Notion and Contentful use minimal `{id}` wrappers but never the full object). The chosen approach aligns with the dominant pattern and rejects vestigial wrapping.

### Decision 5: M2M include is a CALL-SITE concern, emitted at each independent caller

The m2m include literal is emitted at each call site that issues a `findById` / `paginate` against an aggregate with m2m widgets. Three independent call sites cover all the read paths:

| Call site | Where the literal is emitted | What it does |
|---|---|---|
| Route resolver (Angular `ResolveFn`) | `<mod>.resolvers.ts` — list + detail variants | First-paint loads on route navigation: passes `constraint: { include: [...] }` to `queryPaginate` / `queryFindById`. |
| `usePaginatedDataTable` callback | `<mod>-list.component.ts` — inside `relationIncludes: () => [...]` callback config | Every interactive sort / page / search after route load. The preset flows the include into `constraint.include` on each `shell.list.paginate(input)` call. |
| `shell.fetchForEdit(id, vars)` (dialog onEdit, view detail edit) | `<mod>-list.component.ts` `onEdit` — passes `{ constraint: { include: [...] } }` as the second arg | Re-fetch when opening the edit dialog (dialog mode bypasses the resolver). |

**Why call-site emission, NOT config-driven defaults**:

We initially tried to centralize the constraint in `*_DETAIL_CONFIG.constraintFindById` / `*_LIST_CONFIG.constraintPagination` and have `useGraphqlDetail` / `useGraphqlList` merge them on every call. That approach was rejected for two reasons:

1. **Layer mixing in the configs**. The configs hold structural/definitional artifacts (GraphQL `DocumentNode`s, response keys, field strings). Mixing a runtime VARIABLE (`constraint` literal value) next to a `DocumentNode` like `queryPagination` is a codesmell — two different layers in the same object. The config answers "what query does this aggregate use", not "what variables should we pass at runtime".
2. **Hidden coupling in the composables**. Having `useGraphqlDetail.findById` silently merge a config-level default makes the hand-authored composable opinionated about a codegen concern. Each call site knows its own context; let it pass what it needs.

The cost of call-site emission is duplication: the same `{ association: 'applications' }` literal appears in (a) the resolver `queryPaginate`, (b) the resolver `queryFindById`, (c) the list-component's `relationIncludes`, (d) the list-component's `onEdit`. But all four are codegen-emitted from the same input (`schema.aggregateProperties.filter(m2m + widget)`), so they can never drift in practice. The DRY violation is at generated-code level, not at template level.

**Why `relationIncludes` (not a separate config field) on `usePaginatedDataTable`**: The preset already accepts `relationIncludes: () => unknown[]` for m2o navigation (from FK column metadata). M2m includes have the same wire format — they're all Sequelize `include` entries. The preset spreads them into `query.include` and `constraint.include` together. Reusing the existing port avoids a parallel "m2mIncludes" config field.

**Why frontend instead of backend `@ResolveField`**: The frontend already knows which m2m relations the form needs (it just emitted the FormControl and the edit-mode projection). Backend `@ResolveField` would centralize the logic server-side but: (a) aurora-core-back today has no codegen for that decorator, (b) lazy field resolvers risk N+1 unless paired with dataloader, (c) m2m relations are always needed when the form is rendered, so eager-loading via `include` matches the actual usage pattern.

**Alternatives considered**:

- **Config-driven defaults** (`*_DETAIL_CONFIG.constraintFindById`, `*_LIST_CONFIG.constraintPagination`, composables merge). Rejected: layer mixing in configs + hidden coupling in composables. See above.
- **Always include all m2m relations regardless of widget**. Rejected: violates the opt-in model.
- **Backend `@ResolveField`**. Rejected: see above.

### Decision 5b: Sync widget option loaders use `queryGet`, async use `queryPaginate` first-page

Originally the resolver loaded options for ALL widget variants via `queryPaginate` with `limit: 1000` (for sync) or `DEFAULT_PAGE_SIZE` (for async). The sync case is dishonest semantically — sync widgets pre-load the full option set, which is not a paginated read but a flat list read. `queryPaginate` carries pagination shape overhead (`{ rows, total, count }`) that gets immediately unwrapped via `.pipe(map(d => d.rows))`.

The split is now:
- **Sync widgets** (`select`, `multiple-select`, `search-select`, `multiple-search-select`): use `queryGet<TargetAggregate>(LIST_CONFIG.queryGet, LIST_CONFIG.getKey, ...)`. Returns `Observable<T[]>` directly — no pagination wrapper, no unwrap.
- **Async widgets** (`async-search-select`, `async-multiple-search-select`): keep `queryPaginate` with `limit: DEFAULT_PAGE_SIZE` for the first page. Host components load more via the `searchChange` debounced output.

To support `queryGet`, `<MOD>_LIST_CONFIG` gains `queryGet: getQuery, getKey: 'objects'` (the get-query and its response key, alongside the existing `queryPagination` / `paginationKey`). The graphql.ts template already emits `getQuery`, so no further .graphql.ts changes are needed.

### Decision 6: Symmetric coverage across the three m2m widget variants

All three widget types — `multiple-select`, `multiple-search-select`, `async-multiple-search-select` — receive the same treatment with no per-widget branching in the FormGroup builder, the effect projection, or the validator emission. The existing `relMeta` in the form template already distinguishes the variants where it matters (async gets `<rel>Search`, `<rel>LoadMore`, `<rel>Loading`; sync search-select gets `<rel>AsOptions` computed; simple select gets `<rel>ItemToString`). The FormControl shape is identical for all three (`string[]`).

**Why**: The variants differ only in how the user picks from the option set. The data shape and validation semantics are the same. Branching per-variant in the FormGroup or in validators would be accidental complexity.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| **Regen of existing aggregates without m2m widget breaks unexpectedly.** | The change is gated on the property having BOTH `relationship.type: 'many-to-many'` AND a `widget.type`. Aggregates without an m2m widget (the current vast majority) emit identical output to before. The FormGroup-builder filter that today drops `allowManyToManyRelationShip: false` is replaced by the more conservative gate `relationship.type === 'many-to-many' && widget?.type`. Verified during explore — only `o-auth/client.applications` qualifies in the current schema corpus. |
| **`AURORA:FORM-FIELDS` preservation region collides with the new FormGroup logic.** | The FormGroup definition lives in the CLASS body, OUTSIDE any preservation region. Only the `<form>` template body inside `template:`-string is inside the region. The new FormControl emission and the `effect` projection are emitted in the class body and are unaffected by user customizations of the field markup. |
| **`arrayMinLengthValidator` import collides with an existing user-defined symbol.** | The `@aurora` barrel re-export uses the canonical name. If a project ever introduces a colliding symbol, the import manager raises a duplicate-import error at regen, surfacing the collision at codegen time rather than at runtime. No existing symbol named `arrayMinLengthValidator` lives in `aurora-catalyst/frontend/src/` (verified by grep during explore). |
| **Edit-mode projection silently strips fields the user added to the read aggregate.** | The projection is shallow — it adds `<singularName>Ids` and lets the rest of `init` flow through via the spread. Any extra field on `init` (custom GraphQL extension, user-added denormalization) is preserved. The denormalized `<plural>` field on `init` IS kept on the spread; the FormGroup simply does not have a control of that name, so Angular ignores it on `reset`. |
| **The output type lies for m2m (`signalForm.value as Aggregate` carries `applicationIds` which is not on `Aggregate`).** | Acknowledged. Pre-existing for m2o (less visible because FK ids exist in both shapes). Tracked separately as `fix-form-output-typing`. This change does NOT make the misalignment worse — only more obvious. |
| **Async-multiple-search-select wiring relies on shell-supplied search/loadMore handlers; if the shell does not connect them, the m2m select degenerates to a single-page in-memory filter.** | Pre-existing behavior for `async-search-select` (single-cardinality). This change inherits the same contract. The form emits `<rel>Search` / `<rel>LoadMore` outputs; the shell decides whether to handle them. Falls back gracefully (no runtime error). |

## Migration Plan

1. Land the codegen template + domain changes (FormGroup builder, effect projection, validator emission).
2. Hand-author `arrayMinLengthValidator` in `aurora-catalyst/frontend/src/@aurora/lib/validators/` and add the barrel re-export.
3. Run `catalyst generate` against `aurora-catalyst` (the canonical reference project) to regenerate every aggregate. The only aggregates that should change output are those declaring an m2m property with a widget — currently `o-auth/client` (`applications` with `widget.type: multiple-select`).
4. Review the resulting `.origin` files for `o-auth/client/features/<mod>-form.component.ts`. Expect three diffs: a new `applicationIds` entry in the FormGroup builder, an enriched `effect` projection, and (if applicable) an `arrayMinLengthValidator` import.
5. Smoke test the rendered form in the dev browser: open the OAuth client list, open the dialog for an existing client, verify the `applications` multiple-select is pre-populated; create a new client, select two applications, save, verify the mutation payload carries `applicationIds: [...]` and the repository hook persists the pivot rows.

No rollback strategy needed — the change is purely additive within the codegen. If a regression appears, revert the catalyst CLI commit; existing generated code does not depend on the new path.

## Open Questions

None at proposal time. The decisions above were settled in the explore phase.
