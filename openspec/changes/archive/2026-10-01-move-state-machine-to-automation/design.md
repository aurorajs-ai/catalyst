## Context

See proposal.md for the motivation. This section lists only the facts the approach depends on.
They were measured on branch `task/T-224` on 2026-09-30.

- **YAMLs**: 5 files, `blueprint/tools/state-machine-{machine,category,state,transition,history}.aurora.yaml`,
  plus 10 locks (`.locks/{back,front}/`). The sixth module, the pivot
  `state-machine-transition-role`, has no YAML of its own: it is declared inside
  `state-machine-transition.aurora.yaml`. The task counts 6 modules, which matches the 6 generated
  modules. The YAMLs name `tools` in `boundedContextName`, `aggregateName`, `modulePath`, the
  explicit `indexName` `tools_state_machine_transition_edge`, the pivot's `boundedContextName`, and
  the `excludedFiles` paths (`src/@api/tools/...`, `src/@app/tools/...`).
- **Backend**: `@app/tools/state-machine-*` has 118 files (107 generated, 11 hand-written: 5
  handler specs and 6 `domain/index.ts`). `@api/tools/state-machine-*` has 114 files, all
  generated. `@bridges/tools/state-machine/` has 20 hand-written files (ports, adapters, a mapper,
  a validator and 4 adapter specs). There are 3 bridge providers in `@bridges/providers/`, plus the
  shared function `@app/tools/shared/functions/tools-state-machine-bad-request.function.ts` and
  its spec. Several generated files carry hand edits: the guards in the state and transition
  handlers, and the adapters registered zero-leak in `tools.module.ts`.
- **Importers of the bridges port**: outside the port folder, 11 files import it. They are
  `tools.module.ts`, `bridges.module.ts`, the 3 bridge providers, and 6 fixture files (the
  registration provider, the create and transition handlers, and their specs). The
  `catalyst-tools` skill also mentions it.
- **Frontend**: `apps/tools/state-machine-*` has 63 files, all generated. Some carry hand
  removals: the machine, category and history screens have no create entry point (`/new` route,
  "new" button, create mutation), pending generator support in T-221. There are also
  `tools.routes.ts`, `tools.navigation.ts` (5 entries), `tools-icons.providers.ts`,
  `public/i18n/tools/{en,es}.json` (5 module blocks plus 13 `error.stateMachine*` keys), and
  `public/i18n/navigation/{en,es}.json`.
- **Missing relation-column keys (the first hidden step), measured**: the columns translate 7 keys
  that do not exist in `public/i18n/tools/en.json`: `state-machine-category.StateMachineMachine`,
  `state-machine-history.StateMachineMachine` and `.StateMachineState`,
  `state-machine-state.StateMachineCategory` and `.StateMachineMachine`, and
  `state-machine-transition.StateMachineMachine` and `.StateMachineState`. Also
  `fixture.stateful-item.StateMachineState` is missing. The admin panel shows these as raw keys
  today.
- **Error keys**: the backend has 11 keys in `i18n/{en,es}/tools.json`, and the frontend has 13
  `tools.error.stateMachine*` keys in `public/i18n/tools/*.json`.
- **Database (development, read with `pnpm db:query`)**: 1 machine (`FixtureStatefulItem`), 6
  categories, 6 states, 6 transitions, 0 transition roles, 0 history rows and 0 fixture items. The
  36 `tools.stateMachine*` permissions each hold one link to the `Administrator` role (36 links).
  No `automation` bounded-context row exists yet. The creation migration is
  `20260929175039_add-state-machine-tables`. `fixture_stateful_item.state_id` has no FK constraint,
  and the pivot's two columns are declared `avoidConstraint`.
- **Tests**: 13 unit specs and 1 acceptance suite
  (`backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`).
- **Business rules**: `blueprint/tools/business-rules/state-machine.md` holds 7 rules
  (`BR-TOOLS-STATE-MACHINE-001..007`). No `@rule` citation exists in code. The rule text quotes
  `tools` paths, tokens and error keys.
- **The CLI only adds.** `catalyst generate` registers a new BC in `app.module.ts`,
  `aurora-drizzle-schema.ts` (`crossBcRelations` included), `aurora-field-schemas.ts`,
  `admin/routes.ts`, `navigation-data.ts` and `nav-main.ts`. It never removes the `tools` entries.
  Regenerating one module rewrites the BC-scope files (`<bc>.seed.ts`, `<bc>.navigation.ts`,
  `<bc>-icons.providers.ts`) from a partial view, with no `.origin`.

## Goals / Non-Goals

**Goals:**

- The `automation` BC owns the six modules with identical behavior: every existing test passes
  with only renames in its imports, identifiers and expected keys.
- The rows of the six tables are preserved, not recreated.
- `tools` ends with no trace of the state machine in code, YAML, i18n, seed or navigation.

**Non-Goals:**

- Renaming modules inside the BC (see D1), or changing any rule, guard, port method or DTO shape.
- Moving key-value, migrations, procedures, webhooks or custom fields. They stay in `tools`.
- Generator support for "internal create without a public create" (T-221). The hand removals are
  carried over as they are.
- A dedicated `automation` skill. The state-machine section stays in `catalyst-tools` with updated
  names (see D8).
- Compatibility aliases for the old tokens, GraphQL names, routes or permissions. The only consumer
  is `fixture`.

## Decisions

### D1 — Module names stay `state-machine-*`; only the BC prefix changes

The modules stay `state-machine-machine`, `-category`, `-state`, `-transition`,
`-transition-role` and `-history`. This is the shape the CLI already generates for them, and the
`state-machine-` prefix becomes the namespace of this engine inside a BC that will host a second
one (T-134, the rules engine).

The resulting names follow mechanically from the CLI (`<bc>_<module>` tables,
`<bc>.<moduleCamel>.<action>` permissions, `<Bc><Module>` aggregates).

- *Rejected: shortening `state-machine-machine` to `state-machine`.* It removes the stutter, but it
  adds a second rename axis to a move whose promise is "identical behavior". Every permission,
  type and route of that module would change twice in two weeks. A later change can still do it if
  anyone asks.
- *Rejected: dropping the prefix (`automation/state`, `automation/category`).* A bare `category`
  or `state` collides with the rules engine's vocabulary.

**Rename map** (the apply phase applies it to every moved file; nothing else changes):

| Before | After |
| --- | --- |
| `tools_state_machine_*` (tables, index names, sequences) | `automation_state_machine_*` |
| `tools.stateMachine<Module>.<action>` (36 permissions) | `automation.stateMachine<Module>.<action>` |
| `ToolsStateMachine<Module>` (aggregates, GraphQL types, classes) | `AutomationStateMachine<Module>` |
| `tools<Op>StateMachine<Module>` (GraphQL operations) | `automation<Op>StateMachine<Module>` |
| REST `/tools/state-machine-<module>/...` | `/automation/state-machine-<module>/...` |
| Frontend route `/tools/state-machine-<module>` | `/automation/state-machine-<module>` |
| i18n `tools.state-machine-<module>.*`, `tools.error.stateMachine*` | `automation.state-machine-<module>.*`, `automation.error.stateMachine*` |
| `@app/tools/state-machine-*`, `@api/tools/state-machine-*` | `@app/automation/state-machine-*`, `@api/automation/state-machine-*` |
| `@bridges/tools/state-machine/{ports,adapters}` | `@bridges/automation/state-machine/{ports,adapters}` |
| `TOOLS_STATE_MACHINE_{REGISTRAR,TRANSITIONER,READER}` | `AUTOMATION_STATE_MACHINE_{REGISTRAR,TRANSITIONER,READER}` |
| `IToolsStateMachine{Registrar,Transitioner,Reader}`, DTOs `ToolsStateMachine*` | `IAutomationStateMachine*`, `AutomationStateMachine*` |
| Adapters `ToolsStateMachine*Adapter`, bridges `toolsStateMachine*Bridge` | `AutomationStateMachine*Adapter`, `automationStateMachine*Bridge` |
| File prefixes `tools-…state-machine…`, `tools-drizzle-state-machine-…` | `automation-…`, `automation-drizzle-…` |
| `toolsStateMachineBadRequest` (`@app/tools/shared/functions/`) | `automationStateMachineBadRequest` (`@app/automation/shared/functions/`) |

### D2 — Regenerate under `automation`, then overlay the renamed `tools` files

The steps, in order:

1. Move the five YAMLs to `blueprint/automation/` and rewrite their `tools` names with the rename
   map.
2. Run `catalyst generate back module` and `catalyst generate front module` for each of the five
   modules. That produces the locks, the `@api/automation/automation.module.ts` composition root,
   and the registration points listed in Context.
3. For every generated `automation` file that has a `tools` counterpart, overwrite it with the
   counterpart passed through the rename map. Then read `git diff` of that file against the
   freshly generated version: the diff must contain ONLY the hand customizations carried from
   `tools`, such as the guards, the zero-leak adapters, and the removed create entry points.
4. `git mv` the files with no generated counterpart (the 11 hand-written `@app` files, the 20
   bridges files, the 3 bridge providers and the shared function), then apply the rename map.
5. Delete the `tools` modules, their YAMLs and their locks. Clean the `tools` BC-scope files by
   hand.

Why the overlay wins over the fresh output: the goal is identical behavior, and the `tools` file
IS the behavior. If the generator's templates changed since T-133 (drift), the diff in step 3 shows
it. Drift is not adopted in this change, per the relevance rule in `catalyst-cli`. HR-CODEGEN-001:
the generated files stay editable and the locks stay correct.

- *Rejected: `git mv` plus `sed` only.* There would be no `automation` locks, so the next regen
  would treat every file as foreign. The six registration points and the BC files would have to be
  hand-written, which bypasses the schema-first rule.
- *Rejected: a plain regen with no overlay.* It silently loses the guards, the zero-leak adapter
  wiring, and the T-221 hand removals. The machine would then let a client create machines,
  categories and history rows.

**Test strategy.** No new logic is written: every hand-written line is moved, and only its names
change. So no new TDD cycle applies. The behavior guard is the existing suite, run unchanged except
for renames: the 13 unit specs with `pnpm --filter aurora-back test`, and the acceptance suite with
`pnpm --filter aurora-back test:e2e -- state-machine-capability`. A spec whose assertion (not a
name) must change to pass is a regression, not an update. The one piece of new hand-written
content is the SQL of the two migrations. It is verified by measurement (`db:check`, `db:migrate`,
and `db:query` counts before and after), not by a unit test.

### D3 — Tables are renamed, never dropped and recreated

After the move, `pnpm db:generate --name move-state-machine-to-automation` sees six tables
disappear and six appear. It exits 2 with `missing_hints`. The answer is `"type":"rename"` for each
table pair (`tools_state_machine_X` → `automation_state_machine_X`). The resulting SQL must contain
six `ALTER TABLE … RENAME TO` statements and no `DROP TABLE` or `CREATE TABLE`.

drizzle-kit may also ask about the index renames, or re-emit the index and FK names. Only
`rename` answers are accepted. Index or FK statements are acceptable only if they carry no data
loss. The identity sequences are NOT renamed by `RENAME TO`, as measured on T-124. The apply phase
therefore appends six `ALTER SEQUENCE IF EXISTS "tools_state_machine_<t>_row_id_seq" RENAME TO
"automation_state_machine_<t>_row_id_seq"` statements, so the database matches the snapshot. The
pivot table has no `row_id` and no sequence. `pnpm db:check` must be clean afterwards.

- *Rejected: drop and create.* It deletes every client edit, including states, transitions, role
  grants and history. The registrar would re-seed only the declared initial configuration, so on
  any environment with real configuration the move would stop being behavior-preserving.

### D4 — Ports move with the BC and keep the open-host shape

The three ports, their DTOs, the declaration validator, the state-snapshot mapper and the adapters
move to `@bridges/automation/state-machine/`. The adapters keep the `adapters/` sub-barrel
(HR-BARRELS-002). `automation` is a platform-capability BC, as `tools` was: it offers one
consumer-agnostic contract parameterized by `entityType`. So the ports stay in supplier territory
(open-host variant, HR-BRIDGES-002, `catalyst-cross-bounded-context-ports`).

The zero-leak registration moves from `ToolsModule` to the generated `AutomationModule`: the
adapters go in its `providers` and `exports`. `BridgesModule` imports `AutomationModule` and maps
the three renamed tokens with `useExisting` through `@bridges/providers/automation-state-machine-*.bridge.ts`.
The `crossBcRelations` entries move from `toolsStateMachineTransition*` and
`fixtureStatefulItem.state → toolsStateMachineState` to their `automation` keys, and so do the
matching override blocks. The generator adds the new keys; the old ones are removed by hand.

- *Rejected: keeping re-exports of the old tokens under `@bridges/tools/state-machine`.* A
  compatibility shim with one consumer, which moves in this same change, is a safety net with no
  incident behind it (golden rule 3).

### D5 — Permissions: seeded under `automation`, purged from `tools`

The automation seeder creates the `automation` bounded-context row, the 36 permissions and the
BC-level `automation.access` at boot. The sidebar group `Automation` is gated on `automation.access`
(`filterNavItems` hides a group whose own permission is missing), so a role needs it to see the menu.
It upserts on `root` and `name`, as every BC seeder does. The 36 entries leave `tools.seed.ts`.

The seed never deletes, so a second migration purges the old ones:
`pnpm db:generate --name purge-tools-state-machine-permissions --custom`. The SQL deletes the pivot
rows first, then the permissions, filtering by `LIKE 'tools.stateMachine%'`. It follows the
precedents `20260918121214_purge-biller-rows` and `20260929083952_purge-bpp-sales-invoice-rows`,
and its comment records the measured counts (36 and 36).

`iam_account.d_permissions` is not touched: it is rebuilt from the account's roles on the next
token issuance. The migrations run at `OnModuleInit`, before the seeders
(`OnApplicationBootstrap`), so the purge never races the new permissions.

### D6 — Role grants after the purge (owner decision 2026-09-30: purge only)

The purge removes the 36 links that give `Administrator` the state-machine screens on the
development database. The new permissions arrive with `roleIds: []`.

**Decided by the owner, applied in tasks.md:** purge only, as acceptance criterion 2 says. Assigning
permissions to roles is manual by project convention, the seeds ship `roleIds: []`, and the only
measured grants are on a development database. Re-granting takes one selection in the role screen.

- *Alternative: remap in the purge migration.* Insert the `automation` bounded-context row with
  the seed's fixed id, rename the 36 rows in place (`name`, `bounded_context_id`), and keep their
  role links. This keeps every grant. The cost is duplicating the seeder in hand-written SQL with
  literal ids, and permission ids that differ between a migrated database and a fresh one.

Choose the alternative only if an environment other than development already holds grants. That
cannot be measured from here (see Risks).

### D7 — Business rules move with their aggregates (owner decision 2026-09-30: new ids, same numbers)

`blueprint/tools/business-rules/state-machine.md` moves to
`blueprint/automation/business-rules/state-machine.md`. Its frontmatter (`bounded_contexts`,
`aggregates`, `paths`) and every `Implementa`/`Tests` path are updated to the new locations. The
names the rule text quotes are identifiers, not meaning, so they are updated in place as a path fix
(allowed by `business-rules-guard`): the error keys, tokens, port path and interfaces.

**Decided by the owner, applied in tasks.md:** re-identify the rules as `BR-AUTOMATION-STATE-MACHINE-001..007`,
keeping the numbers, with no derogation. The meaning does not change, so derogating would be the
wrong verb. The old identifiers are retired, never reused. Each rule's `Origen` row keeps its
original change and adds the former id and T-224. The reasons: a `BR-TOOLS-…` identifier inside
`blueprint/automation/` would send every future reader to the wrong folder, and T-134's rules will be
`BR-AUTOMATION-RULE-…` beside them. No code cites the old ids. The only citations are frozen
archive documents.

- *Alternative: keep `BR-TOOLS-STATE-MACHINE-*`.* Identifiers never change, which is the strictest
  reading of "identifiers are stable". The cost is a permanent mismatch between the identifier and
  the folder, with no precedent in the catalog: all 25 prefixes today match their BC.

### D8 — Documentation stays in the existing skill

The state-machine section of `backend/.claude/skills/catalyst-tools/SKILL.md` stays where it is.
Its tokens, paths and BC are renamed, and the heading and description say the capability lives in
`automation`. A dedicated `automation` skill would be a new architectural artifact (Architectural
Artifact Gate). It becomes worth creating when T-134 adds the second engine, and is recorded as a
follow-up there. After the skill edit, `catalyst-update-skill-registry` regenerates `REGISTRY.md`.

### D9 — The packager strips `automation` the same way it strips `tools`

`automation` ships with no scaffold, like `tools` and `fixture`. In
`scripts/packager/backend/application.mjs`, the apply phase adds these, following the `tools`
precedent: `'!src/@bridges/automation'`, and `removeImport` plus `removeDecoratorProperty` for
`AutomationModule` in `app.module.ts` and `bridges.module.ts`. It also strips the three
state-machine bridges and tokens. `KNOWN_UNRESOLVABLE` in `application-template-imports.test.mjs`
loses its `@bridges/tools/state-machine/index.js` entry, and no `automation` entry is added (that
list is a legacy baseline, not the mechanism). The mirror is regenerated LAST, after `br:generate`.

## Risks / Trade-offs

- [drizzle-kit re-emits FK constraints on the renamed tables (the names embed a hash)] → Accept a
  `DROP CONSTRAINT`/`ADD CONSTRAINT` pair, which keeps the data and re-validates the existing rows.
  Reject any `DROP TABLE`. Read the SQL before `db:migrate`.
- [Environments other than development (staging, production) are not measurable from here: row
  counts, and whether any role holds `tools.stateMachine*`] → The migrations are written to be
  correct on any data: rename, never drop. The PR records that grants must be re-applied (D6).
- [The development database is shared with other worktrees, and migrate-on-boot applies this
  branch's migrations] → Run `db:migrate` only once the SQL has been read, and record the
  before/after counts in the task notes.
- [A regen of one `automation` module rewrites `automation.seed.ts`, `automation.navigation.ts` and
  `automation-icons.providers.ts` from a partial view] → Generate the five modules in sequence,
  then check that there are exactly 36 unique permission names and 5 navigation entries, and that
  the regen-review hook reports no duplicate permission.
- [The acceptance suite needs the shared database, and the classifier blocks sub-agents from
  running it] → The owner runs it by hand (`!`), and the result is recorded before the PR.
- [The packager mirror drifts on any change to `backend/`, `frontend/`, `blueprint/`, `.claude/` or
  `docs/`] → `node scripts/packager/publish.mjs` plus `pnpm test:packager` run in the same step as
  the push, after every other writer.

## Migration Plan

1. Deploy: the rename migration runs at boot (`OnModuleInit`), then the purge migration. After
   that, the seeders create the `automation` bounded-context row and its 36 permissions plus `automation.access`.
2. After deploy, grant `automation.access` and the `automation.stateMachine*` permissions (37 in
   all) to the roles that held the `tools` ones (D6). Without `automation.access` the menu stays
   hidden, although the routes still load by URL.
3. Rollback: revert the PR, and hand-run a migration that renames the six tables and sequences
   back. The purged permissions come back from the `tools` seed on the next boot, without their
   role links.
