## Context

See `proposal.md` — «Why» for the motivation. This section records the evidence, because the whole
change rests on one measurement and a paraphrase of it would not be auditable.

### The measurement

Executed 2026-09-17 on branch `task/T-114`, worktree `.claude/worktrees/task-T-114`, against the
local dev stack (backend `localhost:9080`, frontend `localhost:4200`, Postgres `aurora-catalyst-dev`
in the `aurora-prostgres` container). Browser: Chrome 153 driven over CDP, timezone `Europe/Madrid`
(the request header `x-timezone: Europe/Madrid` confirms it).

**Method.** The helper was REMOVED from one live form BEFORE measuring:
`frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-form.component.ts`,
whose model seed became `expiresAt: init?.expiresAt ?? null` (was
`expiresAt: toWireDateTime(init?.expiresAt)`), with the `toWireDateTime` import dropped. That module
was chosen because it is the only reachable admin screen combining an editable `dateTime` control
(`au-datetime-picker` over `expiresAt`) with `detailMode: dialog`. `tools/migration` was rejected:
its detail screen is read-only, so its form component is unreachable from the UI.

**Probe row.** `o_auth_authorization_code` id `fa2b3b2b-8638-45f6-9699-9671e8bf3779`, with
`expires_at = 2026-08-19 22:22:57.995+00` — deliberately chosen because that instant is
`2026-08-20 00:22:57` in Madrid, so a drift in the browser's or the server's offset would change the
calendar DAY and could not be mistaken for a rounding artifact. The row's original `expires_at` and
`code_challenge` were restored afterwards.

**Display, with no helper.** On opening the edit dialog the picker rendered the date part as
`20-08-2026` and the time part as `00:22:57` — the correct LOCAL rendering of the stored UTC instant
— straight from the driver's raw text `2026-08-19 22:22:57.995+00`. It rendered correctly again on a
second open, after the round-trip below, so nothing accumulates.

**Path B — the user does NOT touch the control.** Only `codeChallenge` was edited (to the marker
`PROBE-T114-PATH-B`), then Save. The captured `OAuthUpdateAuthorizationCodeById` request body carried
the seed verbatim: `"expiresAt":"2026-08-19 22:22:57.995+00"`. Postgres afterwards held
`2026-08-19 22:22:57.995+00`, and `expires_at = '2026-08-19 22:22:57.995+00'::timestamptz` evaluated
true — the instant survived to the millisecond. The write really executed: `code_challenge` read back
as `PROBE-T114-PATH-B`.

**Path A — the user DOES touch the control.** The time input was set to `00:22:58`, which enabled
Save (proof that the picker's `commit()` had rewritten the model). The captured body carried the
picker's own canonical shape: `"expiresAt":"2026-08-19T22:22:58.000Z"`. Postgres afterwards held
`2026-08-19 22:22:58+00`, matching the instant the user picked (local `2026-08-20 00:22:58` in
Madrid).

**Verdict.** `toWireDateTime` is superfluous. Both consumers of the form model parse the driver's raw
text correctly on their own, because that text always carries an explicit offset (`+00`):

- the picker, whose `valueAsDate` is `new Date(iso)`
  (`frontend/src/@aurora/components/datetime-picker/datetime-picker.component.ts:111`);
- the server, whose `DateTimeTypeHandler.sanitize()` is `new Date(value).toISOString()`
  (`packages/core-back/src/modules/type-handlers/handlers/datetime.type-handler.ts:37-47`), wired by
  `@ApplySchema` on every generated create and update handler.

The helper therefore only reshapes a value that nothing downstream needs reshaped.

**Limits of the measurement — stated, not overclaimed.**

- The embed form (`*-form-embed.component.ts`) was NOT measured separately. It carries the same three
  links (same seed shape, same picker, same server handler), so the conclusion transfers by
  mechanism, not by its own measurement.
- The behavioural difference between `toWireDateTime(x)` and `x ?? null` for an EMPTY STRING input
  (the helper maps `''` to `null`; `?? null` keeps `''`) was not exercised, because a `timestamptz`
  column reached through GraphQL returns either a timestamp string or `null` — never `''`. See D3.
- T-119 (in flight) fixes `DateTimeTypeHandler.sanitize()` for zone-LESS strings. Neither shape
  measured here is zone-less (`...+00` and `...Z`), so T-119 neither supports nor threatens this
  verdict.

### Current state of the code

The helper has one definition, one spec, one barrel export, two `.eta` emission points (a seed branch
and a conditional import push, in each of the two form templates), 25 live call sites across 15
generated form components, two CLI tests that assert its emission, one row in a skill reference table,
and five packager-owned twins under `packages/cli/src/templates/`. Nothing outside this repository
consumes it: it is a `@aurora` internal export that codegen resolves through the root barrel.

## Goals / Non-Goals

**Goals:**

- Leave no symbol named `toWireDateTime` or `toWireDate` anywhere in the tree, including comments and
  test fixture prose, so a future `grep` cannot resurrect the idea from a stale mention.
- Leave a regression guard behind: the CLI test that asserted the wrapper IS emitted must assert it is
  NOT. A deletion with no inverted assertion is a retirement with nothing holding it down.
- Leave the spec truthful in the same change that removes the code.
- Leave the packager mirror byte-identical to what the packager emits, so
  `cli-template-drift-check.yml` stays green.

**Non-Goals:**

- Any behavioural change. The stored instant, the wire shape on either path, and what the picker
  renders are all unchanged by construction — the measurement established that before this change was
  proposed.
- Any transitional affordance. See D1.
- Touching the T-103 change documents. See D4.

## Decisions

### D1 — Retire outright: no deprecation shim, no re-export alias, no codemod

The helper is removed, its file is deleted, and its barrel export line goes. Nothing else takes its
place.

Alternatives considered and rejected:

- **A `@deprecated` JSDoc tag with the export kept for a release.** Rejected on YAGNI (a golden rule
  of this project): nothing outside this repository imports the symbol, so there is no consumer for a
  transition period to serve. A deprecated export is a maintained export.
- **A re-export alias or a no-op passthrough.** Rejected for the same reason, plus it would leave the
  exact misleading teaching the change exists to remove.
- **A codemod or lint rule that rewrites a future import.** Rejected: the type checker already
  catches an import of a symbol that does not exist, at the change that introduces it. Adding a
  second mechanism over a failure the compiler reports is the safety net the project's golden rule
  forbids.

The BREAKING note in the proposal is the migration record; the spec's `**Migration**` field carries it
for a scaffolded application.

### D2 — The `.eta` seed branch collapses; the surviving comment states the measured fact

In each template the `DATE_TIME` arm of the model-seed `if/else` chain is deleted, so a `dateTime`
property falls into the generic `else` (`<name>: init?.<name> ?? <default>`), and the conditional
`auroraImports.push('toWireDateTime')` line is deleted with the ten-line comment block that justified
it.

That comment block is not simply dropped. It carried a genuine WHY — the raw text a `dateTime` reads
back as is not the write contract shape — plus an explicit "do not reintroduce one for symmetry"
warning. Both survive in condensed form as a short comment near the surviving `DatePicker` /
`DateTimePicker` import pushes, restated around the measurement: the driver's text carries an
explicit offset, the picker and the server's write handler each parse it, so nothing is normalised
here. The alternative — deleting the comment entirely — was rejected because the next reader facing
`2026-08-19 22:22:57.995+00` in a form model will ask exactly this question, and an unanswered
question is how the wrapper came back the first time.

Per `eta-templating` Rule 4b, that comment lives inside a JS block and therefore uses `/* */`, never
`//`: an apostrophe in a `//` comment inside an Eta JS block opens a phantom string and breaks the
template non-deterministically.

### D3 — The empty-string divergence is not guarded

`toWireDateTime('')` returns `null`; `'' ?? null` returns `''`. The two differ on exactly one input.
No guard is added for it, and no test pins it.

The reason is that the input cannot occur: the value reaching the seed comes from a GraphQL read of a
`timestamptz` column, which yields a timestamp string or `null`. There is no incident behind this
divergence and no code path that produces it. Adding a coalescing guard "just in case" would be a
safety net over a problem nobody has seen — forbidden by the project's golden rules — and would
reintroduce, in one line, the very wrapper this change removes. If such an input ever appears, it is a
defect in whatever produced it, and it gets fixed there.

### D4 — The T-103 change documents are NOT rewritten

`openspec/changes/generate-date-type-as-real-date-column` (task T-103, status `Done`, unarchived: 40
of 43 tasks checked, only its three verification-gate tasks 7.1–7.3 outstanding) instructs the use of
`toWireDateTime` for `production-planning` `startDate`/`endDate` at `tasks.md:165`, `proposal.md:48`
and `:201`, and `design.md:144`. Its task 5c.3, which performed that edit, is already checked.

Those four references stay exactly as they are, and this is a deliberate decision, recorded here so
nobody "fixes" them later. An OpenSpec change document is the record of what that change DID, not a
live description of the code. T-103 really did replace `au-date-picker`/`toWireDate` with
`au-datetime-picker`/`toWireDateTime` on those two properties; editing its `tasks.md` to say
otherwise would make a checked task describe work that was never performed, and would corrupt the
audit trail of a change whose verification gate has not yet run. The two changes are consistent as
history: T-103 moved those properties to `dateTime` and adopted the then-current seed shape; T-114
retires that seed shape for every `dateTime` property, T-103's included.

There is no delta-spec conflict either. T-103's deltas are `date-property-type` and
`drizzle-codegen-schema`; this change's is `frontend-module-generator`. No requirement is claimed by
both.

The live consequence of T-103 — the actual `toWireDateTime` calls in
`production-order-header-form.component.ts`, `production-order-position-form.component.ts` and
`production-order-position-form-embed.component.ts` — IS in scope here, like every other live call
site. What is out of scope is T-103's prose.

### D5 — The model-seed requirement is removed and re-added, not modified

Measured, not assumed: `openspec validate` rejects a MODIFIED requirement that drops a scenario the
current spec still carries ("archive refuses to drop them"), and the rejection survives a `##
RENAMED Requirements` entry — both were tried. Two of this requirement's scenarios are named after the
retired behaviour, and one of them ("A dateTime field is seeded through the normaliser") has a title
no body can make true.

So the delta expresses the change as `## REMOVED` of
`Form effect projects m2m read shape to FormControl write shape on edit` plus `## ADDED` of
`Form model projects m2m read shape to FormControl write shape on edit`, with the full body restated
— the same volume a MODIFIED block would have carried. The rename is not decoration: the archived
`form-model-linked-signal` change (2026-06-14) replaced the hydration `effect()` with a
`linkedSignal` in the requirement's body and said so in its own archive memo, but left "Form effect"
in the title. The consequence to accept is that the requirement moves to the end of its section in
the main spec at archive time.

The alternative — keeping a scenario titled "seeded through the normaliser" whose body asserts the
opposite — was rejected: the stated purpose of the spec work in this change is that removing the code
must not leave the spec lying, and that option leaves it lying in a title.

### D6 — Verification is one command per surface, and the drift gate is the mirror's proof

The apply phase verifies against three surfaces rather than one:

- `pnpm cli:test` — the task's declared command. It covers the generator: the inverted
  `date-wire-normalization` assertions and the pruned parity test render the real `.eta` templates
  through the real schema loader, so they fail if either template still emits the symbol.
- `pnpm front:build` — the compiler is the only thing that can prove there is no missed live call
  site. A `toWireDateTime` left anywhere in `frontend/src` is an unresolved import after the barrel
  export is gone. This is the mechanism D1 declines to duplicate.
- `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
  empty after running the packager — the same command `cli-template-drift-check.yml` runs in CI.

`pnpm front:test` runs too, and must stay green after `to-wire-date.spec.ts` is deleted; it holds no
other assertion about the helper.

### D7 — Test strategy: TDD applies to the inverted assertions, nothing else

Almost all of this change is deletion, which TDD does not apply to. The one place it does is the CLI
test inversion, and there the red-first step IS the inversion: flipping
`date-wire-normalization.test.ts` to assert ABSENCE makes it fail against the current templates, and
the template edit turns it green. That ordering is mandatory (`tasks.md` sequences it that way), not
a formality — it is the only proof that the new assertions are not vacuous, which is exactly the
failure mode the verification gate is told to hunt for.

Runner: `pnpm cli:test` (which is `pnpm --dir packages/cli test`; `packages/cli` is deliberately not a
workspace member, so `pnpm --filter` over it runs nothing and exits 0). Scope it to the touched files
during the loop.

`frontend/src/@aurora/lib/to-wire-date.spec.ts` is a deletion rather than an inversion: it tested the
helper's own behaviour, and with the helper gone it has no subject.
No frontend test replaces it — the behaviour it would assert now belongs to the picker and to the
server handler, both of which already have their own coverage, and inventing a new frontend test for
an absence that `front:build` proves would be ceremony.

### D8 — The skill reference edit needs no registry regeneration

`.claude/skills/catalyst-schema/types-reference.md` gets its `Form model seed` row corrected (all
three date-like types now read `init?.x ?? null`). Two follow-on obligations were checked and neither
fires:

- The `catalyst-update-skill-registry` sync rule regenerates `.claude/skills/REGISTRY.md`, which lists
  one row per skill with its `SKILL.md` path and no reference-file inventory. No `SKILL.md` is
  created, deleted, renamed or edited here, so the registry cannot go stale.
- The skills-index footer of the root `CLAUDE.md` DOES enumerate reference files, and it already
  contains `types-reference.md` under `skills/catalyst-schema`. This change edits that file's
  content without adding or removing a file, so the footer is already correct.

The mirrored twin under `packages/cli/src/templates/monorepo/.claude/` follows from the packager, like
every other monorepo-template file.

### D9 — The security gate does NOT fire

Stated explicitly rather than silently skipped. The diff touches no authentication or authorization
path, no guard, no `@Auth`/permissions wiring, no secret or SOPS/env configuration, no new public
endpoint, no file upload, no raw query, and no crypto, token or session handling. One edited file
lives under `o-auth/authorization-code`, but the edit is the form component's model seed — a
presentation-layer expression with no bearing on the code's single-use consumption, its expiry window
or its PKCE verification, all of which are backend handlers this change does not touch. The gate is
surface-based, and the surface is untouched; an alarm that always fires alerts nobody.

## Risks / Trade-offs

- **A live call site is missed and the frontend stops compiling** → The compiler IS the detection
  mechanism (D1/D6): `pnpm front:build` fails on the unresolved import, naming the file. The sweep is
  `grep -rn "toWireDateTime" frontend/src` returning nothing before the build is trusted.
- **The two `.eta` templates diverge** — the standalone form template is edited and the embed twin is
  forgotten, or vice versa → `date-wire-normalization.test.ts` asserts against BOTH templates for all
  three date-like types, with its own fixture per template. A one-sided edit fails it.
- **The packager mirror is left stale**, turning CI red on a PR whose source diff is correct → the
  packager run and its `git status --porcelain` check are explicit tasks, and the gate's own command
  is the verification, not a proxy for it.
- **The inverted test is vacuous** — a `to.not.include` that would pass even if the template were
  untouched → mitigated by D7's ordering (the assertion must be seen to FAIL first) and by keeping the
  positive witnesses each test already carries (e.g. the generic seed line IS asserted present, so an
  empty render cannot pass).
- **A future reader reintroduces the wrapper** because the raw Postgres text looks wrong in a form
  model → mitigated by D2 (the condensed comment survives in both templates), by the corrected
  `types-reference.md` row, and by the delta spec's `**Reason**`, which records the measurement rather
  than the conclusion alone.
- **T-119 changes `DateTimeTypeHandler.sanitize()` under this change's feet** → it fixes the zone-LESS
  case; every shape that travels here carries an offset (`+00` from the driver, `Z` from the picker),
  so neither path measured depends on the behaviour T-119 alters. Stated as a limit of the measurement
  above rather than as a dependency.

## Migration Plan

Single atomic change, no phases and no feature flag. The commit is coherent on its own: once the
templates stop emitting the symbol and the live call sites stop calling it, the export has no consumer
and its file goes in the same commit. Rollback is `git revert` — nothing persists outside the code
(no migration, no stored data shape, no configuration), so a revert restores the previous behaviour
exactly.

The only ordering constraint inside the change is D7's: the test inversion precedes the template edit,
so the red step is observable.
