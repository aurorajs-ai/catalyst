## Context

El generador tiene **dos motores de escritura** con contratos distintos, y solo uno de ellos está
gobernado:

| Motor | Qué escribe | Contrato |
| --- | --- | --- |
| `file-writer.ts` (`handleExistingFile`) | ficheros renderizados desde `.eta`, uno por módulo | sentinel `ignored file` → skip; hash del lockfile divergente → `.origin`; log `[FILE CREATED]`/`[FILE OVERWRITE]`/`[IGNORED FILE]` |
| `code-writer.ts` (`CodeWriter`, ts-morph + JSON) | ficheros **compartidos** que varios módulos acumulan (rutas de BC, navegación, providers de iconos, módulos NestJS, `relations.ts`, traducciones, seeds de permisos) | **ninguno**: escribe con `saveAndTrack()`, sin sentinel, sin lockfile, sin log |

Esa asimetría es deliberada en su origen — un fichero compartido no se puede "reemplazar" con la
salida de una plantilla, hay que **parchearlo** — pero se llevó por delante también las dos
propiedades que sí eran independientes del método de escritura: el **opt-out** del desarrollador y la
**visibilidad** de lo que se ha tocado. El resultado, documentado en el archive de
`static-graphql-documents`: un `--force` sobre 71 módulos resucitó rutas borradas a propósito en dos
ficheros y el equipo se enteró leyendo el `git diff`.

Los otros tres defectos son de plantilla y de guard, y comparten la misma naturaleza: **emitir de
más** (una inyección que nadie usa, un diálogo que nadie abre) o **no fallar cuando toca fallar** (un
nombre de operación duplicado que corrompe los tipos aguas abajo).

Modo de trabajo: **Framework mode**. Todo el cambio vive en `packages/cli/`; no se toca el
consumidor salvo por el barrido de colisiones latentes.

## Goals / Non-Goals

**Goals:**

- Que exista **alguna** forma de decirle al generador "este fichero compartido ya no lo tocas", y que
  sea la que ya existe (`catalyst origin ignore`), no una nueva.
- Que ninguna mutación en sitio sea invisible: log por fichero + recuento en el resumen.
- Que la superficie emitida coincida con la capacidad declarada: sin `Router` muerto, sin diálogo
  inerte.
- Que el generador falle rápido ante un nombre de operación duplicado que él mismo produce.

**Non-Goals:**

- **No** se introduce heurística para adivinar borrados deliberados (ver D2).
- **No** se lleva el mecanismo `.origin` completo a los ficheros compartidos (ver D2).
- **No** se cubren las colisiones de nombre entre módulos distintos ni contra documentos
  hand-written: el generador ve un schema por ejecución, y esa clase de colisión ya la caza
  `graphql-codegen` en build.
- **No** se abordan los follow-ups #1 (additionalApis de forma bespoke) ni #9 (fragment vacío).
- **No** se decide la exposición de tokens en las admin views de `o-auth` (Open question).

## Decisions

### D1 — El opt-out es el sentinel `ignored file`, no un mecanismo nuevo

`catalyst origin ignore` ya escribe un marcador de primera línea consciente de la extensión
(`// ignored file`, `# ignored file`, `<!-- ignored file -->`) y `file-writer.ts` ya lo comprueba por
hash (`FILE_TAGS`). La corrección es **aplicar el check que ya existe** en el segundo motor de
escritura, no inventar un segundo vocabulario.

Implementación: un guard único en `CodeWriter` —el mismo que usa `file-writer.ts`, extraído a un
helper compartido para que no haya dos copias del cálculo de hash— invocado al principio de cada
parcheador (o, mejor, en el punto donde el parcheador abre el fichero: `project.addSourceFileAtPath`
/ `fs.readFileSync`). Un fichero ignorado se salta **antes** de cualquier manipulación ts-morph, de
modo que no se puede escapar una escritura por una rama no cubierta.

Alternativa descartada: una lista de exclusión en `.openspec`/config del proyecto. Añade un tercer
sitio donde mirar y se desincroniza del comando que el desarrollador ya usa. *Declarative before
indirection*: extender el constructo declarativo existente gana a añadir uno nuevo.

Honra `HR-CODEGEN-001`: la regla dice que `.origin` reconcilia; hoy quince métodos escriben fuera de
esa reconciliación. Esto los mete dentro en lugar de crear un carril paralelo.

### D2 — Sin adivinar borrados: el remedio de "esta ruta no debe existir" es declarativo

Se consideró y se **descarta** una tercera vía: que el lockfile registrara las rutas emitidas por
módulo, de modo que una ruta *propia* ausente se interpretara como "borrada a propósito" y no se
re-insertara. Es exacto, pero:

- Introduce estado nuevo en el lockfile (versión, migración, modo degradado si falta).
- No distingue "el usuario la borró" de "el módulo se renombró" ni de "el fichero se recreó desde
  cero", así que el modo de fallo es *silenciosamente no emitir* — peor que el actual, que al menos
  es visible en el diff.
- El caso real que lo motivó (`iam.routes.ts`) tiene ya un remedio declarativo correcto:
  `excludedOperations` en el YAML, que `generateFrontRoutes` honra desde `static-graphql-documents`.

Queda por tanto una matriz de dos entradas, sin tercera: **una operación que no debe existir** →
`excludedOperations` (schema-first); **un fichero compartido que el proyecto ha adoptado por
completo** → `origin ignore` (D1). Cualquier caso intermedio se resuelve en la reconciliación manual
del diff, que a partir de este change es visible (D3).

### D3 — La mutación en sitio se loguea; el no-op no escribe

`generateFrontRoutes` ya tiene el patrón correcto: captura `originalText` antes de manipular y evita
`saveSync()` si nada cambió. Se generaliza a los quince parcheadores (comparación antes/después en
`saveAndTrack`, que es el embudo común) y se le añade el log. Beneficio colateral: deja de alimentar
la pasada de Prettier de `formatSavedFiles()` con ficheros que no ha tocado nadie.

El log va al mismo `logger` que `file-writer.ts`, con una etiqueta propia (`[FILE PATCHED]`), para
que una ejecución `--verbose` cuente la misma historia para los dos motores.

### D4 — El guard de colisión se amplía sin cambiar de sitio

`validateOperationNameCollision` ya se invoca en `front.handler.ts` **antes** de escribir nada y ya
tiene el precedente de fallo duro (`validateGridMultiNotInDialog`). Se amplía la misma función:
construye el conjunto de los diez nombres estándar, deriva el de cada `additionalApi` con
`getClassNameAdditionalApi` (la MISMA función que la plantilla usa para emitirlos — no se
reimplementa la derivación) y aborta con el nombre del ofensor y el remedio.

El ámbito es el schema, no el repositorio: la comprobación cross-módulo exigiría cargar todos los
YAML en cada `generate`, y ya está cubierta aguas abajo por `graphql-codegen` con el `documents` glob
(requisito *"The consumer codegen config validates every document at build"*). El guard existe para
que la salida del generador sea **auto-consistente** antes de llegar a esa validación, no para
sustituirla.

### D5 — El diálogo inerte degrada a listado, no se parchea

Con `create` y `updateById` ambos excluidos, la respuesta correcta no es "emitir el diálogo pero
esconderlo": es que el módulo **es** un listado sin detalle, y ya existe la forma canónica de emitir
eso (modo `view` sin rutas de detalle: `useGraphqlList`). El gate del diálogo pasa de `isDialog` a
`isDialog && (!createExcluded || !updateByIdExcluded)`, y esa misma condición gobierna la elección de
composable y la emisión del `*-form.component.ts`.

Riesgo controlado: `useAggregateShell` se usa en modo diálogo también para el `paginate` del listado
(`this.shell.list.paginate`), así que el cambio de composable toca varias interpolaciones del
template. Por eso el test va primero (ver D6) sobre un fixture con ambas exclusiones.

### D6 — Estrategia de test y runner

Runner: `pnpm cli:test` desde la raíz, o `pnpm test` dentro de `packages/cli` (**mocha**, NO
Vitest — corregido en D14 de la enmienda; `pnpm --filter` NO alcanza `packages/cli`, que no es
miembro del workspace). Todo el trabajo es TDD salvo lo que sea puramente mecánico:

- **Guards** (D4) y **helper del sentinel** (D1): test unitario directo — el guard es una función
  pura sobre el schema.
- **Parcheadores** (D1/D3): test sobre `CodeWriter` con un fichero temporal — uno con el marcador
  (assert byte-idéntico), uno sin él (assert parcheado + logueado), uno ya reconciliado (assert cero
  escrituras). El test debe fallar por la razón correcta: sin el fix, el fichero marcado SÍ cambia.
- **Plantillas** (D5, `Router`): test de emisión sobre el `.eta` con fixtures de schema
  (`view` + `updateById` excluido; `dialog` + `create`+`updateById` excluidos), aseverando ausencia
  Y presencia (el caso complementario, para que el test no pase por vacuidad).

Los ficheros generados en el consumidor NO se testean: se testea la plantilla (`HR-MODES-001`).

## Risks / Trade-offs

- **El guard nuevo rompe YAMLs con colisión latente** → barrido de `blueprint/**` **antes** de publicar
  (task 1.1). Si aparece alguno, se renombra el `additionalApi` en el mismo change; el error debe
  nombrar el remedio para que un consumidor externo pueda arreglarlo sin leer el código.
- **`origin ignore` sobre un fichero de rutas de BC congela ese BC entero**, no solo un módulo — es
  un instrumento grueso. Mitigación: es exactamente la semántica documentada de `ignore` ("el fichero
  entero es custom a partir de ahora") y el `skill catalyst-cli` ya advierte contra usarlo cuando la
  intención es expresable en YAML. El log de D3 hace visible cuándo un fichero se está saltando.
- **Menos código emitido ⇒ `.origin` en apps ya generadas** → el impacto real en este repo es acotado
  (módulos con `updateById` excluido; ninguno con el caso del diálogo inerte). La task de
  verificación lo documenta módulo a módulo.
- **Regresión de log ruidoso**: quince parcheadores logueando en cada `generate` de 71 módulos puede
  ahogar la salida. Mitigación: el log por fichero va bajo `--verbose`; el **recuento** va siempre en
  el resumen final (que es lo que hizo falta en el incidente).

## Open Questions

1. **¿Deben las admin views de `o-auth/access-token` y `o-auth/refresh-token` exponer el token?**
   (follow-up #4 del memo, **decisión de producto — pendiente del usuario, no se decide aquí**).

   Estado verificado hoy: `blueprint/o-auth/access-token.aurora.yaml` y `refresh-token.aurora.yaml`
   declaran `token` como `type: text`, así que el fragment generado **lo selecciona**. En
   `refresh-token.graphql.ts` el bloque anidado `accessToken { … }` tiene el `token` recortado a mano
   (comentario `# SECURITY`, divergencia viva que se re-propone en cada regen), pero el `token` de
   primer nivel del propio refresh token **sí viaja** al frontend.

   Las tres salidas posibles y lo que implica cada una:

   - **(a) No exponerlos nunca** → cambiar `type: text` a `type: secret` en ambos YAML. Efecto
     inmediato: `isMaskedReadProperty` los saca del fragment y de las columnas, y el enmascarado pasa
     a ser **server-side** (cualquier cliente del API, no solo el frontend generado) — cierra la
     divergencia manual en origen. Coste: `secret` es un clon de `varchar` (`length ?? 255`), así que
     hay que fijar un `length` suficiente para un JWT y valorar el `ALTER` de columna (hoy `text`).
   - **(b) Exponerlos bajo permiso reforzado** → requiere superficie nueva (permiso dedicado + gating
     en la vista), es un change de consumidor con su propio `/security-review`.
   - **(c) Dejarlo como está** → asumir la divergencia manual indefinidamente y rechazar el `.origin`
     en cada regen.

   Recomendación del autor, para que el usuario la confirme o la rebata: **(a)**, porque es la única
   que elimina el trabajo manual recurrente y la única que protege a clientes distintos del frontend
   generado. Sea cual sea la respuesta, **se materializa en un change de consumidor (Solution mode)
   con su propio `/security-review`**, no en las tasks de este change.

2. **¿`safeCodeWriterRun` debe seguir tragándose los errores?** Hoy un fallo de un parcheador se
   degrada a una línea de log y la generación continúa "verde". No se toca aquí (fuera del alcance
   declarado), pero conviene decidirlo: con el log de D3 en marcha, un fallo silencioso es la única
   pieza que queda invisible.

## Amendment (2026-09-03) — decisions for the absorbed defects

Written in English, per the artifact-language contract; the decisions above (D1-D6) are left in
Spanish byte-for-byte. Defect letters A-G, and the two declined items H and I, are defined in
`proposal.md`'s amendment section.

### Correction to D6 — the CLI test runner is **mocha**, not Vitest

D6 as written names Vitest. That is wrong, and it would have sent the implementer down a path that
does not exist. Measured: `packages/cli/package.json` declares `mocha` and `@types/mocha` in
`devDependencies` and no Vitest dependency at all. Two consequences the implementer must carry:

- The runner is `pnpm cli:test` from the repository root, or `pnpm test` from inside `packages/cli`.
  `pnpm --filter` does **not** reach `packages/cli` — it is deliberately outside the workspace (D8 of
  `cli-workspace-package`) and prints "No projects matched the filters" while exiting 0, having run
  nothing.
- `pnpm test -- <path>` does **not** filter there: the trailing arguments are forwarded to the
  `catalyst` binary, not to mocha. Scope a run through mocha's own arguments or through `--grep`,
  and never pipe the command into `tail` — a pipe masks the real exit code.

D6's substance is unchanged: guards and pure functions get direct unit tests; the patchers get a
temp-file test; templates get emission tests with a complementary case so they cannot pass by
vacuity. Only the runner name is corrected.

### D7 — Defect A is fixed as a template-syntax bug AND pinned as a class, not as one comment

Rewriting the two backticks in `boolean-field.eta:8,10` takes one edit and would leave the class of
bug wide open: any future partial that emits a backtick, a `${`, or an unescaped `\` into output that
lands inside a `template: \`…\`` literal reproduces it exactly. The fix is therefore two-part:

1. The comment is rewritten without backticks (quote the attribute as `'for'`), which is the minimal
   correct edit — the comment's information is preserved, only its quoting convention changes.
2. An emission test renders the form component for a schema with a `boolean` property and asserts the
   emitted file **parses** — not that it lacks a backtick. Asserting on the character would pass a
   template that emits `${` instead; asserting the output parses catches the whole class.

The rule also goes into `packages/cli/.claude/skills/eta-templating/SKILL.md`, beside its existing
Rule 4b (a quote inside a `//` comment in an Eta **JS block**). Rule 4b governs the template's own
source; this new rule governs what the template **outputs** into a host literal. They are twins and a
reader who knows only one will write the other bug. Editing that `SKILL.md` obliges regenerating
`.claude/skills/REGISTRY.md` via `catalyst-update-skill-registry` — a stale registry lies to the next
agent.

Ordering: **A is task section 2, before every other implementation section.** It is not a
priority-by-severity call, it is a dependency: sections 5 (list template) and 12 (consumer
verification) regenerate frontend modules, and every module with a `boolean` property aborts at exit
1 until A lands. That includes both `o-auth` token modules, which are the fixtures for B, C and F.

### D8 — Defect B: the OUTPUT field of a masked property is forced nullable, the INPUT is not

The template already owns this exact pattern. The `isI18n` + `table` branch forces the output field
nullable "regardless of the YAML `nullable`", with the reason written inline: the underlying read can
legitimately produce no value, so a non-null marker would blow up the whole record. A masked
property is the same shape — `SecretTypeHandler.format()` returns `undefined` on every declared read
— so the fix is to extend the existing precedent to a second cause, not to invent a mechanism.

Scope, stated so the implementer does not over-reach:

- **OUTPUT type only.** The `Create*Input` / `Update*Input` types keep the YAML nullability. Masking
  is a read contract; a `token` is still required on write. This is what `mask-oauth-token-columns`
  task 4.1 recorded when it hand-patched the same file.
- The predicate is the declared TYPE (`secret` or `password`), the same one
  `isMaskedReadProperty` already uses for the frontend fragment and columns — not a new flag.
- The docstring gains the same note the `IamUser.password` precedent carries, so a reader of the SDL
  learns why the field is nullable without reading the generator.

Alternative rejected: keep emitting `!` and let each project hand-patch. That is the status quo, it
has been paid three times, and it recurs on every regen — the definition of a defect this change
exists to close.

### D9 — Defect C: emit `@Format` **and** refuse `getRaw` on a masked aggregate; the refusal is the guarantee

The brief asked for one of the two. The answer is both, because they do different jobs and only one
of them is a guarantee.

- **`@Format` on the `getRaw` handler** is consistency, not protection. Every other read handler in
  the module carries `@Format(<Aggregate>FieldSchema)`; the `getRaw` one is the single exception, for
  no stated reason. Adding it costs nothing and removes an unexplained asymmetry.
- **`@Format` alone would be false confidence, so it cannot be the guarantee.** `formatRecord` masks a
  field only when the OUTPUT row key literally equals the `FieldSchema` entry's name
  (`if (!(field.name in result)) continue;`), and `getRaw` takes caller-supplied SQL. `SELECT token AS
  t` walks straight past the decorator. This is the same alias-oracle class that
  `masked-property-query-guard` closed for the Query DSL by rejecting the reference, and it cannot be
  closed the same way for raw SQL: the generator does not parse the caller's SQL, and it never will.
- **The refusal is therefore the guarantee.** An aggregate that declares a `secret` or `password`
  property and does not exclude `getRaw` fails generation, before any file is written, naming the
  aggregate, the offending property, and the remedy (`excludedOperations: [getRaw]`, or drop the
  masked declaration). It sits beside the existing pre-emission guards in the back handler, which
  already have the fail-fast precedent.

Cost, measured rather than assumed: **zero breakage in this repository.** All four masked-property
aggregates already list `getRaw` under `excludedOperations` — `blueprint/iam/user.aurora.yaml:122`,
`blueprint/o-auth/application.aurora.yaml:122`, `blueprint/o-auth/access-token.aurora.yaml:100`,
`blueprint/o-auth/refresh-token.aurora.yaml:80`. It is breaking for an external YAML in that state, so
it goes in the same `CHANGELOG.md` BREAKING entry as the collision guard of D4.

Alternative rejected: refuse only the masked PROPERTY inside `getRaw` (strip the column). The
generator cannot strip a column from SQL it did not write. Refusing the operation is the only
decidable rule.

### D10 — Defect D: the registry upsert lives beside the Drizzle one, in the generator

`registerBcInDrizzleAggregation` (`code-writer.ts:1319`, called at `:402`) already solves this exact
problem for `auroraDrizzleSchema`: import the bounded context's barrel if absent, upsert its entry
into the aggregation object, save. `auroraFieldSchemas` has the same shape, the same location
(`backend/src/@config/drizzle/`), the same import discipline (module barrel, per HR-BARRELS-002/003)
and the same recorded placement rationale. The fix is a sibling method, not a new mechanism —
*declarative before indirection*: extend the construct that already does this job.

Why the generator and not the application: the app cannot know a module exists until it is generated,
and the only thing that knows is the run that generated it. Leaving the registration to a human is
precisely what fails open today, and the CI contract test that catches it does not travel to a
scaffolded project (`scripts/contracts/` is excluded from every scaffold template).

Boundary, so nobody widens this: the upsert registers the aggregates of the generated bounded
context. It does **not** prune, reorder or repair entries that are already there, and it does not
touch what the packager shipped into the scaffold — that is declined item **I**, with its own home in
`scripts/packager/`. Saying "D fixes the scaffold too" would be false; it makes the registry
self-maintaining going forward, and the scaffold's initial state stays broken until I is done.

### D11 — Defect E: report, do not abort — the generator cannot know what a hand-maintained surface declares

When a file the run emits imports a type from `@api/graphql` whose sole declaring artifact this run
excluded via `excludedFiles`, there are two candidate behaviours and only one is safe.

Aborting is wrong. `excludedFiles` on an SDL means "I maintain this file myself" — and
`o-auth/credential` is the living proof: it excludes
`src/@api/o-auth/credential/graphql/o-auth-credential.graphql` and hand-declares
`OAuthCreateCredentialInput` in it, so the import DOES resolve. An abort would refuse to generate a
module that is correct. The generator cannot read the hand-maintained replacement and must not
pretend it can.

Skipping the import is worse: the emitted file then fails to compile for a different reason, further
from the cause.

So the behaviour is: **emit the import as today, and REPORT it** — module, excluded artifact,
importing file, imported type — as a declared-surface obligation the consumer now owns. Always
visible in the closing summary, per-occurrence under `--verbose`, mirroring the visibility decision
of D3. This turns a silent unresolvable import into a named contract the human can honour or
challenge, which is the "and does so silently" half of the change's root.

### D12 — Defect F: the target's declared type decides, and only two flags move

`relationTargetInfoByName` already resolves, per relation, the target aggregate's `displayField`
entry from the target schema — the same lookup that produces `accessorFn` and the dot-path `id`. The
declared type of that entry is therefore already in hand; no new schema vocabulary, no second schema
load, no `aurora-2.0.json` change.

The rule: a relation column whose resolved `displayField` is **not** a text-shaped type
(`varchar`, `text`, `char`, and the masked-on-read text clones) is emitted **without** `searchable`
and **without** `filterable`. Everything else about the column is unchanged — it is still emitted,
still labelled, still `sortable` where it is today, still `exportable`. The failure being closed is
narrow (`iLike` against a non-text column) and the fix must be equally narrow; dropping the column
would remove a working display for a filtering bug.

`id`/`uuid` is the case that reproduced (`refreshToken.id`, Postgres `42883`), and it is the common
one: a `displayField` falls back to the target's `id` whenever the natural label is unavailable —
exactly what happened when `mask-oauth-token-columns` moved `refresh-token`'s `front.displayField`
off the masked `token`. Numeric and date targets are the same class and are covered by the same
predicate.

The embedded-i18n branch is unaffected: its search column is a derived text column
(`<prop>SearchText`), which is text by construction.

### D13 — Defect G: `saveLockFiles` merges; "tracked and not rendered" is the entry it must keep

`saveLockFiles` writes `result.lockFiles` as the entire `files` array, and only `writeFile` pushes to
it. Anything the run did not render therefore disappears — and `handleExistingFile` reads a missing
entry as "unmodified", so the NEXT regen overwrites the file with no `.origin` and no warning. The
protection is silently uninstalled by the very run that was supposed to maintain it.

The fix is merge semantics, defined precisely so it does not become a leak:

- An entry whose path the run **rendered** is replaced by the new integrity. Unchanged behaviour.
- An entry whose path the run **did not render**, and which was present in the lock it loaded, is
  **preserved verbatim**. Both measured causes fall here: a path excluded by `excludedOperations`
  (`file-manager.ts` `continue`s before `writeFile`) and a bounded-context file only ever patched by
  the `CodeWriter` (`addSeedPermissions` never pushes).
- An entry whose file no longer exists on disk is dropped. This is the one case where forgetting is
  correct, and it keeps the lock from growing forever after a rename or a deletion.

Rejected alternative: have every `CodeWriter` patcher push its own lock entry. It fixes sub-case (b)
and not sub-case (a), and it would make the lock claim template ownership of a file the templates do
not render — a false claim that would then produce misleading `.origin` proposals. Merging at the
persistence seam is one change at one place with no new ownership claim.

Relation to defect 1: 1 makes the `CodeWriter`'s writes visible and opt-out-able; G makes the lock
itself survive a run that legitimately wrote nothing. They meet in the `o-auth.seed.ts` case and are
independent everywhere else, which is why they carry separate requirements.

### D14 — Test strategy for the absorbed defects

Runner as corrected above (`pnpm cli:test` / `pnpm test` inside `packages/cli`; mocha). Every fix is
test-first, and every test carries its complementary case so it cannot pass by vacuity:

| Defect | Test shape | Complementary case (guards against vacuity) |
| --- | --- | --- |
| A | render the form component for a schema with a `boolean` property; assert the emitted source PARSES | a schema without a boolean property still emits a parsing file |
| B | emit the SDL for an aggregate with a non-nullable `secret`; assert the OUTPUT field has no `!` | the same property in the `Create*Input` still carries `!`; a non-masked non-nullable field still carries `!` |
| C | generation for an aggregate with a masked property and no `getRaw` exclusion aborts, naming aggregate/property/remedy | the same aggregate WITH the exclusion generates; a non-masked aggregate emits `getRaw` **with** `@Format` |
| D | generating a module upserts its bounded context into `auroraFieldSchemas` | a second run is idempotent (no duplicate import, no duplicate entry) |
| E | a run whose `excludedFiles` removes the declaring artifact reports the import | a run without that exclusion reports nothing |
| F | a relation column over a `uuid` `displayField` emits neither flag | a relation column over a `varchar` `displayField` emits both |
| G | a lock entry for a path excluded by `excludedOperations` survives the run | an entry whose file was deleted from disk is dropped |

The mutation gate of task 14.1 applies to these too: removing each fix must break its own test. A test
that still passes is a finding, not a pass.

## Amendment (2026-09-03) — Open Question 1 is CLOSED

Open Question 1 above (should the `o-auth` admin views expose the token?) was **answered by the user
on 2026-09-02 and is closed**: option **(a)**, the author's recommendation, was taken and shipped by
`openspec/changes/archive/2026-09-02-mask-oauth-token-columns`, which changed `token` to
`type: secret` with `maxLength: 2048` in both YAMLs, moved `refresh-token`'s `front.displayField` off
the masked property, migrated both columns to `varchar(2048)` and removed the recurring hand-written
`# SECURITY` trim. The question is recorded here as closed rather than deleted, because three of the
defects this amendment absorbs (B, C and F) exist as consequences of that decision landing.

Open Question 2 (`safeCodeWriterRun` swallowing patcher errors) remains open and is still out of
scope.
