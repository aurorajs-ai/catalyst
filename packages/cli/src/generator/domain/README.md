# Package manifest

A manifest is the hand-written, declarative contract of one installable package. The source of
truth is `cliter/packages/<package>.yaml`; the validator is `package-manifest.ts`
(`parsePackageManifests`) and nothing else restates its rules.

| Reader | What it takes from the manifest |
| --- | --- |
| Packager (`scripts/packager/`, see its `README.md`) | `backend.paths` and `frontend.paths` decide what is published; the manifest is copied into the tree as `package.yaml` |
| `catalyst add` / `catalyst upgrade` | `requires`, the composition fields, `env` and `dependencies`, read from the published `package.yaml` (`loadTemplatePackageManifests`) |

## What belongs in a manifest

Data only. An unknown field is an error.

| Field | Holds |
| --- | --- |
| `name`, `label` | `name` equals the file name; `label` is what the `catalyst add` picker shows |
| `requires` | Names of the packages installed together with this one. No version ranges: CLI, core and every package share one version. Must name a package that has a manifest and must not form a cycle |
| `env` | `.env` keys the package needs. A string is a development default, written after the merge only when the key is absent. `null` marks a required key with no valid default; it is only reported when missing |
| `backend.paths`, `frontend.paths` | Copy paths relative to `backend/` or `frontend/`. An empty list means the half is not installed |
| `backend.dependencies`, `frontend.dependencies` | npm dependencies, each pinned to an exact `x.y.z` |
| `backend.modules` | Bounded contexts whose `<Pascal(bc)>Module` goes into `AppModule.imports` |
| `backend.aggregates` | Per bounded context, the modules whose aggregates the Drizzle and field-schema aggregators register (`customFields: true` also registers the custom-field-value aggregate) |
| `backend.relations` | Cross-BC Drizzle relations per owning schema key, in the shapes `one`, `many` and `many` with `through` |
| `backend.bridges` | `imports` (bounded contexts `BridgesModule` imports) and `providers` (token, optional adapter) |
| `backend.queues` | File stems under `src/@config/bullmq/` that the queue barrel exports |
| `frontend.routes`, `frontend.navigation` (`projects`, `navMain`), `frontend.widgets` | Bounded contexts registered in the admin routes, the sidebar section and the widget providers |
| `frontend.bindings` | A framework port token bound to an adapter the package ships |

The composition fields feed the generators (`backend-composition.ts`, `frontend-composition.ts`,
`package-json-composition.ts`), which write the composition files whole and mark them
`@aurora-catalyst-generated`. Symbol names follow the naming rule `catalyst generate` already
applies; what is registered, and where, is always declared.

## What does not belong

- **Hooks, scripts or code.** There is no field for them, and none is accepted.
- **Free text.** Installation guidance is classified into `env` values, required (`null`) keys or the
  post-merge banner, which the CLI computes; the manifest carries no notes.
- **Files inside another bounded context.** A package owns the bounded contexts named by its
  `@api/<bc>` and `@app/<bc>` paths; a bounded context has one owner across all manifests, and the
  packager rejects a path inside another one. Cross-BC needs go through `@bridges/`, with the
  adapter shipped by its consumer. Shared zones (`@config`, `assets`, migrations and procedures
  directories) are accepted.
- **Versions per package.** One version for the whole set.
- **Conditional files, exclude lists, derived registrations.** A registration is never guessed from
  a copy path.
- **Schema migrations.** They are generated in the project after the merge
  (`pnpm db:generate --name <package>`). A data change between versions ships as a tools `.sql`
  migration inside `backend.paths`.

## Adding a package

1. Write `cliter/packages/<package>.yaml`; the validator names every problem of every manifest in one error.
2. List the package in `MANIFEST_PACKAGES` (`scripts/packager/publish.mjs`) and in `PACKAGES` (`generator/domain/config.ts`); `package-manifest-catalog.test.ts` fails when the two disagree.
3. Run `node scripts/packager/publish.mjs` and commit the regenerated `packages/cli/src/templates/`.
