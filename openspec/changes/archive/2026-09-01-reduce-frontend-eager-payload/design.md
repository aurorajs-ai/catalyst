## Context

See `proposal.md` — Why, for the motivation and the measurements. This section records only the
state that shapes the approach.

**The alias today.** `frontend/tsconfig.json` declares exactly one `@aurora` entry:
`"@aurora": ["./src/@aurora/index.ts"]`. That file is nine `export *` lines — `components`,
`composables`, `directives`, `lib`, `modules`, `pipes`, `query-dsl`, `types`, `validators` — and
`modules/index.ts` is nine more, one per module. There is no subpath alias, so `from
'@aurora/components'` does not resolve today.

**What the root barrel drags, measured.**

| Group re-exported from the root barrel | Drag |
| --- | --- |
| `components` | +660 kB |
| `lib` | +370 kB |
| `modules` (all nine) | +307 kB |
| `composables` | +140 kB |
| `directives` | +2 kB |
| `pipes` / `query-dsl` / `types` / `validators` | ~0 |

Of the nine modules only two matter: `report-viewer` +197 kB and `dashboard` +167 kB. The other
seven cost <=1 kB when bare-imported. **An alias covering only `modules/*` therefore does not reach
the floor** — `components`, `lib` and `composables` are the bulk.

**The six eager files** and what they need:

| File | Symbols | Surfaces needed |
| --- | --- | --- |
| `src/app/app.config.ts` | `HealthService` | `@aurora/modules/health` |
| `src/app/app.routes.ts` | `authorizationCodeCallbackGuard`, `noLocalAuthGuard` | `@aurora/modules/authentication` |
| `src/app/aurora.provider.ts` | 11 symbols | `@aurora/modules/authentication`, `@aurora/modules/graphql`, `@aurora/modules/lang`, `@aurora/pipes`, and the iam/account adapter |
| `src/app/aurora-widget.providers.ts` | (re-exports the two below) | — |
| `.../apps/iam/widgets/iam.widgets.ts` | `ChartSeries`, `defineChartWidget`, `defineStatWidget`, `provideWidget`, `WIDGET_CATEGORY` | `@aurora/modules/widget` |
| `.../apps/o-auth/widgets/o-auth.widgets.ts` | same family plus `defineTableWidget` | `@aurora/modules/widget` |

**Two of the six edges are not `@aurora`.** `aurora.provider.ts` imports `CurrentAccountIamAdapter`
from `./domains/admin/apps/iam/account`, whose generated `index.ts` re-exports `./features` —
components. And `aurora-widget.providers.ts` pulls the two `.widgets.ts` files, which themselves
import `@aurora`.

**Mirroring.** `frontend/tsconfig.json` and `frontend/src/@aurora/` are both mirrored into
`packages/cli/src/templates/frontend/application/` by `node scripts/packager/publish.mjs`, gated by
`pnpm test:packager`. Whatever convention lands here is inherited by every app the CLI emits.

**Boot-cycle precedent.** A barrel in this repo once closed a dependency cycle and crashed boot with
`paramtype undefined` while `nest build` stayed green. Compilation is not the acceptance signal for
barrel work.

**What legitimately remains at the 972.50 kB floor.** Recorded so nobody chases it later:
`styles.css` 212.18 kB (the global Tailwind/Spartan theme — 22% of the floor and not JS at all,
untouchable by barrel work), Angular core + forms 190.54 kB, `main` 184.09 kB (bootstrap, the Spartan
`brain/sonner` toaster genuinely used by `authentication-aurora-adapter` and
`aurora-graphql-error.handler`, the ng-icons flag SVGs from `lang-flag-icons.ts`, transloco/apollo
glue), apollo-angular + graphql 152.96 kB, `@angular/router` 131.33 kB, `@angular/cdk` overlay
79.25 kB, transloco 18.85 kB.

## Goals / Non-Goals

**Goals:**

- Reach the measured floor (**972.50 kB raw / 217.52 kB transfer**) or close to it, by narrowing the
  six eager import edges — not by deleting code and not by changing runtime behaviour.
- Make the import rule *enforceable by the compiler*: what HR-BARRELS-003 forbids must fail to
  resolve, not merely fail review.
- Leave the 288 lazy consumers on `from '@aurora'`. The root barrel keeps every `export *` it has.
- Re-tune the `initial` budgets so the build has a live alarm at the new floor.
- Propagate the convention to generated apps through the packager.

**Non-Goals:**

- Shrinking the root barrel `src/@aurora/index.ts`. Removing a group's `export *` would force all
  294 consumers to migrate; the eager payload does not require it.
- Migrating lazy consumers to sub-barrel aliases. Optional later hygiene, zero payload value.
- Code-splitting `styles.css`, replacing echarts/gridstack, or any other non-barrel optimization.
- Touching `packages/cli/src/templates/**` by hand.
- Any change to HR-BARRELS-002 or to the `@bridges` two-surface policy.

## Decisions

### D1 — Explicit per-sub-barrel aliases, never a `@aurora/*` glob

`"@aurora/*": ["./src/@aurora/*"]` is one line and covers everything, which is exactly the problem:
it resolves ANY subpath, implementation files included. `from
'@aurora/components/data-table/cells/boolean-cell.component'` would compile. That makes the very
deep-path import HR-BARRELS-003 forbids legal to the compiler, leaving the rule defended only by
review — a rule the tsconfig actively undermines.

An explicit list inverts that: the alias table IS the public surface, and anything absent from it
does not resolve. The rule stops being a convention someone has to remember and becomes a build
error. The cost is a table that must grow when a new public surface appears — which is the point,
because adding a surface should be a deliberate, reviewable act.

The repo already runs this pattern at scale: `frontend/tsconfig.json` holds 56 `@spartan-ng/helm/*`
entries, one per vendored component (`"@spartan-ng/helm/button": ["./libs/ui/button/src/index.ts"]`).
This is not a new idea in this codebase, it is the established one.

The argument gets stronger under mirroring: this tsconfig is copied into every generated app. A glob
would export a permissive convention to every downstream project at once, and downstream projects do
not read this design doc.

**The alias table.** 17 new entries alongside the existing `"@aurora"`:

| Alias | Target |
| --- | --- |
| `@aurora/components` | `./src/@aurora/components/index.ts` |
| `@aurora/composables` | `./src/@aurora/composables/index.ts` |
| `@aurora/directives` | `./src/@aurora/directives/index.ts` |
| `@aurora/lib` | `./src/@aurora/lib/index.ts` |
| `@aurora/pipes` | `./src/@aurora/pipes/index.ts` |
| `@aurora/query-dsl` | `./src/@aurora/query-dsl/index.ts` |
| `@aurora/types` | `./src/@aurora/types.ts` |
| `@aurora/validators` | `./src/@aurora/validators/index.ts` |
| `@aurora/modules/authentication` | `./src/@aurora/modules/authentication/index.ts` |
| `@aurora/modules/dashboard` | `./src/@aurora/modules/dashboard/index.ts` |
| `@aurora/modules/graphql` | `./src/@aurora/modules/graphql/index.ts` |
| `@aurora/modules/health` | `./src/@aurora/modules/health/index.ts` |
| `@aurora/modules/lang` | `./src/@aurora/modules/lang/index.ts` |
| `@aurora/modules/report-viewer` | `./src/@aurora/modules/report-viewer/index.ts` |
| `@aurora/modules/session` | `./src/@aurora/modules/session/index.ts` |
| `@aurora/modules/theme` | `./src/@aurora/modules/theme/index.ts` |
| `@aurora/modules/widget` | `./src/@aurora/modules/widget/index.ts` |

Two deliberate omissions:

- **`@aurora/modules` is NOT aliased.** The group barrel re-exports all nine modules (+307 kB,
  `report-viewer` and `dashboard` being 364 kB of it). Every legitimate consumer is better served by
  one of the nine per-module aliases, and offering the group barrel would re-create the drag the
  change exists to remove. Omitting it costs nothing and closes the foot-gun.
- **`@aurora/story.types`** stays unaliased: `*.stories.ts` files live beside their components and
  reach it relatively.

`@aurora/types` points at a file rather than a folder. That is correct here: `types.ts` IS the
group's whole surface, not an implementation file hidden inside a folder. The discriminant
HR-BARRELS-003 inherits from HR-BARRELS-001's anchor patterns is *implementation file vs public
surface*, not *file vs directory*.

#### D1 correction — the guarantee is namespace-scoped, not absolute

Both blind judges independently found, and the orchestrator confirmed with TypeScript's own resolver,
that the claim above holds ONLY for specifiers shaped `@aurora/...`. The pre-existing wildcard alias
`"@src/*": ["./*"]` (`frontend/tsconfig.json`, untouched by this change) maps the whole frontend tree,
so this compiles:

```
@aurora/components/data-table/cells/boolean-cell.component        -> UNRESOLVED
@src/src/@aurora/components/data-table/cells/boolean-cell.component -> RESOLVES
```

And it is not hypothetical: `iam/account/adapters/current-account.adapter.ts:3` already imports
`from '@src/src/app/aurora.types'`, so `@src/*` is an established, developer-facing convention here.

So the accurate statement is narrower: **the `@aurora/*` namespace is closed by construction, and the
`@src/*` route remains open with only the informational lint as a backstop.** The explicit table is
still strictly better than a wildcard — it closes the namespace a developer actually reaches for —
but it is not the whole enforcement, and this document should not claim it is. Closing the `@src/*`
route means narrowing or removing that alias, which touches every consumer of it and belongs to its
own change.

### D2 — Every aliased asset resolves through a bounded sub-barrel

The throwaway spike pointed aliases at files (`pipes/validation-message.pipe`,
`.../data-access/current-account.adapter`). That is fine for a measurement and unacceptable as a
convention: a file-level alias hands out an implementation path as a public name.

Checked against the tree, the `@aurora` side needs **zero new sub-barrels** — every surface the six
eager files need already has its own `index.ts` (`components/`, `composables/`, `directives/`,
`lib/`, `pipes/`, `query-dsl/`, `validators/`, and each of the nine modules). `provideValidationMessages`
lives in `@aurora/pipes/validation-message.pipe.ts` and is already re-exported by
`@aurora/pipes/index.ts`, so the spike's file-level target was laziness, not necessity.

**One new sub-barrel is required, app-side:**
`frontend/src/app/domains/admin/apps/iam/account/adapters/index.ts`, exporting only
`current-account.adapter.ts` (which moves there together with its `.spec.ts`). Deliberately narrow:
the existing `data-access/index.ts` is a public sub-barrel too, but it re-exports
`account.resolvers.ts`, which imports the `o-auth/client`, `role`, `tag` and `tenant` module
barrels — so it would drag most of the IAM and OAuth features and bank nothing. `adapters/` mirrors
the `@bridges` wiring-surface idiom (HR-BARRELS-002) by analogy, in the layer where that policy does
not formally apply.

`account/index.ts` keeps exposing the adapter for any other consumer by re-exporting `./adapters`
inside its `/* #region customizations */` block, in place — never as a parallel barrel
(HR-CODEGEN-001, HR-MODULES-001).

### D3 — The `iam/account` cut is already legal; it does NOT need the derogation

Read against the current rule text, this cut is sanctioned by **HR-BARRELS-001 Caso #2**: "Importar
de un sub-barrel público (carpeta con `index.ts`) … SÍ — Válido y a veces obligatorio para no
arrastrar el módulo". The Enunciado is even more explicit: "Importar de un sub-barrel acotado en vez
del barrel raíz no solo es válido: a veces es OBLIGATORIO", citing exactly this failure mode
(dragging a module through its root barrel). Caso #8, the frontend prohibition, forbids a deep path
to a *file* — `.../iam/user/data-access/user.list-config` — not to a folder carrying its own
`index.ts`.

So the ~180 kB from this edge is available under today's catalog, with no rule change. It is
sequenced first in `tasks.md` for that reason: it banks independently and it survives even if the
rule work is deferred.

### D4 — Derogate HR-BARRELS-001, create HR-BARRELS-003

What breaks is narrow and factual. The glossary of `blueprint/harness-rules/barrels.md` says the
frontend `@aurora` is "un alias a un ÚNICO barrel (`src/@aurora/index.ts`), siempre `from '@aurora'`";
the Enunciado's Alcance repeats it; Caso #9 records "nunca subrutas (**el alias no las resuelve**)";
the Anchor patterns repeat the parenthetical. That parenthetical is a statement of fact about the
tsconfig, and D1 makes it false.

Everything else in the rule survives unchanged — and in fact already argues for D1. The Enunciado
calls the sub-barrel import OBLIGATORIO in the analogous backend case
(`@aurora/modules/authentication/domain/ports`, imported by sub-barrel precisely so the root barrel
does not drag `AuthenticationModule`, per HR-MODGRAPH-001). The frontend was the exception, and only
because the tsconfig made it one.

Per `docs/harness-rules/README.md` and the `harness-rules-guard` skill, semantics are never edited in
place: derogate and replace with a new identifier, never reused. So HR-BARRELS-001 goes to
`Estado: derogated` with a `### Derogación` section, and **HR-BARRELS-003** lands in the same topic
file with an Enunciado near-identical apart from the frontend clause, a Caso #9 rewritten to permit
declared sub-barrel aliases while still forbidding implementation-file paths, and
`### Reglas relacionadas` linking the two. `HR-BARRELS-002` is untouched: it governs `@bridges`
barrel *content* in the backend, shares only the file-level `paths:` block, and neither its Enunciado
nor any of its eight cases mentions the frontend.

**Alternative considered — edit HR-BARRELS-001 in place.** Rejected. Changing the result of an
enumerated case is exactly what the catalog defines as a semantic change requiring derogation, and
in-place editing would silently invalidate every historical `HR-BARRELS-001` citation in code and
PRs.

**Alternative considered — leave the rule alone and treat the aliases as an exception.** Rejected.
The rule would then assert something the build contradicts, which is worse than no rule: the next
reader cannot tell which half to trust.

No `/harness-rules:promote` exists and none is scheduled — HR has no promote lifecycle by design. The
catalog edit is manual, followed by `pnpm hr:generate && pnpm hr:validate`.

### D5 — Verification is a MEASUREMENT, and BOOT, not a unit test

Most of this change is imports and configuration. There is no new logic to drive test-first, and a
unit test asserting "this file imports from `@aurora/modules/health`" would test the diff, not the
behaviour. The meaningful signals are three, and every migration task must record them:

1. **The `Initial total` RAW figure, before and after.** The line carries **two columns** — raw
   first, transfer second. Parsing the last field yields transfer and understates the change by
   roughly 4.5x. Read the raw column.
2. **The exit code proves nothing.** A budget overrun is a WARNING; the build exits 0 either way.
   Judge by the reported figure and the presence or absence of the budget line, never by `$?`.
3. **The app BOOTS.** Not "compiles" — boots, with the sidebar rendered and a route navigated. See
   the boot-cycle precedent in Context.

`tsc --noEmit` compiles ZERO files in this project and is a false green; it is not a verification
step here. Runners: build `pnpm --filter aurora-front build`; tests `pnpm --dir frontend exec ng test`
(never `pnpm --filter aurora-front test -- <pattern>`, which fails schema validation). Run in the
foreground and capture exit codes; do not pipe through `| tail` alone, which masks them. `timeout`
does not exist on this shell. Exit 143 under load is SIGTERM — re-run.

The one place a real test applies is the packager: `pnpm test:packager` already gates the mirror and
must stay green.

### D6 — Sequencing: the `@aurora` root-barrel edges are all-or-nothing

Worth stating plainly, because a naive reading of the group table invites a wrong expectation.

The `iam/account` edge is genuinely independent: cutting it alone measured 1.93 MB → 1.75 MB. It
banks on its own.

The five `@aurora` root-barrel edges do not. `app.config.ts`, `app.routes.ts`, `aurora.provider.ts`
and the two widget registries all reach the SAME file, `src/@aurora/index.ts`. One remaining eager
`from '@aurora'` re-drags every group, so the per-group figures in Context are the *attribution* of
the final drop, not a schedule of increments. Migrate the highest-value edges first — the ordering in
`tasks.md` follows the measured value — but expect the `Initial total` to move only once the last
eager root-barrel import is gone. Recording a flat figure at an intermediate step is the expected
result, not a failed task, and the recorded numbers make that auditable.

### D6b — The five enumerated edges are a starting point, not the complete list

Correction recorded during implementation. D6 enumerates five eager `from '@aurora'` edges, and that
enumeration is INCOMPLETE. Task 2 surfaced a sixth: `current-account.adapter.ts` imports
`CurrentAccountService` from the root barrel, and it is eagerly reachable through the new
`iam/account/adapters/` sub-barrel. The measurement spike did not surface it because that experiment
ALSO gutted `@aurora/index.ts` itself, which made every surviving root-barrel import cheap; this
change deliberately does not gut the barrel, it repoints consumers, so every eager importer must be
migrated on its own.

Consequently the implementation must DISCOVER the eager set rather than work from the list, and the
oracle is the measurement, not the enumeration: keep migrating until `Initial total` lands near the
972.50 kB floor. A figure that stays high means an eager importer remains, whether or not it appears
in any list in this document. 276 files under `app/` import the root barrel; the great majority are
lazy-only and must NOT be touched.

### D7 — Re-tune the budgets after measuring, not before

Today `initial` is `maximumWarning: 1.5MB / maximumError: 2MB`. At 1.93 MB the warning DOES fire on
every build — it exceeds the 1.5 MB threshold by 426.41 kB — and the `maximumError` of 2 MB is only
70 kB away. The problem is not a silent alarm but a NORMALISED one: the warning has been printing
long enough that it reads as background noise, and a budget overrun is only a WARNING, so the build
exits 0 and nothing stops. (An earlier build-tooling version reported the same payload as 325 kB and
fired nothing at all, which is where the "no warning" reading came from; the payload never changed,
only the reporting.) Once the floor is measured,
set the thresholds just above it so the next regression trips something. Setting them before the
migration would break the build mid-change and destroy the before/after comparison the tasks depend
on, so this is the last implementation step.

### D8 — Packager mirror, never a hand-edit of the templates

`frontend/tsconfig.json` and `frontend/src/@aurora/` are mirrored into
`packages/cli/src/templates/frontend/application/`. The mirror is produced by
`node scripts/packager/publish.mjs` and gated by `pnpm test:packager`. Editing the template copies
directly would pass review and then be silently overwritten on the next publish. Run the publisher,
then re-run it to confirm it is idempotent (a second run must leave the tree unchanged).

## Risks / Trade-offs

- **A reshaped barrel closes a dependency cycle and crashes boot with `paramtype undefined`, while
  the build stays green** → Documented precedent in this repo. A dedicated task boots the app after
  the barrel reshaping; compilation is explicitly not accepted as the signal.
- **The alias table drifts as `@aurora` grows** — a new public surface that nobody adds to the table
  is invisible to consumers → This is the design working as intended (an absent alias is a compile
  error at the consumer, i.e. a loud failure), but it makes HR-BARRELS-003 and the table a pair that
  must be kept in step. The rule's `### Implementa` cites `frontend/tsconfig.json`.
- **The convention is inherited by every generated app** → Argues for the explicit list, not against
  the change; a glob would export a permissive convention downstream in one publish. The packager
  task and `pnpm test:packager` keep the mirror honest.
- **Re-tuned budgets could become a nuisance if set too tight** → Set them above the measured floor
  with headroom, not at it. The goal is an alarm that fires on regression, not on noise.
- **Intermediate measurements look flat** (D6) → Explicitly expected and documented in the tasks, so
  a truthful "no change yet" is not mistaken for a broken migration.
- **`pnpm hr:validate` exits 2 on a `### Implementa` path that no longer resolves** → Cite only
  verified paths in HR-BARRELS-003, or omit the section.
- **Moving `current-account.adapter.ts` touches a generated barrel** → The edit lands inside the
  existing `/* #region customizations */` block of a file `.origin` reconciles; the adapter itself
  carries no `@aurora-catalyst-generated` header and is hand-written, so it is free to move.

## Migration Plan

No runtime migration: nothing is deployed differently, no data changes, no API changes. The rollout
is the task sequence in `tasks.md`, ordered by measured value so the work can stop early with the
`iam/account` saving already banked (D3, D6).

Rollback is `git revert` of the relevant commits. The alias entries are additive — the existing
`"@aurora"` alias and every `export *` in the root barrel stay in place — so reverting a migration
task restores the previous import without leaving an unresolvable specifier behind. Reverting the
catalog edit means restoring `HR-BARRELS-001` to `active` and removing HR-BARRELS-003; the identifier
`HR-BARRELS-003` stays burned either way, per the never-reuse convention.
