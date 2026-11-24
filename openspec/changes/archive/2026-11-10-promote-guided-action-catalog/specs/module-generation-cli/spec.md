## MODIFIED Requirements

### Requirement: In-place code-writer patchers honor the ignored-file marker and log every mutation

Every one of the eighteen `CodeWriter` methods that patches an existing file in place — fifteen via ts-morph, two via direct JSON rewrite, one via a comment-preserving YAML document edit — SHALL honor the extension-aware `ignored file` sentinel, the same first-line marker `catalyst origin ignore` writes and `file-writer.ts` already checks. These patchers currently bypass it because the check lives only in the template-rendering path (`handleExistingFile`), so a file the developer has explicitly opted out of is still mutated on every regeneration, with no way to stop it.

What honoring the sentinel MEANS is decided by the target file, in exactly two shapes. The discriminator is not the write shape but the consequence of a missing entry:

**FULL-REWRITE targets** — a module still WORKS without the entry (a missing route is a dead link, a missing translation key renders as the key), so "this file is fully hand-maintained now" is a coherent opt-out. Eleven patchers: `generateFrontRoutes`, `declareFrontBoundedContext`, `generateFrontNavigation`, `registerFrontNavigation`, `generateFrontIconsProviders`, `registerBcAggregatorInNavMain`, `generateFrontTranslations`, `generateFrontNavigationTranslation`, `declareFrontComponents`, `generateBackTestingForeignReferences`, `appendCreateGuidedAction` (the bounded context's `blueprint/<bc>/actions.yaml`; a missing action means the screen offers no guided creation, the module still works). The last one appends and never rewrites, but it is classified by the consequence of a missing entry, not by its write shape. On the marker they SHALL skip the file entirely, leaving it byte-identical and reporting the skip.

**REQUIRED-APPEND targets** — the module cannot function without the entry, so a silent skip ships a broken module. Seven patchers, with what a missing entry costs:

| Patcher | Target | Missing entry means |
| --- | --- | --- |
| `addSeedPermissions` | `@app/<bc>/<bc>.seed.ts` | every `@Auth`-guarded endpoint of the module is unreachable |
| `declareBackSchemaInBcRelations` | `@app/<bc>/<bc>.relations.ts` | the module's table is outside the bounded context's relations graph |
| `registerBcInDrizzleAggregation` | `@config/drizzle/aurora-drizzle-schema.ts` | the bounded context never joins the ORM schema |
| `registerModuleInFieldSchemaRegistry` | `@config/drizzle/aurora-field-schemas.ts` | `masked-property-query-guard` fails OPEN for the aggregate |
| `declareBackApplicationItemsInModule` | `@api/<bc>/<bc>.module.ts` | the module's resolvers and controllers are never registered — the app boots fine and every endpoint is simply absent |
| `declareBackBoundedContextModuleInApplicationModule` | `app.module.ts` | `<Bc>Module` is never imported by `AppModule` |
| `generateBackAppBoundedContextReferences` | `@app/<bc>/index.ts` | handlers, services and repository never enter the bounded context's arrays — NestJS DI fails at boot |

On the marker these SHALL abort the run with an actionable error naming the file, what it needed to append, and the remedy — never a silent skip.

The hard stop SHALL fire only when the generator ACTUALLY has something to append. A required-append patcher SHALL evaluate its own idempotency FIRST: when its entry is already present and byte-correct, the run SHALL continue silently against the ignored file, with no error and no write. "The file is an append target" is not the trigger; "an append is due" is. Otherwise a consumer who adopted one of the seven with `catalyst origin ignore` — a documented, supported action — could no longer generate ANY module of that bounded context, and the error would claim an append was needed when none was.

The error message SHALL NOT promise a protection the target does not have. Three of the seven are in `AVOID_OVERWRITING_FILES` and the other four are rendered by no template at all, so NONE of them can ever produce an `.origin`: `.origin` is written only by the template path, which never reaches these files. The module lock is a separate matter and DOES cover several of them — a run without `--force` records a lock entry for `<bc>.seed.ts`, `@app/<bc>/index.ts` and `@api/<bc>/<bc>.module.ts`, and 27 of this repository's 53 back lock files carry the seed entry today. What a lock entry buys here is detection, not protection: with no template rendering over the file there is nothing for the integrity check to gate, so what actually keeps hand edits is that nothing rewrites these files wholesale.

Every in-place mutation that actually changes a file SHALL be logged with the patcher's name and the file's path (gated by `--verbose`), and the run's closing summary SHALL report how many files were patched in place (always, regardless of `--verbose`). A run that finds nothing to change SHALL NOT write to disk and SHALL NOT log a mutation for that file. Today these writes are silent (`safeCodeWriterRun` logs only failures), which is how a `--force` sweep resurrected deliberately-deleted routes in two bounded-context route files without anyone noticing until the diff was read.

The generator SHALL NOT attempt to infer that a missing generated artifact was deliberately deleted: reconciliation stays declarative. The schema-first remedy for "this route must not exist" is `excludedOperations` in the aggregate's YAML (already honored by `generateFrontRoutes`); the whole-file remedy is the `ignored file` sentinel, valid on a FULL-REWRITE target. No heuristic third mode is introduced.

#### Scenario: A route file marked as ignored is never patched

- **GIVEN** `frontend/src/app/domains/admin/apps/iam/iam.routes.ts` starts with the `// ignored file` marker
- **WHEN** `catalyst generate front module --name=iam/user --force` runs
- **THEN** the routes file is left byte-identical
- **AND** the run reports the file as ignored
- **AND** no route is inserted, removed, or reordered in it

#### Scenario: An effective in-place patch is logged and counted

- **GIVEN** a bounded-context routes file without the ignored marker and without this module's list route
- **WHEN** the frontend module codegen runs
- **THEN** the run logs the patch naming the patcher and the file path
- **AND** the closing summary counts the file among those patched in place

#### Scenario: A no-op reconciliation writes nothing and logs no mutation

- **GIVEN** a bounded-context routes file already containing exactly the routes this module expects
- **WHEN** the frontend module codegen runs
- **THEN** the file's mtime and content are unchanged
- **AND** no in-place mutation is logged for it

#### Scenario: An ignored required-append target with the entry MISSING aborts the run

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and carries no permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run aborts with an error naming the file, the permission block it needed to append, and the remedy
- **AND** the ignored file is left byte-identical

#### Scenario: An ignored required-append target with the entry ALREADY PRESENT is a silent no-op

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and already carries a byte-correct permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run does NOT abort
- **AND** the ignored file is left byte-identical
- **AND** no mutation is logged for it

#### Scenario: A run aborted by the hard stop leaves a consistent lock and says what landed

- **GIVEN** a generation whose required-append hard stop fires after the `@app` and `@api` files have already been written
- **WHEN** the run aborts
- **THEN** the module lock is persisted for every file already written
- **AND** the run reports how many files it had already emitted before aborting
- **AND** the next `--force` regeneration does NOT report those files as user-modified


#### Scenario: An action catalog marked as ignored is never appended to

- **GIVEN** `blueprint/alpha/actions.yaml` starts with the `# ignored file` marker and has no entry `create-order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs
- **THEN** the catalog is left byte-identical
- **AND** the run reports the file as ignored and does not abort

## ADDED Requirements

### Requirement: Generating a frontend module seeds its creation action in the bounded context catalog

`catalyst generate front module --name=<bc>/<module>` SHALL append one guided action of kind `create`
for the module to the bounded context's catalog `blueprint/<bc>/actions.yaml` when ALL of these hold: the
catalog has no entry with the id `create-<module>` and no entry of kind `create` for the route
`/<bc>/<module>`; the module does not exclude the `create` operation from its `ui` layer
(`excludedOperations`); and the bounded context has a manual, that is, at least one language directory
`blueprint/<bc>/manual/<lang>/`. When the catalog does not exist and the conditions hold, the generator
SHALL create it. The appended entry SHALL be:

- `id`: `create-<module>`;
- `route`: `/<bc>/<module>`, the same url the generator writes into the navigation tree;
- `kind`: `create`;
- `tourId`: `general.form`, omitted when the module declares `front.detailMode: dialog` (the creation
  form opens in a dialog over the list, so the URL does not change);
- `label`: one provisional text per language directory of the manual — `Crear <module>` for `es`,
  `Create <module>` for `en` and for any other language — for a person to polish later.

The generator SHALL NOT modify, reorder or remove an existing entry, and SHALL keep the comments and
formatting of the existing file. It SHALL NOT generate actions of any other kind, SHALL NOT generate an
action from `catalyst generate back module`, and SHALL NOT remove the entry of a deleted module (the
manual compile then fails on its unknown route). The catalog SHALL NOT be tracked by the module lock
and SHALL never produce an `.origin` file. A run that appends nothing SHALL NOT write the file.

#### Scenario: A new module gets its creation action

- **GIVEN** the bounded context `alpha` has `blueprint/alpha/manual/es/` and `blueprint/alpha/manual/en/`,
  and `blueprint/alpha/actions.yaml` has no entry for `/alpha/order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs for a module in `view` mode
- **THEN** the catalog gains `create-order` with route `/alpha/order`, kind `create`, tour
  `general.form` and the labels `Crear order` (`es`) and `Create order` (`en`)

#### Scenario: A polished entry survives the regeneration

- **GIVEN** `blueprint/alpha/actions.yaml` declares `create-order` with the label `Crear un pedido`, and a
  comment line above it
- **WHEN** `catalyst generate front module --name=alpha/order --force` runs
- **THEN** the catalog is byte-identical

#### Scenario: An entry renamed by hand is not duplicated

- **GIVEN** `blueprint/alpha/actions.yaml` declares the `create` action `create-campaign` for the route
  `/alpha/order`
- **WHEN** `catalyst generate front module --name=alpha/order` runs
- **THEN** no entry `create-order` is appended and the file is not written

#### Scenario: A dialog-mode module gets no tour

- **WHEN** the generator appends the creation action of a module with `front.detailMode: dialog`
- **THEN** the appended entry has no `tourId`

#### Scenario: A module that excludes creation from the UI gets no action

- **WHEN** the module lists `create` in `excludedOperations` for every layer, or for the `ui` layer
- **THEN** the catalog is not created or written

#### Scenario: A module that excludes creation only from another layer still gets its action

- **WHEN** the module excludes `create` only from the `rest` layer
- **THEN** the creation action is appended

#### Scenario: A bounded context without a manual gets no catalog

- **WHEN** the bounded context has no `blueprint/<bc>/manual/<lang>/` directory
- **THEN** no `blueprint/<bc>/actions.yaml` is created

#### Scenario: A missing catalog is created

- **GIVEN** the bounded context has a manual and no `blueprint/<bc>/actions.yaml`
- **WHEN** the frontend module is generated
- **THEN** `blueprint/<bc>/actions.yaml` exists holding only the module's creation action, and the manual
  compile accepts it

### Requirement: The module schema accepts the assistant flag on the module and on a property

A module YAML SHALL accept an optional module-level `hasAssistant` that, when present, SHALL be a
literal boolean; absent SHALL mean `false`, and no existing module YAML SHALL need to declare it. A
property SHALL accept an optional `hasAssistant` that, when present, SHALL be a literal boolean, with
the same validation as `readOnly` and `createOnly`; `false` excludes the property from the fields the
assistant may fill. Loading a module YAML whose module-level or property-level `hasAssistant` is not a
literal boolean SHALL fail before any file is written, naming the module and, for a property, the
property. The flag SHALL be preserved by a Google Sheets pull, which keeps YAML keys the sheet does not
carry. A property of type `password` or `encrypted` SHALL never be fillable, whatever it declares.

#### Scenario: A module without the flag loads unchanged

- **WHEN** a module YAML that does not declare `hasAssistant` is loaded
- **THEN** it loads and its module-level `hasAssistant` is never `true`, so no field of the module is
  fillable (the flag stays absent, like `hasCustomFields`)

#### Scenario: A non-boolean flag fails the load

- **WHEN** a property declares `hasAssistant: "no"`
- **THEN** loading the module fails naming the module and the property, and no file is written

#### Scenario: The flag survives a sheets pull

- **GIVEN** a module YAML with `hasAssistant: true` and a property with `hasAssistant: false`
- **WHEN** `catalyst sheets pull` rewrites that module from its sheet
- **THEN** both declarations are still in the module YAML
