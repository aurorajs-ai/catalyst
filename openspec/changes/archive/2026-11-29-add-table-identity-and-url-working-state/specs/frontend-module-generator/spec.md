## ADDED Requirements

### Requirement: List-component template emits the `tableId`

The `<mod>-list.component.ts` template SHALL emit a `tableId` with the format `<bc>.<module>.list`, built from the module's bounded context and module name in the YAML (camelCase segments), and SHALL pass it to `au-column-toggle`. A list that supports embedding SHALL use `<bc>.<module>.embed` instead while it runs with `mode() === 'embed'`, because its embedded columns differ from the standalone ones and the persisted layout must not leak between the two. The route-owning list SHALL also bind its working state to the URL; a list in `mode="embed"` SHALL keep its working state in memory.

#### Scenario: Id emitted from the YAML

- **WHEN** the codegen processes module `tag` of bounded context `iam`
- **THEN** the emitted `tag-list.component.ts` declares `tableId` equal to `iam.tag.list` and binds it to `<au-column-toggle>`

#### Scenario: Multi-word segments keep camelCase

- **WHEN** the codegen processes module `businessPartner` of bounded context `businessPartnerPortal`
- **THEN** the emitted `tableId` is `businessPartnerPortal.businessPartner.list`

#### Scenario: Embedded instance has its own id

- **WHEN** the emitted list of an embed-capable module runs with `mode() === 'embed'`
- **THEN** its column toggle receives `<bc>.<module>.embed`, and in standalone mode `<bc>.<module>.list`

#### Scenario: Embed mode does not bind the URL

- **WHEN** the emitted list runs with `mode() === 'embed'`
- **THEN** the component does not read or write the URL query params and holds its working state in memory

## MODIFIED Requirements

### Requirement: List-component resolver prefetch via `paginated.seed()`

The `<mod>-list.component.ts` template SHALL consume the route resolver's first page by calling `this.paginated.seed(seed)` from the component's `constructor()`, where `seed` is read from `this.route.snapshot.data['pagination']`. The component SHALL NOT initialize a `pagination` signal from the resolver data. The resolver SHALL fetch that first page with the working state parsed from the URL (search, sort, page, size, filter), or restored from the per-`tableId` stored copy, and SHALL fall back to page 0 with the default sort only when no valid state exists. The component SHALL hydrate `paginated` with the same state so the seeded page and the table state agree.

When the resolver returns a relational shape `{ pagination, <rel>Options }` (modules with relational widgets), only `pagination` SHALL be passed to `seed()`; `<rel>Options` SHALL continue to feed signal-backed inputs as before.

When the component runs in `embed` mode (and `supportsEmbed === true`), `paginated.seed()` SHALL NOT be called (the resolver is not consulted in embed); instead the component SHALL call `void this.paginated.refetch()` from `ngOnInit()`.

#### Scenario: Standalone list seeds first page from resolver

- **WHEN** a list component is rendered as a standalone route with a resolver-provided pagination
- **THEN** the constructor reads `route.snapshot.data['pagination']` and calls `this.paginated.seed(seed)` if defined

#### Scenario: Embed list refetches on init instead of seeding

- **WHEN** a list component runs with `mode() === 'embed'` (a host detail shell embeds it)
- **THEN** the constructor does NOT call `paginated.seed()` and `ngOnInit` invokes `void this.paginated.refetch()`

#### Scenario: Resolver with relational options seeds only pagination

- **WHEN** the aggregate has at least one relational widget and the resolver returns `{ pagination, <rel>Options }`
- **THEN** the constructor calls `paginated.seed(dataResolved.pagination)` and the `<rel>Options` signals are initialized from `dataResolved.<rel>Options`

#### Scenario: Resolver reads the URL state

- **WHEN** the route is opened as `/iam/tag?page=2&size=20&sort=-name`
- **THEN** the resolver fetches page 2 with 20 rows ordered by `name` descending and the seeded `paginated` state reports the same page, size and sort

#### Scenario: Resolver without URL state keeps the defaults

- **WHEN** the route is opened with no params and no stored copy for `iam.tag.list`
- **THEN** the resolver fetches page 0 with the default sort

#### Scenario: Invalid URL state falls back

- **WHEN** the route is opened with `?page=-1`
- **THEN** the resolver fetches page 0 and the invalid param is handled by the strict parser's drop-and-notify policy
