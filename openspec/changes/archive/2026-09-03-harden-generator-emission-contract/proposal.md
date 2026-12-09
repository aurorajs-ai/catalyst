## Why

El archive de `static-graphql-documents` (2026-07-25) dejó nueve follow-ups. Tres ya han caducado o
no son trabajo de generador (se documentan abajo); cuatro siguen vivos y comparten **una sola raíz**:
el generador emite —o mantiene en sitio— superficie que no se corresponde con la capacidad realmente
declarada, y lo hace **en silencio**. Esa raíz se **amplía** en la enmienda del 2026-09-03 al final
de esta sección, que absorbe siete defectos de generador más (y declina dos, con destino).

**Agrupación (justificación en una línea):** los cuatro defectos son la misma familia — *lo que el
generador emite o parchea debe coincidir con la capacidad declarada, y toda mutación en sitio debe
ser auditable* — por eso van en un único change; los defectos UX del gestor de traducciones viven en
otro carril (`fix-translation-editing-ux`) porque tocan plantillas, capacidades y riesgo distintos.

Los cuatro, verificados hoy contra el código (no contra el memo):

1. **`CodeWriter` bypassa por completo el mecanismo `.origin` + `ignored file`** (follow-up #5). El
   contrato de reconciliación vive **solo** en `file-writer.ts` (`handleExistingFile`: sentinel
   `ignored file` → skip; hash divergente → `.origin`). Los **quince** parcheadores en sitio de
   `code-writer.ts` (ts-morph, entre ellos `generateFrontRoutes`, `generateFrontNavigation`,
   `declareFrontComponents`, `registerBcInDrizzleAggregation`…) escriben directamente con
   `saveAndTrack()`: no leen el sentinel, no consultan el lockfile y **no registran qué han
   cambiado** (`safeCodeWriterRun` solo loguea si algo *falla*). De ahí que el `--force` masivo de
   aquel change resucitara rutas borradas a propósito en `iam.routes.ts` y
   `business-partner-portal.routes.ts` y que nadie lo viera hasta revisar el `git diff`. Hoy **no
   existe ninguna forma** de decirle al generador "este fichero ya no lo tocas": el único opt-out del
   proyecto (`catalyst origin ignore`) es invisible para estos quince métodos.

2. **Inyección `Router` muerta** (follow-up #6). En `__module_name__-list.component.ts.eta` el import
   y la inyección se gatean por `!isDialog` (líneas 147 y 441-443), pero el único uso —
   `this.router.navigate([... '/edit', id])`, línea 663 — está dentro de `!updateByIdExcluded`. Un
   módulo en modo `view` con `updateById` excluido emite un `private readonly router = inject(Router)`
   que nadie usa.

3. **Diálogo inerte** (follow-up #7). El bloque `<hlm-dialog>` + señales de estado + `onDialogSave()`
   + el `<au-<mod>-form/>` embebido se gatean **solo** por `isDialog` (líneas 391-395, 484-486,
   647-660). Con `create` **y** `updateById` ambos excluidos, `onNew()` y `onEdit()` desaparecen y el
   diálogo queda emitido sin ningún affordance que lo abra — código muerto que además arrastra
   `useAggregateShell` cuando bastaría `useGraphqlList`.

4. **El guard de colisión de nombre de operación no cubre los `additionalApi`** (follow-up #8).
   `validateOperationNameCollision` (`front.handler.ts` L644) solo detecta el caso degenerado
   `moduleName`/`moduleNames` colapsando en el mismo PascalCase. Un `additionalApi` cuyo nombre
   derivado (`PascalCase(bc) + PascalCase(action) + segmentos`) coincida con una de las diez
   operaciones estándar del mismo módulo — o con otro `additionalApi` del mismo YAML — pasa el guard
   y **corrompe** los tipos de `typescript-operations`, que mantiene un registro global de nombres de
   operación. El incidente real de aquel change (`iamForgotPasswordUser` colisionando con el
   `additionalApi` generado de `iam/user`) es exactamente esta clase de fallo.

### Follow-ups caducados o fuera de carril (verificados, no se abordan aquí)

- **#2 (flag declarativo de campo sensible) — RESUELTO**, superado por `add-secret-property-type`
  (archivado 2026-07-26). El flag declarativo **es el `type`**: `isMaskedReadProperty` (`secret` OR
  `password`, `property-predicates.ts` L65) filtra el fragment (propias y subselecciones de relación)
  y las columnas de listado, y ya existe el requisito *"masked-on-read scalars (`secret` and
  `password`) are excluded from the aggregate fragment"* en `frontend-graphql-documents`. Cubre 2 de
  las 3 divergencias del memo (`iam/user.password`, `iam/account.user.{password,
  twoFactorAuthenticationSecret, rememberToken}`); la tercera no es un hueco de generador sino la
  decisión de producto #4 (ver Open question del design).
- **#3 (enmascarado server-side) — RESUELTO**: `iam-user.field-schema.ts` declara
  `twoFactorAuthenticationSecret` y `rememberToken` como `type: 'secret'`, con test que lo fija
  (`iam-user.field-schema.spec.ts`, `BR-IAM-USER-001`).
- **#1 (additionalApis de forma bespoke)** y **#9 (fragment vacío en aggregate degenerado)** siguen
  abiertos pero son extensiones de plantilla de otra naturaleza (nuevo contrato de emisión, no
  higiene del actual); quedan fuera del alcance de este change.

### Amendment (2026-09-03) — seven generator defects absorbed, two declined

> **Language note.** Everything added by this amendment is written in English, per the project's
> artifact-language contract. The four original defects above and their decisions are left in
> Spanish, byte-for-byte: they were settled, and re-translating settled prose risks distorting a
> decision nobody asked to revisit.
>
> **Later addendum (Judgment Day round 1, same change, still 2026-09-03):** an EIGHTH defect,
> found while implementing the seven below — not by the two archived changes this amendment
> sources from — is recorded as **Defect J** (H and I are already taken by the declined items
> below), after Defect G. The counts below ("seven"/"six")
> describe this amendment's own decision as made; they are left as the historical record rather
> than rewritten to eight, and Defect J carries its own grouping justification in place.

Two changes archived on 2026-09-02 and 2026-09-03 recorded nine further generator defects and
routed every one of them to this change. Seven are absorbed here; two are declined, with a home,
below. Sources, read for this amendment (the archive wins over memory wherever they differ):

- `openspec/changes/archive/2026-09-02-mask-oauth-token-columns/proposal.md` — `## Out of scope`,
  "Generator defects", items 1-5; and its `tasks.md` 3.2, 3.7 (the CORRECTION block).
- `openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/proposal.md` — the
  `getRaw` residual in `## What Changes`; and its `tasks.md` 12.5 and 12.6.

**How the root widens — exactly one step.** The four original defects are all the generator
emitting, or keeping in place, MORE surface than the declared capability. Five of the absorbed
seven are the same family read from the other side: the generator emits or maintains LESS than the
module needs to be internally consistent. The root therefore reads, in full:

> The generator emits — or keeps in place, or declines to emit — surface that does not correspond
> to the capability actually declared, and it does so **silently**. What an emitted module
> references, it must declare; what it declares masked, it must type and register as masked; and
> every file it decides not to write, it must still account for.

**Grouping justification (one line, and honest about the exception):** six of the seven absorbed
defects are that one root — an emission, an omission, or an in-place mutation of the generator's
own bookkeeping that does not match the declared capability and is never reported. Defect A is the
exception and is not dressed up as the root: it is folded in because it **blocks every frontend
regeneration**, so no other frontend-side fix in this change can be verified until it lands.

#### Defect A — `boolean-field.eta` terminates the host template literal; the frontend regen aborts

`packages/cli/src/templates/codegen/partials/fields/boolean-field.eta:8,10` carries an HTML comment
containing two literal backtick characters (`` `for` ``). The partial renders INSIDE the Angular
component's `template: \`…\`` JS template literal, so the first backtick closes it early and the
emitted `*-form.component.ts` is a `SyntaxError`. The generation aborts with exit 1 mid-emission and
**everything queued after the crash point is silently not regenerated**.

Measured on 2026-09-02 (archived `tasks.md` 3.2): `catalyst generate front module
--name=o-auth/access-token --force` and `--name=o-auth/refresh-token --force` BOTH exited 1 — each
aggregate declares an `isRevoked: boolean` — and the two `*-form.component.ts` files were never
reached, so they had to be hand-written to match what the generator would have emitted. The bug is
latent, not new: no on-disk form component carries the comment, meaning no boolean-field module had
been force-regenerated since it was added. It bit the same working session twice.

`packages/cli/.claude/skills/eta-templating/SKILL.md` Rule 4b already documents the sibling hazard
(a quote inside a `//` comment in an Eta **JS block**). This is its OUTPUT-side twin — a backtick in
template OUTPUT that lands inside a host template literal — and the skill has no rule for it.

**Priority 1.** Fixed before anything else in the task order.

#### Defect B — the SDL output field of a masked property is emitted non-null

`packages/cli/src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`
appends `!` to every non-nullable scalar with no exception for the masked-on-read types (`secret`,
`password`). `@Format` masks the value to `undefined`, and a non-null output field then makes
GraphQL null the **whole record** with a non-null violation instead of returning the other fields.

The workaround is hand-patching, twice already: `IamUser.password`
(`backend/src/@api/iam/user/graphql/iam-user.graphql:41`), and both `o-auth` token fields via
`mask-oauth-token-columns` tasks 4.1-4.2 — which the archived proposal states will "be hand-patched
again by this change". The template already carries the precedent for a forced-nullable OUTPUT
field: the `isI18n` + `table` branch is nullable regardless of the YAML, with the reason written in
the template. The INPUT types keep the YAML nullability — masking is a read contract only.

#### Defect C — the `getRaw` handler template carries no `@Format`

`.../@app/__module_name__/application/get/__bounded_context_name__-get-raw-__module_names__.handler.ts.eta`
emits no decorator at all; its sibling `…-get-__module_names__.handler.ts.eta:41` emits
`@Format(<Aggregate>FieldSchema)`. All four masked-property aggregates exclude `getRaw` today —
`blueprint/iam/user.aurora.yaml:122`, `blueprint/o-auth/application.aurora.yaml:122`,
`blueprint/o-auth/access-token.aurora.yaml:100`, `blueprint/o-auth/refresh-token.aurora.yaml:80` — so
nothing leaks. Enable it on one of them and the leak is total: the new
`masked-property-query-guard` does not intervene, because it rejects querying BY a masked property,
never returning one.

Recorded as residual 1 of `BR-OAUTH-ACCESSTOKEN-002` and as task 12.5 of the archived change, both
of which name the generation contract as the only place it can be closed. The recommendation asked
for — `@Format` on the template, or a refusal to emit `getRaw` at all — is decided in design **D9**:
**both, with the refusal as the guarantee**, because `getRaw` takes caller-supplied SQL and
`formatRecord` masks only when the OUTPUT key equals the declared property name, so
`SELECT token AS t` walks straight past `@Format`. A decorator alone would buy false confidence.

#### Defect D — the masked-property registry has no generator-side maintainer

`packages/cli/src/generator/engine/code-writer/code-writer.ts:1319` (`registerBcInDrizzleAggregation`,
called at `:402`) upserts every generated bounded context into `auroraDrizzleSchema` on every run.
There is **no equivalent for `auroraFieldSchemas`** — the registry that
`backend/src/@config/drizzle/aurora-field-schemas.ts` maintains BY HAND for all 60 aggregates, and
that `masked-property-query-guard` walks to find masked properties, including through relation edges
of an unmasked parent.

A module generated after that file was written therefore joins the ORM schema automatically and does
NOT join the guard's registry, and the guard **fails open** for it. In this repository a static
contract test in `scripts/contracts/` catches it in CI; `scripts/contracts/` is deliberately
excluded from every scaffold template, so a scaffolded project has nothing that fails to say so.
Recorded as residual 4 of `BR-OAUTH-ACCESSTOKEN-002` and as archived task 12.6.

#### Defect E — an emitted file imports a type from a surface the same run excluded

`.../@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.service.ts.eta:40`
(and its `…-create-__module_names__` and handler siblings) import `<Bc>Create<Mod>Input` from
`@api/graphql` unconditionally. `blueprint/o-auth/credential.aurora.yaml:129-155` excludes via
`excludedFiles` both the create DTO/resolver/controller AND
`src/@api/o-auth/credential/graphql/o-auth-credential.graphql` — the artifact that would declare
that input — so the type does not exist and the emitted import does not resolve. That is precisely
why `OAuthCreateCredentialInput` had to be hand-added to the hand-maintained SDL by
`mask-oauth-token-columns` task 6.1.

The generator holds the information it needs: `isFilePathAllowed` /`isPathAllowedByExclusions`
(`packages/cli/src/generator/utils/path-allowed.ts:149,200`) already decides, per path, whether the
declaring artifact is emitted. It just never asks the question on the import side, and says nothing.

#### Defect F — a relation column is emitted searchable/filterable whatever the target column's SQL type

`packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`
emits `searchable: true` and `filterable: true` unconditionally in all three relation branches:
`fk` (L173-174), `hasOne` (L205-206) and `m2m` (L242-243). The search box always builds `iLike`; the
generic column-filter UI defaults to `contains`. Postgres has no `iLike` against a non-text column.

Reproduced end-to-end during the code review of `mask-oauth-token-columns` on
`access-token.columns.ts`'s `refreshToken.id` column — whose target `displayField` resolves to a
`uuid` after that change moved `front.displayField` off the masked `token`: issuing the paginate
query the search box builds, `where: { refreshToken: { id: { iLike: '%a%' } } }`, raises
`error: operator does not exist: uuid ~~* unknown` (Postgres `42883`).

The rule the generator must follow: **a relation column whose `displayField` resolves to a non-text
column is emitted neither `searchable` nor `iLike`-filterable.** The template already resolves the
target's display-field info per relation (`relationTargetInfoByName`), so the target's declared type
is within reach — no new schema vocabulary is required. The current fix is a hand edit in the
consumer that is NOT regen-convergent: the generator re-proposes both flags on every forced regen.

#### Defect G — the lock array is rebuilt from scratch, so entries for unrendered files vanish

`saveLockFiles` (`packages/cli/src/generator/engine/lock-file.ts:51`) writes `result.lockFiles` as
the WHOLE `files` array of the module lock, and only `writeFile`
(`packages/cli/src/generator/engine/file-writer.ts:106`) ever pushes to it. Two paths therefore drop
a tracked file's entry with no warning:

- **`excludedOperations`** — `file-manager.ts` `continue`s past an excluded path BEFORE calling
  `writeFile`, so the path is never a candidate for this run's lock. Measured: the two
  `application/create/<bc>-create-<module>.{handler,service}.ts` entries left the lock.
- **a BC-scope file only ever patched by `CodeWriter`** — `addSeedPermissions` is called with no
  `result` argument and never pushes, so `o-auth.seed.ts` left BOTH module locks.

Measured on 2026-09-02 (archived `tasks.md` 3.7, CORRECTION block): five entries dropped across
`blueprint/o-auth/.locks/back/{access-token,refresh-token}.lock.json`, hand-restored, with the archive
recording plainly that the restoration **does not survive the next `--force` regen**.

A missing entry is not inert. `handleExistingFile` treats `!lockEntry` as "unmodified"
(`file-writer.ts:150-152`) and overwrites the file with **no `.origin` and no warning** — the exact
failure mode the whole reconciliation contract exists to prevent.

**Relation to defect 1 (declared, not glossed):** sub-case (b) shares defect 1's root cause — the
`CodeWriter` writes outside the tracked pipeline — but sub-case (a) does not, and the remedy differs
in kind: `saveLockFiles` must MERGE, preserving the entry of a tracked path this run legitimately
did not render, instead of replacing the array. Kept as its own defect with its own requirement,
cross-referenced from defect 1, rather than folded into it.

#### Defect J — `isI18n: true` on a masked (`secret`/`password`) property silently drops the mask

Found during Judgment Day round 1 review of this change's own C/D fixes — same family, not a new
root: `property-mappers.ts::makeScalarEntry` (`packages/cli/src/generator/domain/property-mappers.ts:663-669`)
re-types an `isI18n` field's `FieldSchema` entry to `'jsonb'` under the (default) embedded i18n
strategy, discarding the DECLARED `secret`/`password` type before it ever reaches the FieldSchema.
`@Format`'s masked-property check matches on that declared type, so a property marked BOTH
`isI18n: true` and `type: secret`/`password` is registered and emitted completely unmasked, in
every locale — exactly the "declares masked, must type and register as masked" half of this
change's own root statement above, just triggered by a different combinator (`isI18n`, not
`getRaw`) than Defect C. `i18nStrategy: 'table'` is unaffected: the field stays a plain scalar
column there, validated against its declared type, same as a non-i18n masked property.

**Grouping justification (one line):** same root as Defect C (a masked property's declared type
must survive to the FieldSchema the masking check reads) — Defect C closed the `getRaw` combinator,
this closes the `isI18n` combinator; two call sites of the same underlying guarantee, not two
different guarantees.

**Fix, mirroring Defect C exactly:** `validateMaskedPropertyNotEmbeddedI18n`
(`back.handler.ts`) — a pure, fail-fast schema check run FIRST in `generateBackModule` (both on
`ctx.schema` and on every many-to-many pivot's `buildPivotSchema`, beside Defect C's own guard),
aborting before any file is written when a masked property also declares `isI18n: true` under a
non-`table` i18n strategy. Remedy named in the error: drop `isI18n` from the property, or set the
module's `i18nStrategy` to `'table'`.

**Cost, measured rather than assumed: zero breakage in this repository.** Swept all 77
`blueprint/**/*.aurora.yaml` module documents (own properties and every many-to-many pivot's
properties) for the combination — **0 offenders**. Breaking only for an external consumer YAML
that happens to declare it.

### Residuals from Judgment Day round 1 (recorded, not fixed here)

Identified during the round 1 review of this change's own C/D/F fixes. Out of scope for this
change (each widens the surface beyond what C/D/F set out to close); recorded here so they are not
silently lost, and are available as a starting point for a future change:

- **Own (non-relation) scalar columns keep `filterable: true` regardless of SQL type.** Defect F
  (above) closes the `iLike`-against-non-text risk for RELATION columns only (a column whose
  `displayField` resolves through a FK/HasOne/m2m target). A module's OWN scalar column — e.g. a
  `uuid`/numeric/date property declared directly on the aggregate — still emits `filterable: true`
  unconditionally, carrying the identical `42883` risk Defect F was measured against. Scope note,
  not an over-claim: Defect F's fixture and predicate were built around the relation-column
  incident specifically; extending the same predicate to own columns is a larger, separately-
  scoped change (every `.columns.ts.eta` own-column branch, not just the three relation branches).
- **The REST DTO surface never gates a masked (`secret`/`password`) property — a documentation gap,
  not a leak.** Measured during the SPEC CONFORMITY gate, correcting an earlier over-statement in
  this same list: the REST controllers delegate to the SAME handlers as GraphQL, and every generated
  read handler carries `@Format(<Aggregate>FieldSchema)`, so the value is masked on both transports.
  What is wrong is narrower: the emitted response DTO still DECLARES the property, so the published
  Swagger contract documents a field that a read never returns. The same shape as the SDL
  non-nullability defect this change fixes, on the transport it did not cover. Closing it means
  gating the property in the DTO template — a dedicated change.
- **The `getRaw` SDL declaration and its resolver's actual return shape can diverge.** `getRaw`
  returns caller-supplied SQL results shaped by the caller's own query, not necessarily the
  aggregate's declared GraphQL type — the SDL signature is a best-effort declaration, not a
  guarantee the resolver's runtime shape actually satisfies it. Orthogonal to the masking guarantee
  Defect C closes (which is about REFUSING `getRaw` on a masked aggregate, not about the shape of
  what it returns when allowed) — recorded separately so it is not conflated with Defect C's scope.

### Not absorbed — declined with a home, not forced in

#### H — "list-cell icons are not declared by the list template" — MIS-DIAGNOSED, not a generator defect

Archived as out-of-scope item 1 of `mask-oauth-token-columns`. Verified 2026-09-03 and rejected:

- The only file in the whole frontend that references badge-cell icons,
  `frontend/src/app/domains/admin/apps/iam/account/account.columns.ts`, is listed under
  `excludedFiles` in `blueprint/iam/account.aurora.yaml:294`. The generator neither emits it nor reads it.
- `grep -rln "iconName\|HlmBadgeIconCell" packages/cli/src/templates/codegen/` returns **zero**. No
  `.eta` emits a badge cell at all; the generator has no concept of the icons it is accused of not
  declaring.
- `__module_name__-list.component.ts.eta:278-292` builds `provideIcons` from exactly `lucidePlus`
  plus `front.outlineIcon` — correct for what the generator knows.
- Commit `3fe7dcf5e` hand-patched the generated `account-list.component.ts` to add the three icons
  and did not update the lock, so the next regen proposes an `.origin` rather than silently
  reverting: the documented reconciliation model working as designed.
- `iam/account` is the only module with badge cells. There is no second instance.

**Verdict: a customization cost, already closed by the hand patch and reconciled through `.origin`.
Dropped from this change.** "The list template should declare the icons its own columns reference"
is structurally unreachable as stated, because those columns live in a file the generator is
forbidden to read. A schema-level primitive letting a property DECLARE a badge icon — so the
generator could emit both the column and its registration — would be a NEW capability rather than
this hardening, and it would need new vocabulary in `aurora-2.0.json`, which lives in the separate
`aurora-json-schema` repository. Not folded in; recorded here so the next reader does not re-derive
the `.eta` fix the archived note points at.

#### I — a scaffolded project's `@config/drizzle` registries reference modules it does not have

Archived as task 12.6(2). Verified:
`packages/cli/src/templates/backend/application/src/@config/drizzle/aurora-field-schemas.ts` carries
60 `@app/**` imports and its sibling `aurora-drizzle-schema.ts` carries 12, while the scaffold ships
only an EMPTY `src/@app/` (a `.gitkeep`) — neither file compiles as shipped.

**Defect D does NOT resolve it, and this amendment says so rather than rounding up.** D makes the
registry self-maintaining from the next `catalyst generate` onwards; it does not prune what the
packager already shipped, and the file still does not compile before the first generate. Because the
two registries ship in exactly the same state, this is a pre-existing property of the **packager
output** (`scripts/packager/`), not of the generation contract, and it does not share this change's
root.

**Home:** its own change scoped to `scripts/packager/` — ship both `@config/drizzle` registries
empty, or pruned to the bounded contexts the scaffold actually contains — together with the separate
question of whether `scripts/contracts/` should travel to the scaffold at all (archived task
12.6(3)). Neither is actioned here.

## What Changes

- **`CodeWriter` participa del contrato de reconciliación**: todo parcheador en sitio SHALL respetar
  el sentinel `ignored file` (el opt-out declarativo que ya existe, hoy solo honrado por
  `file-writer.ts`) y SHALL registrar cada mutación efectiva en el log de la ejecución, con recuento
  en el resumen final. Sin adivinanzas sobre rutas borradas: el remedio schema-first para "esta ruta
  no debe existir" sigue siendo `excludedOperations` (ya soportado por `generateFrontRoutes`); lo que
  se cierra es (a) la ausencia total de opt-out y (b) la invisibilidad de la mutación.
- **Sin inyección `Router` muerta**: en modo `view`, el import y la inyección de `Router` se emiten
  solo si alguna ruta de código emitida los usa.
- **Sin diálogo inerte**: en `detailMode: dialog` con `create` y `updateById` ambos excluidos, no se
  emite ni el diálogo, ni su estado, ni `onDialogSave()`, ni el form embebido; el listado consume
  `useGraphqlList` como cualquier listado sin detalle.
- **Guard de colisión ampliado a los `additionalApi`**: la generación falla rápido (antes de escribir
  ningún fichero) si el nombre de operación derivado de un `additionalApi` colisiona con una de las
  diez operaciones estándar del módulo o con otro `additionalApi` del mismo YAML, nombrando el
  ofensor y el remedio.
- **No se toca** el schema YAML (`aurora-json-schema`): ninguno de los cuatro defectos requiere
  vocabulario nuevo en `aurora-2.0.json`.

### Amendment (2026-09-03) — what the absorbed defects change

- **The frontend regen stops aborting** (A): no template partial emits a character that terminates
  the host literal it renders into. `boolean-field.eta`'s comment is rewritten without backticks, an
  emission test pins it, and `eta-templating` gains the OUTPUT-side rule beside its existing
  JS-block rule.
- **A masked property's SDL OUTPUT field is emitted nullable** (B), whatever the YAML `nullable`
  says — the same forced-nullable precedent the template already applies to `isI18n` under the
  `table` strategy. INPUT types are untouched.
- **`getRaw` is refused on an aggregate that declares a masked property** (C), aborting before any
  file is written and naming the aggregate, the property and the remedy; and the `getRaw` handler
  template gains `@Format(<Aggregate>FieldSchema)` for every other aggregate, so it stops being the
  one read handler in the module without it.
- **The generator maintains the masked-property registry** (D): a `code-writer` upsert beside
  `registerBcInDrizzleAggregation`, so a generated bounded context joins `auroraFieldSchemas` on the
  same run it joins `auroraDrizzleSchema`. The guard stops failing open for modules generated after
  the registry was written.
- **An emitted import of an excluded surface is reported, never silent** (E): when a file the run
  emits imports a type whose sole declaring artifact this run excluded via `excludedFiles`, the run
  names the module, the excluded artifact, the importing file and the type. It does not abort — a
  hand-maintained replacement may legitimately declare it (design D11).
- **A relation column over a non-text target is emitted neither `searchable` nor `iLike`-filterable**
  (F). The column is still emitted, still visible, still exportable; only the two flags that build an
  `iLike` against a `uuid`/numeric/date column are dropped.
- **The module lock preserves entries for files the run did not render** (G): `saveLockFiles` merges
  instead of replacing, so a path excluded by `excludedOperations` or patched only by the
  `CodeWriter` keeps its integrity entry and the next regen still produces an `.origin` for it.
- **A masked property can no longer silently lose its mask via `isI18n`** (J, found during this
  change's own Judgment Day round 1): generation aborts before any file is written when a property
  declares BOTH a masked type (`secret`/`password`) and `isI18n: true` under a non-`table` i18n
  strategy — the embedded strategy re-types the field-schema entry to `jsonb`, discarding the
  masked type `@Format`'s check reads. Same guarantee as Defect C, different combinator.
- **Still no schema change** (`aurora-json-schema`): none of the eight absorbed defects needs new
  vocabulary in `aurora-2.0.json`. The one item that would (H, a declarative badge-icon primitive)
  is explicitly declined above.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: se añade el requisito de que los parcheadores en sitio del `CodeWriter`
  honren el sentinel `ignored file` y registren toda mutación efectiva — hoy el contrato
  `.origin`/`ignore` solo cubre los ficheros renderizados por plantilla.
- `frontend-graphql-documents`: se extiende el requisito de gating end-to-end de `excludedOperations`
  (sin `Router` muerto en modo `view`; sin diálogo inerte cuando `create` y `updateById` están ambos
  excluidos) y el requisito de validación en build (el guard de unicidad de nombre de operación pasa
  a cubrir los `additionalApi` generados, no solo el caso `moduleName`/`moduleNames`).
- `frontend-module-generator`: two emission requirements are added — a template partial never emits a
  character that terminates the host literal it renders into (defect A), and a relation column whose
  `displayField` resolves to a non-text column is not emitted `searchable` or `iLike`-filterable
  (defect F).
- `secret-property-type`: two requirements are added on the BACKEND emission of a masked-on-read
  property — its SDL output field is emitted nullable (defect B), and `getRaw` is refused on an
  aggregate that declares one, with `@Format` emitted on the `getRaw` handler for every other
  aggregate (defect C).
- `module-generation-cli` additionally gains: the generator registers each generated bounded context
  in the masked-property field-schema registry (defect D); an emitted import of a surface the same
  run excluded is reported (defect E); and the module lock preserves the entries of tracked files the
  run did not render (defect G).

## Business rules affected

- `BR-IAM-USER-001` — **mantiene**. Se cita como evidencia de que el follow-up #3 ya está cerrado
  (`twoFactorAuthenticationSecret`/`rememberToken` son `type: secret`); este change no altera la
  regla ni su enforcement.
- `BR-OAUTH-APPLICATION-001` — **mantiene**. Idem para el enmascarado de `password`, que es lo que
  hace que `isMaskedReadProperty` cubra la divergencia de `iam/user`.

Ninguna regla nueva. La decisión de producto sobre exponer el token en las admin views de
`o-auth/access-token` / `o-auth/refresh-token` (Open question del design) **podría** originar una
regla nueva, pero solo cuando el usuario la resuelva y en el change de consumidor correspondiente —
no aquí.

### Amendment (2026-09-03) — rules touched by the absorbed defects

- `BR-OAUTH-ACCESSTOKEN-002` (active, blocking) — **mantiene**. This rule's own
  "Lo que esta regla NO cubre" list records, as residuals **1** and **4**, exactly the two defects
  absorbed here as **C** (the `getRaw` `.eta` carries no `@Format`) and **D** (`code-writer.ts`
  upserts `auroraDrizzleSchema` on every generate but has no equivalent for `auroraFieldSchemas`, so
  a module generated later never joins the guard's registry). Both residuals name the generation
  contract as the only place they can be closed — which is this change. The rule is NOT derogated:
  its `Enunciado` and every row of its `Casos exhaustivos` stay true, and its residual paragraphs
  are statements about the scope of THIS RULE ("fuera de alcance de esta regla"), which does not
  change when another artifact closes the gap. What becomes stale is only the forward pointer, and a
  pointer edit is explicitly allowed by the catalog convention.
- `BR-IAM-USER-001` (active, blocking) — **mantiene**. `IamUser.password`,
  `twoFactorAuthenticationSecret` and `rememberToken` are the other three properties that defects B,
  C and D govern. Their masking semantics do not change; what changes is that the generator emits the
  nullable SDL field, refuses `getRaw`, and registers the aggregate on its own instead of relying on
  a hand edit. `IamUser.password`'s hand-nullabled SDL field
  (`backend/src/@api/iam/user/graphql/iam-user.graphql:41`) is the precedent defect B generalizes.
- `BR-IAM-USER-002` (active, blocking) — **mantiene**. It defers the full description of the guard,
  the registry and the residuals to `BR-OAUTH-ACCESSTOKEN-002`, so it inherits that rule's verdict
  and needs no separate action.

No new rule. No derogation. No `/business-rules:promote` is scheduled — no `deroga`, `extiende` or
`Nuevas` action is declared. The one catalog task this amendment does schedule is a **pointer edit**
to `BR-OAUTH-ACCESSTOKEN-002`'s residual list, recording that residuals 1 and 4 are closed from the
generator side by this change; it is flagged for human confirmation, because a reader could
reasonably argue the residual list is load-bearing enough to warrant a derogation instead.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. El change refuerza literalmente el enunciado de la regla:
  los ficheros generados son editables y `.origin` reconcilia. Hoy quince parcheadores escriben en
  sitio sin pasar por esa reconciliación ni por su opt-out; el cambio los alinea con el contrato en
  lugar de crear uno paralelo.
- `HR-MODES-001` (informational) — **COMPLY**. El bug es upstream y reaparece en cada regen, así que
  el fix va al codegen (Framework mode), no a un workaround replicado en cada módulo generado —
  exactamente el camino que la regla prescribe.

Ninguna otra regla activa gobierna las rutas tocadas (`packages/cli/src/generator/**`,
`packages/cli/src/templates/codegen/frontend/**`): `blueprint/harness-rules/*` cubre
`backend/src/**` y `frontend/src/**`, no el generador.

### Amendment (2026-09-03) — harness rules for the absorbed defects

Re-resolved from `blueprint/harness-rules-index.json` `byPath` against every path this change now
touches. `packages/cli/**` is still governed by **no** active rule; what the amendment adds is the
consumer regeneration and the registry edit, which do land on governed paths.

- `HR-CODEGEN-001` (blocking; `backend/src/@app/**`, `backend/src/@api/**`, `frontend/src/app/**`) —
  **COMPLY**, and now doubly so. Every absorbed defect is fixed at the generator, never worked around
  in a generated file; the consumer files the verification tasks regenerate are edited in place and
  every `.origin` is reconciled hunk by hunk, one file at a time. Defect G strengthens the rule's own
  premise: today a dropped lock entry lets the next regen overwrite a file with no `.origin` at all.
- `HR-MODES-001` (informational; `backend/src/@app/**`, `frontend/src/app/**`) — **COMPLY**.
  Framework mode throughout: `packages/cli/` is the target, and the two hand fixes currently living
  in the consumer (the `access-token.columns.ts` flags, the two hand-written form components) are
  replaced by regenerated output rather than re-applied by hand.
- `HR-BARRELS-002` (blocking) / `HR-BARRELS-003` (informational) — **COMPLY**. The registry upsert of
  defect D writes `backend/src/@config/drizzle/aurora-field-schemas.ts`, which imports each
  `*FieldSchema` from its module barrel (`@app/<bc>/<module>`) exactly as the sibling
  `aurora-drizzle-schema.ts` upsert does. No `@bridges` barrel or adapter surface is touched, and no
  new barrel closes an import cycle.
- `HR-ACL-001` (blocking; `backend/src/@app/**`) — **COMPLY**. No `as unknown as` anywhere. Defect E
  makes the generator report an unresolvable `@api/graphql` import instead of tempting anyone to cast
  around it — the canonical-type discipline the rule exists to protect.
- `HR-FLOWS-001` (blocking; `backend/src/@api/**`, `backend/src/@app/**`) — **COMPLY**. No flow
  structure, dispatch, or transport is touched; the regenerated files are ordinary module artifacts.
- `HR-PERSISTENCE-001` (blocking; `backend/src/@app/**`) — **COMPLY**. No update or upsert delta is
  computed; the change adds no `Obj.diff` call site.

`HR-BRIDGES-001`, `HR-PORTS-001`, `HR-MODULES-001` and `HR-MODGRAPH-001` govern paths this change
does not touch (`backend/src/@bridges/**`, `backend/src/@aurora/**`, `backend/src/@api/**/*.module.ts`,
the authentication module graph). `HR-BARRELS-001` is `derogated` and therefore not declared.

## Impact

- **Código**: `packages/cli/src/generator/engine/code-writer/code-writer.ts` (quince parcheadores +
  `saveAndTrack`), `packages/cli/src/generator/handlers/front.handler.ts`
  (`validateOperationNameCollision`, `safeCodeWriterRun`),
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`.
  Tests en `packages/cli/test/**` (runner: `pnpm --dir packages/cli test`).
- **Apps ya generadas**: ningún fichero cambia hasta el siguiente `catalyst generate`. Cuando llegue,
  un módulo en modo `view` con `updateById` excluido y un módulo `dialog` con `create`+`updateById`
  excluidos propondrán `.origin` (menos código emitido). En este repo hoy **no hay** ningún módulo en
  el caso del diálogo inerte (por eso el memo lo marcaba como teórico); sí hay módulos con
  `updateById` excluido — el `.origin` correcto ahí es **aceptar**.
- **Fallo duro nuevo**: un YAML con un `additionalApi` cuyo nombre colisione dejará de generar y
  abortará con un error nombrando el ofensor. Es el comportamiento buscado (hoy corrompe tipos en
  silencio), pero es **BREAKING** para cualquier YAML que hoy tenga esa colisión latente — hay que
  barrer `blueprint/**` antes de publicar.
- **Espejo del scaffold**: este change toca `src/generator/**` y `src/templates/codegen/**`, que
  **no** son territorio del packager (que espeja `backend/`, `frontend/` y la raíz hacia
  `src/templates/{backend,frontend,monorepo}`). Aun así las tasks incluyen ejecutar
  `node scripts/packager/publish.mjs` y verificar que el espejo no cambia, para que el
  drift-check de CI no descubra una sorpresa.
- **Sin impacto cross-repo**: no se edita `aurora-json-schema`.

### Amendment (2026-09-03) — impact of the absorbed defects

**Generator code and templates (all under `packages/cli/`)**

- `src/templates/codegen/partials/fields/boolean-field.eta` (A).
- `src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` (B).
- `src/templates/codegen/backend/@app/__module_name__/application/get/__bounded_context_name__-get-raw-__module_names__.handler.ts.eta`
  plus the guard that refuses `getRaw`, in the back handler beside the existing pre-emission guards (C).
- `src/generator/engine/code-writer/code-writer.ts` — a registry upsert beside
  `registerBcInDrizzleAggregation` (D), on top of the sentinel and logging work of defect 1.
- `src/generator/utils/path-allowed.ts` and the import-emission path (E).
- `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` (F).
- `src/generator/engine/lock-file.ts` (`saveLockFiles`) and the two handlers that call it (G).
- `packages/cli/.claude/skills/eta-templating/SKILL.md` — the OUTPUT-side host-literal rule (A),
  which in turn requires regenerating `.claude/skills/REGISTRY.md` per the project's skill sync rule.

**Consumer, on the next regeneration**

- Both `o-auth` token modules and `iam/user` gain a nullable `token`/`password` SDL output field
  from the template instead of by hand (B). The three hand patches become redundant, and the emitted
  file converges with what is already on disk — the correct `.origin` decision there is **accept**.
- `backend/src/@config/drizzle/aurora-field-schemas.ts` becomes generator-maintained (D). Its 60
  current entries are unchanged; what changes is that the 61st arrives on its own.
- `frontend/.../o-auth/access-token/access-token.columns.ts` loses `searchable`/`filterable` on the
  `refreshToken.id` column from the template (F), making the current hand edit regen-convergent for
  the first time.
- The two hand-written `*-form.component.ts` files under `o-auth/{access-token,refresh-token}` are
  reachable by the generator again (A) and can finally be verified against real emitted output.

**New hard failure**

- An aggregate that declares a `secret`/`password` property AND does not exclude `getRaw` will stop
  generating, naming the aggregate, the property and the remedy (C). Non-breaking in this repository,
  measured: all four masked-property aggregates already exclude `getRaw`. It IS breaking for any
  external YAML in that state, so it lands in the same `CHANGELOG.md` entry as the collision guard.

**Explicitly out of this change**

- The scaffold's two `@config/drizzle` registries still ship referencing modules the scaffold does not
  have (item I above) — a `scripts/packager/` concern with its own change.
- A declarative badge-icon primitive (item H above) — a new capability needing `aurora-2.0.json`
  vocabulary, in the separate `aurora-json-schema` repository.
