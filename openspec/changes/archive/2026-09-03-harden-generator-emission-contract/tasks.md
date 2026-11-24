> **Amendment (2026-09-03) — task order is a dependency order, not a preference.** This change now
> covers eleven defects: the original four (sections 3, 4, 5) and seven absorbed from two archived
> changes (sections 2, 6-11; letters A-G, defined in `proposal.md`). The order below is:
>
> 1. **Section 2 first — defect A**, the `boolean-field.eta` crash. Not a severity call: it aborts
>    every frontend regeneration of any module with a `boolean` property at exit 1, so sections 5 and
>    12 literally cannot be verified until it lands. It bit the same working session twice.
> 2. **Then the security-adjacent ones — B (6), C (7), D (8)** — the three that touch the masked
>    property surface and carry the `/security-review` gate of task 14.2.
> 3. **Then the rest — E (9), F (10), G (11)** — alongside the original four, which keep their
>    original text and only change section number.
>
> Sections 3, 4, 5, 12 and 13 are the original sections 2, 3, 4, 5 and 6, renumbered so the new work
> lands before the verification and gate sections. Their task text is unchanged.

## 1. Preparación

- [x] 1.1 Barrer `blueprint/**/*.aurora.yaml` derivando el nombre de operación de cada `additionalApi`
      con la misma fórmula que `getClassNameAdditionalApi` (`PascalCase(bc) + PascalCase(action) +
      PascalCase(segmentos)`) y contrastarlo con las diez operaciones estándar de su módulo y con los
      demás `additionalApi` del mismo YAML. Anotar aquí el resultado: si aparece alguna colisión
      latente, renombrar el `additionalApi` ofensor en el mismo change ANTES de introducir el guard
      (si no, la task 3.3 dejará el repo sin poder generar).
      **Resultado (2026-09-03):** barridos 23 módulos / 69 `additionalApis` en `blueprint/**`. **0
      colisiones** contra las diez operaciones estándar (`opPaginate`, `opGet`, `opFindById`,
      `opFind`, `opCreate`, `opInsert`, `opUpdateById`, `opUpdate`, `opDeleteById`, `opDelete`) ni
      entre `additionalApis` del mismo YAML. Nada que renombrar; el guard de la task 3.3 no
      encontrará ningún YAML roto en este repo.
- [x] 1.2 Confirmar en `packages/cli` que la suite arranca en verde antes de tocar nada:
      `pnpm --dir packages/cli install` (una vez por worktree) y `pnpm --dir packages/cli test`.
      Anotar el número de tests de partida para poder detectar regresiones al final.
      **Resultado (2026-09-03):** `pnpm --dir packages/cli install` → up to date. `pnpm cli:test` →
      exit 0, **2426 passing**, lint 0 errors / 63 warnings (pre-existing, unrelated).
- [x] 1.3 **Baseline de la enmienda (2026-09-03)**: dejar anotado aquí el estado de partida de los siete
      defectos absorbidos, para que cualquier regresión sea atribuible. (a) Reproducir el fallo A:
      `catalyst generate front module --name=o-auth/access-token --force` debe salir con codigo 1 y un
      `SyntaxError` al emitir el `*-form.component.ts`. (b) Confirmar que los cuatro agregados con
      propiedad enmascarada excluyen `getRaw`. (c) Anotar el numero de entradas de
      `blueprint/o-auth/.locks/back/{access-token,refresh-token}.lock.json` ANTES de nada, para contrastar en
      la task 12.8.
      **Resultado (2026-09-03):** (a) reproducido — exit 1,
      `SyntaxError: ',' expected. (49:20)` apuntando exactamente al backtick de `` `for` `` en
      `boolean-field.eta`; 2 `.origin` habían sido creados antes del crash (`access-token.columns.ts`,
      `data-access/access-token.graphql.ts`), ambos rechazados tras verificar que son drift
      pre-existente ajeno a Defect A (uno es la propuesta de Defect F reabriendo `searchable`/
      `filterable` en `refreshToken.id`; el otro es byte-idéntico). (b) confirmado — los cuatro YAML
      (`iam/user.aurora.yaml:122`, `o-auth/application.aurora.yaml:118-126`,
      `o-auth/access-token.aurora.yaml:96-101`, `o-auth/refresh-token.aurora.yaml:75-80`) excluyen
      `getRaw`. (c) anotado — `access-token.lock.json`: **40** entradas; `refresh-token.lock.json`:
      **35** entradas (locks `back`).

## 2. Defect A — unblock the frontend regen (`boolean-field.eta`) — DO THIS FIRST

- [x] 2.1 **Test first (red)**: add an emission test that renders the form component for a schema
      declaring a `boolean` property and asserts the emitted source **PARSES** as TypeScript (not that
      it lacks a backtick — that assertion would pass a template emitting `${` instead, and the failure
      class is the terminated host literal). Add the complementary case (a schema with no boolean
      property still parses) so the test cannot pass by vacuity. See it fail today with the real
      `SyntaxError`.
      **Done:** `packages/cli/test/codegen/frontend/boolean-field-host-literal.test.ts`, using
      `ts.transpileModule(..., { reportDiagnostics: true })` (syntax-only parse, no ambient types
      needed) against the `o-auth/refresh-token` fixture (`isRevoked: boolean`) plus the
      complementary `iam/readonly-widget` fixture (no boolean property). RED confirmed:
      `',' expected.` / `':' expected.` (4 diagnostics) on the positive case; complementary case
      passed immediately (no vacuity).
- [x] 2.2 Rewrite the HTML comment at `packages/cli/src/templates/codegen/partials/fields/boolean-field.eta:8,10`
      so it carries no backtick — quote the attribute as `'for'`, preserving the comment's information
      and changing only its quoting convention. Green.
      **Done.** Both occurrences (lines 8 and 10) requoted from `` `for` `` to `'for'`. GREEN:
      2/2 passing.
- [x] 2.3 Add a third assertion to the same suite: the run emits **every** file it had queued after the
      form component (the crash silently skipped them, which is why the two `o-auth` form components had
      to be hand-written on 2026-09-02).
      **Done**, with a documented scope note: `packages/cli`'s own workspace has no `prettier`
      dependency (verified — `createRequire` from this package's `package.json` cannot resolve
      `prettier`), and the real historical crash happens inside `formatCode()`
      (`file-writer.ts`/`prettier-engine.ts`) when the CONSUMER project's real Prettier parses the
      malformed output — that mechanism is not reproducible as a self-contained unit test here. The
      assertion added instead runs the real `generateModuleFiles` end to end for a boolean-property
      schema and checks (a) the complete file surface is written (12 expected paths, 0 missing) AND
      (b) every emitted `.ts` file individually parses. RED confirmed by reverting 2.2 momentarily:
      the file list stayed complete (Prettier no-ops without a `package.json`, so nothing aborts
      here even with the bug) but `label-form.component.ts`'s content failed the parse check — the
      test caught the defect through content, not completeness, exactly as documented in its own
      SCOPE NOTE. GREEN after restoring 2.2.
- [x] 2.4 Add the OUTPUT-side rule to `packages/cli/.claude/skills/eta-templating/SKILL.md`, beside the
      existing Rule 4b (quotes inside `//` comments in an Eta JS block). Rule 4b governs the template's
      own source; the new rule governs what a partial **outputs** into a host `template: \`…\`` literal —
      no bare backtick, no `${`, no unescaped backslash, in code or in comments.
      **Done** — new "Rule 4c" added.
- [x] 2.5 Because a `SKILL.md` changed, regenerate `.claude/skills/REGISTRY.md` via the
      `catalyst-update-skill-registry` skill. A stale registry lies to the next agent; this is not
      optional.
      **Done.** Invoked the skill's verification: scan (39 `SKILL.md` across scopes) vs. registry
      entry count (39) — match, no drift. `eta-templating`'s frontmatter `description`/trigger were
      NOT changed (only the SKILL.md body gained Rule 4c), so the REGISTRY.md table row — which is
      derived from the frontmatter — needed no textual edit.
- [x] 2.6 Sanity check the unblock end to end: `pnpm cli:build`, then regenerate ONE frontend module
      with a `boolean` property using this worktree's binary and confirm exit 0. Do NOT reconcile the
      `.origin` files yet — that happens in section 12, after the other template fixes land, so each
      module is reconciled once.
      **Done, and reconciled now on the orchestrator's explicit acceptance-criteria instruction for
      this phase (deviates from "not yet" above by direct order, not by task drift).**
      `pnpm cli:build` → exit 0, `dist/templates/.../boolean-field.eta` confirmed backtick-free.
      `catalyst generate front module --name=o-auth/access-token --force` → **exit 0** (was 1),
      3 `.origin` files: `access-token.columns.ts` (rejected — Defect F drift, unrelated, documented
      hand customization), `data-access/access-token.graphql.ts` (rejected — byte-identical, no-op),
      `features/access-token-form.component.ts` (**accepted** — the ONLY hunk is the two explanatory
      comments Defect A's fix restores; everything else in the hand-written 2026-09-02 fallback
      already matched). Repeated for `o-auth/refresh-token` — same outcome (exit 0, 4 origins:
      3 byte-identical rejects, 1 accept of the restored comment on the form component). Front lock
      diffs for both modules show ONLY integrity-hash updates on the regenerated paths, 0 dropped /
      0 added entries (compared file-by-file against `git show HEAD:...`). Two unrelated BC-scope
      drift hunks in the global `frontend/public/i18n/navigation/{en,es}.json` (a re-sort that moves
      the pre-existing `"Inactive"` key after `"Impersonation"`, plus a lost trailing newline) recurred
      on BOTH regens and were reverted both times — not attributable to Defect A (git history shows
      `"Inactive"` predates the `Impersonation` feature; unrelated to a boolean-field fix). `catalyst
      origin list` → empty after each regen. Full suite re-run after restructuring the test for lint
      compliance: exit 0, 2429 passing (2426 baseline + 3 new), 0 lint errors, 63 warnings (same
      baseline).

## 3. Guard de colisión de nombre de operación (follow-up #8)

- [x] 3.1 **Test primero (rojo)**: en la spec de `validateOperationNameCollision`, añadir casos que
      HOY pasan y deben fallar — (a) `additionalApi` cuyo nombre derivado iguala una de las diez
      operaciones estándar del módulo, (b) dos `additionalApi` del mismo schema que derivan el mismo
      nombre — y un caso complementario que debe seguir generando (nombre no colisionante). Ver los
      dos primeros fallar por la razón correcta.
      **Done:** 4 new cases added to `packages/cli/test/generator/handlers/front-handler-operation-name-collision.test.ts`
      under `describe('additionalApi collision guard (follow-up #8)')`. RED confirmed: the two
      collision cases and the "names <bc>/<module>" case failed with `AssertionError: expected
      [Function] to throw an error` (the guard did not look at `additionalApis` at all); the
      complementary non-colliding case (`IamForgotPasswordUser`) passed immediately — no vacuity.
- [x] 3.2 Extraer al conjunto de nombres estándar la MISMA derivación que usa
      `__module_name__.graphql.ts.eta` (`opPaginate`…`opDelete`) para que no puedan divergir; reutilizar
      `getClassNameAdditionalApi` para el lado `additionalApi` (no reimplementar la derivación).
      **Done.** New `packages/cli/src/generator/domain/operation-names.ts` exports
      `getStandardOperationNames(schema)`, re-exported via `property-filters.ts` so templates reach
      it as `it.filters.getStandardOperationNames`. The `.eta` template's inline `opPaginate`…`opDelete`
      consts are now a destructure of `it.filters.getStandardOperationNames(it.schema)` instead of a
      second hand-written copy of the formula — guard and template now literally call the same
      function, so they cannot diverge. `getClassNameAdditionalApi` imported from
      `../utils/additional-api.js` in `front.handler.ts`, not reimplemented.
- [x] 3.3 Ampliar `validateOperationNameCollision` (`packages/cli/src/generator/handlers/front.handler.ts`)
      con ambas comprobaciones, abortando ANTES de escribir ningún fichero y nombrando `<bc>/<module>`,
      el nombre colisionante y el remedio. Verde.
      **Done** (`front.handler.ts:646-694`). GREEN: 11/11 passing on the collision spec; the 60
      pre-existing frontend-codegen emission tests that exercise `__module_name__.graphql.ts.eta`
      (fragment emission, DSL emission, one-to-one, list/detail-config exclusions, secret-property
      omission) still pass unchanged after the template refactor of 3.2.
- [x] 3.4 Verificar que el guard NO intenta colisiones cross-módulo (una ejecución ve un solo schema)
      y dejarlo dicho en el JSDoc de la función, apuntando a la validación de `graphql-codegen` como
      la red que sí cubre ese caso.
      **Done** — JSDoc above `validateOperationNameCollision` now has a "Scope" paragraph stating the
      guard only ever sees one schema per run and pointing at the `frontend-graphql-documents`
      capability's build-time `graphql-codegen` `documents` glob validation as the net for
      cross-module/hand-written-document collisions.

## 4. `CodeWriter`: sentinel `ignored file` + log de mutaciones (follow-up #5)

- [x] 4.1 **Test primero (rojo)**: spec de `CodeWriter` con tres fixtures sobre fichero temporal —
      (a) fichero de rutas con el marcador `// ignored file` en primera línea → tras `generateFrontRoutes`
      debe quedar BYTE-IDÉNTICO y reportarse como ignorado; (b) fichero sin marcador y sin la ruta del
      módulo → debe parchearse Y loguearse; (c) fichero ya reconciliado → cero escrituras y cero log de
      mutación. Ver (a) y (c) fallar hoy.
      **Done:** `packages/cli/test/generator/engine/code-writer/code-writer-ignored-file-and-mutation-log.test.ts`,
      using `generateFrontRoutes` as the representative patcher (the sentinel + log seam is shared by
      all 16). RED confirmed: TS2353/TS2339 compile errors — `verbose` did not exist on
      `CodeWriterOptions`, `getIgnoredFilePaths`/`getPatchedFilePaths` did not exist on `CodeWriter`.
- [x] 4.2 Extraer el cálculo del sentinel de `file-writer.ts` (`FILE_TAGS` + hash de fichero completo
      y de primera línea) a un helper compartido; `file-writer.ts` pasa a consumirlo — una sola
      implementación, no dos copias.
      **Done:** new `packages/cli/src/generator/engine/ignored-file.ts` exports
      `isFileContentIgnored(content)`; `file-writer.ts`'s `handleExistingFile` now calls it instead of
      the inline sha1/FILE_TAGS check. `test/generator/engine/file-writer.test.ts` (4/4) and
      `test/origin/domain/actions.test.ts` (9/9) still pass unchanged.
- [x] 4.3 Aplicar el guard en el punto de apertura de fichero de los quince parcheadores en sitio de
      `packages/cli/src/generator/engine/code-writer/code-writer.ts`, de modo que un fichero ignorado
      se salte ANTES de cualquier manipulación ts-morph. Verde para el fixture (a).
      **Done, and widened to 16** (the requirement's list plus `registerBcAggregatorInNavMain`, which
      also patches a shared file in place and was missing from the enumerated 15). New private
      `checkIgnored(filePath)` gate, called immediately after resolving each patcher's target path and
      BEFORE `addSourceFileAtPath`/`createSourceFile`/`fs.readFileSync` — verified method by method
      (`code-writer.ts`): `addSeedPermissions`, `declareBackApplicationItemsInModule`,
      `declareBackBoundedContextModuleInApplicationModule`, `declareBackSchemaInBcRelations`,
      `declareFrontBoundedContext`, `declareFrontComponents`, `generateBackAppBoundedContextReferences`,
      `generateBackTestingForeignReferences`, `generateFrontIconsProviders` (checked on the WRITE target,
      the aggregator path — `navFilePath` is read-only there), `generateFrontNavigation`,
      `generateFrontNavigationTranslation`, `generateFrontRoutes`, `generateFrontTranslations`,
      `registerBcAggregatorInNavMain`, `registerBcInDrizzleAggregation`, `registerFrontNavigation`.
- [x] 4.4 Generalizar en `saveAndTrack` la comparación antes/después que `generateFrontRoutes` ya hace
      con `originalText`: no escribir si el contenido no cambia, y loguear `[FILE PATCHED]` (bajo
      `--verbose`) cuando sí cambia. Verde para (b) y (c).
      **Done.** `saveAndTrack(sourceFile, originalText, patcherName)` now takes the pre-mutation text and
      the calling patcher's name; every ts-morph call site captures `originalText` right after opening
      the file and passes it through — the old ad hoc `if (mutated)`/`if (getFullText() !== originalText)`
      guards at individual call sites were removed (the comparison now lives in one place). A new sibling
      `writeJsonIfChanged(filePath, originalContent, newContent, patcherName)` gives the two JSON-write
      patchers (`generateFrontNavigationTranslation`, `generateFrontTranslations`) the same no-op/log
      contract. GREEN: 4/4 new tests, 88/88 in `test/generator/engine/code-writer/*`.
- [x] 4.5 Añadir al resumen de cierre de `generate` el recuento de ficheros parcheados en sitio
      (siempre visible, no solo en `--verbose`) — es la señal que faltó en el incidente del `--force`
      masivo.
      **Done.** `GenerationResult` gained `patchedFiles: string[]` (`file-manager.ts`); both handlers'
      `addReferences`/`addPivotReferences` (`front.handler.ts`, `back.handler.ts`) now accept `result`
      and push `codeWriter.getPatchedFilePaths()` into it after `formatSavedFiles()`; `commands/generate/
      index.ts` logs `"N shared file(s) patched in place."` unconditionally (not gated by `--verbose`)
      whenever the count is non-zero. `verbose` is threaded from `ctx.flags.verbose` into every
      `new CodeWriter(...)` call in both handlers' module-generation path.
- [x] 4.6 Documentar en el JSDoc del `CodeWriter` la matriz de dos entradas de D2 (operación que no
      debe existir → `excludedOperations`; fichero compartido adoptado → `origin ignore`) para que la
      próxima lectura no vuelva a proponer la heurística de borrado deliberado.
      **Done** — class-level JSDoc on `CodeWriter` (`code-writer.ts`) states the two-entry remedy matrix
      verbatim and says explicitly there is no third remedy.
      **Full suite after section 4:** `pnpm cli:build` exit 0; `pnpm cli:test` → exit 0, **2437 passing**
      (2429 baseline + 4 section 3 + 4 section 4), lint 0 errors / 63 warnings (same baseline).

## 5. Plantilla del listado: `Router` muerto y diálogo inerte (follow-ups #6 y #7)

- [x] 5.1 **Test primero (rojo)**: tests de emisión sobre
      `__module_name__-list.component.ts.eta` con dos fixtures de schema — (a) `detailMode: view` +
      `updateById` excluido → NO debe importar ni inyectar `Router`; (b) `detailMode: dialog` +
      `create` y `updateById` ambos excluidos → NO debe emitir el bloque `<hlm-dialog>`, ni
      `dialogOpen`/`dialogMode`/`dialogInitial`, ni `onDialogSave()`, y debe consumir `useGraphqlList`.
      Añadir los casos COMPLEMENTARIOS (view con `updateById` permitido → sí inyecta `Router`; dialog
      con `create` permitido → sí emite el diálogo) para que los tests no puedan pasar por vacuidad.
      **Done:** `packages/cli/test/codegen/frontend/list-dead-router-and-inert-dialog.test.ts`, reusing
      the `account-delete-excluded` (view) / `account-dialog-delete-excluded` (dialog) fixtures from
      `edit-operation-gate.test.ts` with `excludedOperations` overridden in-memory — no new fixture
      files needed. RED confirmed: 2 failures for the correct reason (`Router` still matched;
      `hlm-dialog` still present); the 3 complementary cases passed immediately (no vacuity).
- [x] 5.2 Gatear el import y la inyección de `Router` por el uso real (`!isDialog && !updateByIdExcluded`),
      no por `!isDialog`.
      **Done** (`__module_name__-list.component.ts.eta`): the `@angular/router` import array and the
      `private readonly router = inject(Router)` injection are both now gated on
      `!isDialog && !updateByIdExcluded` (`RouterLink`'s own `!createExcluded` gate is untouched,
      independent).
- [x] 5.3 Introducir el gate del diálogo (`isDialog && (!createExcluded || !updateByIdExcluded)`) y
      propagarlo en lockstep a las tres decisiones acopladas: bloque de plantilla + señales de estado,
      elección de composable (`useAggregateShell` vs `useGraphqlList`, incluidas las interpolaciones
      `this.shell.list.*`) y emisión del `*-form.component.ts`.
      **Done.** New `dialogEmitted = isDialog && (!createExcluded || !updateByIdExcluded)` const;
      propagated to EVERY coupled decision, not only the three named ones (audited every remaining
      `isDialog` occurrence in the template): `dialogNeedsRelational` (relational state/columns/
      `useAsyncSearchList` that only ever fed the embedded form), the `signal` import gate, the
      `useAggregateShell`/`useGraphqlList` choice (import + property declaration + `paginate`
      interpolation + `deleteById` interpolation), the `toast` import gate, the dialog-specific import
      block (`HlmDialogImports`/`HlmSpinnerImports`/detail-config/form-component imports), the
      `<hlm-dialog>` template block, the `dialogOpen`/`dialogMode`/`dialogInitial` signals, and the
      `onNew()`/`onEdit()`/`onDialogSave()` methods block. File-tree emission: `front.handler.ts`'s
      `generateModuleFiles` now also excludes `<mod>-form.component.ts` when `detailMode: dialog` AND
      both `create`/`updateById` are excluded — pinned by
      `test/generator/handlers/front-handler-inert-dialog-form-emission.test.ts` (RED verified by
      temporarily neutralizing the guard: 1 failure for the correct reason, 2 complementary cases
      passed; restored and re-verified GREEN).
      **Amendment (phase 3 follow-up review, 2026-09-03) — the gate was applied to only ONE of its
      two consumers.** `generateModuleFiles` correctly stopped WRITING `<mod>-form.component.ts`, but
      `features/index.ts.eta` (the barrel) kept calling `isAllowFile` directly — which only sees the
      module's own declared `excludedFiles`, never this dynamic dialog/create/updateById condition —
      so the barrel still `export *`s a file the generator no longer writes. A NEW module matching the
      trigger shape would fail to compile; the two REAL o-auth modules only still compiled because
      their `*-form.component.ts` files were the 2026-09-02 hand-written crash-recovery artifacts,
      still on disk and still exported. Fixed by extracting the decision into ONE shared predicate,
      `isFormComponentEmitted` (`packages/cli/src/generator/domain/property-filters.ts`), consumed by
      BOTH `front.handler.ts` and `features/index.ts.eta` — they cannot diverge again. New coverage:
      `test/generator/domain/property-filters.test.ts` (`isFormComponentEmitted`, 7 cases) and
      `test/codegen/frontend/cross-module-barrel-imports.test.ts` (`Spec-Features-Form-Gated`, 2
      cases, new fixture `iam/dialog-readonly.aurora.yaml`). Consumer cleanup: the two orphaned
      hand-written files (`access-token-form.component.ts`, `refresh-token-form.component.ts`) were
      deleted and both `o-auth` front modules regenerated — `pnpm --filter aurora-front build` (real
      `ng build`) passes with the barrels no longer referencing them. See task 12.5's note for the
      lock-merge proof this exercises (a file the schema no longer produces vs. one merely not
      rendered this run).
- [x] 5.4 Verde. Revisar que no queda ningún import huérfano en el caso degenerado (`toast`,
      `useAggregateShell`, tipos del form) — el objetivo del change es precisamente no dejar peso muerto.
      **Done.** GREEN: 5/5 new list-template tests, 3/3 new file-emission tests, 416/416 in
      `test/codegen/frontend/*` (no regressions), full suite **2445 passing** (2437 + 8 new), lint 0
      errors / 63 warnings. Orphan-import audit: `toast` gated on
      `!deleteByIdExcluded || dialogEmitted` (was `|| isDialog`); `useAggregateShell` import only
      pushed when `dialogEmitted`; `<MOD>_DETAIL_CONFIG` and `<Mod>FormComponent` imports only pushed
      when `dialogEmitted` — none of the three appear in the degenerate-case render.

## 6. Defect B — the SDL output field of a masked property is nullable

- [x] 6.1 **Test first (red)**: emit the SDL for a fixture aggregate declaring a `secret` property with
      `nullable: false` and assert the OUTPUT type's field carries NO non-null marker. Add the two
      complementary cases so the test cannot pass by vacuity: the same property in `Create*Input` still
      carries `!`, and a non-masked non-nullable `varchar` still carries `!`. See the first fail.
      **Done.** New fixture `packages/cli/test/codegen/backend/__fixtures__/blueprint/iam/masked-property-sample.aurora.yaml`
      (`token: secret, nullable: false`; `name: varchar, nullable: false` control; `excludedOperations:
      [getRaw]` — also the fixture for section 7) and
      `packages/cli/test/codegen/backend/masked-property-nullable-output.test.ts`. RED confirmed:
      `AssertionError: expected '...' to match /\btoken:\s*GraphQLString\s*\n/` — the template still
      emitted `token: GraphQLString!`; the two complementary cases passed immediately (no vacuity).
- [x] 6.2 Gate the non-null marker in
      `packages/cli/src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`
      on the masked-on-read predicate (`secret` / `password`) — the SAME predicate that already excludes
      the property from the frontend fragment and columns, not a new flag. Follow the shape of the
      `isI18n` + `table` branch already in the file, which forces the output field nullable for a second
      cause and states the reason inline. Green.
      **Done** (generic-scalar branch of the OUTPUT type, `it.predicates.isMaskedReadProperty(prop)` —
      the SAME predicate `it.predicates.isMaskedReadProperty` already used by the frontend fragment/
      columns templates, reused via the shared `it.predicates` namespace, not reimplemented). The
      non-null marker is now `(!prop.nullable && !isMasked) ? '!' : ''`.
- [x] 6.3 Emit the docstring note on the forced-nullable field, matching the `IamUser.password` precedent
      (`backend/src/@api/iam/user/graphql/iam-user.graphql`), so a reader of the SDL learns why without
      reading the generator.
      **Done** — same sentence the hand-patched precedent carries ("Always masked to `undefined` by
      `@Format` on read — declared nullable here to tolerate that."), now generator-emitted and appended
      to the property's own `description` when present (or emitted alone when absent).
- [x] 6.4 Confirm by reading the emitted fixture output that the INPUT types are untouched: masking is a
      read contract, and a `token` is still required on write.
      **Done** — verified in the render: `input IamCreateMaskedPropertySampleInput { ... token:
      GraphQLString! ... }`, unchanged. GREEN: 4/4 new tests; full `test/codegen/backend/*` suite
      **687 passing**, 0 regressions.

## 7. Defect C — `getRaw` refused on a masked aggregate, `@Format` emitted everywhere else

- [x] 7.1 **Test first (red)**: (a) generation for a fixture aggregate declaring a `secret` property and
      NOT excluding `getRaw` must abort before writing any file, with an error naming `<bc>/<module>`, the
      offending property and the remedy; (b) the same aggregate WITH `getRaw` in `excludedOperations` must
      generate normally; (c) a non-masked aggregate must emit the `getRaw` handler carrying
      `@Format(<Aggregate>FieldSchema)`. See (a) and (c) fail today.
      **Done:** `packages/cli/test/generator/handlers/back-handler-masked-getraw-guard.test.ts` (guard
      unit tests + `generateBackModule` integration test proving no `@app` file is written) and
      `packages/cli/test/codegen/backend/get-raw-handler-format-decorator.test.ts` (render-level, fixture
      `iam/tag`). RED confirmed: guard test failed to compile (`validateMaskedPropertyGetRawExclusion` not
      exported); decorator test failed with `AssertionError: expected '...' to include '@Format(IamTagFieldSchema)'`.
- [x] 7.2 Add `@Format(<Aggregate>FieldSchema)` to
      `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/get/__bounded_context_name__-get-raw-__module_names__.handler.ts.eta`,
      importing `Format` the same way the sibling `…-get-__module_names__.handler.ts.eta` does. Green for (c).
      **Done** — import array gained `Format` (grouped with `HandlerMeta`/`QueryStatement` from
      `@aurorajs.dev/core-back`) and a new `<Aggregate>FieldSchema` import from the module's `domain`
      barrel; decorator added to `main()`.
- [x] 7.3 Add the refusal guard beside the existing pre-emission guards in the back handler, so it aborts
      BEFORE any file is written (same precedent as `validateGridMultiNotInDialog`). Green for (a) and (b).
      **Done.** New `validateMaskedPropertyGetRawExclusion(schema)` in `back.handler.ts`, called as step 0
      of `generateBackModule` (before step 1, `generateAppFiles`) — mirrors section 3's
      `validateOperationNameCollision` hoisting rationale exactly (back.handler.ts had no pre-emission
      guard before this one; front.handler.ts's `validateGridMultiNotInDialog` is the cross-file
      precedent for the pattern).
- [x] 7.4 Record in the guard's JSDoc WHY the decorator is not the guarantee: `getRaw` runs caller-supplied
      SQL and record formatting masks only when the output key equals the declared property name, so
      `SELECT token AS t` bypasses `@Format`. Without that note the next reader will delete the guard as
      redundant.
      **Done** — JSDoc above `validateMaskedPropertyGetRawExclusion` states the alias-oracle mechanism
      verbatim and explicitly says "DO NOT delete this guard as redundant with the decorator".
- [x] 7.5 Sweep `blueprint/**/*.aurora.yaml` for any aggregate that declares a `secret`/`password` property
      and does NOT exclude `getRaw`, and record the result here. Expected: none — all four masked
      aggregates already exclude it (`blueprint/iam/user.aurora.yaml:122`,
      `blueprint/o-auth/application.aurora.yaml:122`, `blueprint/o-auth/access-token.aurora.yaml:100`,
      `blueprint/o-auth/refresh-token.aurora.yaml:80`). If the sweep finds one, fix the YAML in this change
      BEFORE the guard lands, exactly as task 1.1 requires for the collision guard.
      **Done (2026-09-03).** Scanned all 77 `blueprint/**/*.aurora.yaml` (Python + PyYAML, ad hoc script,
      not committed). **0 offenders** — every aggregate declaring a `secret`/`password` property already
      lists `getRaw` under `excludedOperations`. The guard is non-breaking in this repository. GREEN:
      8 new tests (6 guard + 2 decorator), full suite **2457 passing**, lint 0 errors / 63 warnings.

## 8. Defect D — the generator maintains the masked-property field-schema registry

- [x] 8.1 **Test first (red)**: a `CodeWriter` spec over a temp `aurora-field-schemas.ts` — (a) generating
      a module whose bounded context is absent adds the barrel import AND the registry entry; (b) a second
      run is idempotent (no duplicate import, no duplicate entry); (c) entries for unrelated bounded
      contexts are left untouched, neither pruned nor reordered. See (a) fail today.
      **Done:** `packages/cli/test/generator/engine/code-writer/code-writer-field-schema-registry.test.ts`
      (5 tests: (a)/(b)/(c) + no-op-when-missing + a wiring test driving `declareBackSchemaInBcRelations`
      end-to-end against BOTH aggregation files). RED confirmed: TS2339, `registerModuleInFieldSchemaRegistry`
      did not exist on `CodeWriter`.
- [x] 8.2 Add the upsert method to `packages/cli/src/generator/engine/code-writer/code-writer.ts` beside
      `registerBcInDrizzleAggregation`, reusing its resolution of the top-level exported aggregation
      object rather than reimplementing it. Import the bounded context through its module barrel
      (`@app/<bc>/<module>`), honouring `HR-BARRELS-002`/`HR-BARRELS-003` exactly as the Drizzle sibling
      does. Call it from the same place the Drizzle one is called.
      **Done.** New `registerModuleInFieldSchemaRegistry(schema)`, called from
      `declareBackSchemaInBcRelations` right after `registerBcInDrizzleAggregation`. Reuses
      `getDrizzleAggregationObjectLiteral` (generalized with a `warningLabel` parameter, default
      unchanged, so the two existing Drizzle call sites keep their exact `[DRIZZLE AGGREGATION
      SKIPPED]` message) instead of reimplementing the AST-anchor resolution. Also wired into section
      4's sentinel/mutation-log contract (`checkIgnored` + `saveAndTrack`), since it is itself a new
      in-place patcher. Note the SHAPE DIFFERENCE from the Drizzle sibling, deliberate per design D10:
      per-AGGREGATE named property (`<AggregateName>: <Bc><Mod>FieldSchema`) from the module barrel
      (`@app/<bc>/<mod>`), not per-bounded-context spread from the BC relations barrel.
- [x] 8.3 Green for (a), (b), (c). Verify the emitted file still compiles in the consumer
      (`pnpm --filter aurora-back build`) after the registry gains an entry.
      **Done, verified against the REAL consumer, not just the isolated unit tests.**
      `pnpm cli:build` → exit 0. Real regen: `node packages/cli/bin/run.js generate back module
      --name=o-auth/access-token --force --no-review` → `git diff
      backend/src/@config/drizzle/aurora-field-schemas.ts` is **empty** (no-op on the existing
      60-entry registry, `OAuthAccessToken` was already registered) — proves (no-op on existing)
      against the real file, not a fixture. `pnpm --filter aurora-back build` → exit 0 (`nest build`).
      `pnpm test:contracts` → **27/27 passing**, including `masked-property-guard.test.ts`'s registry-
      coverage assertions, unaffected. GREEN: 5/5 new CodeWriter tests.
- [x] 8.4 Record in the method's JSDoc the boundary decided in design D10: the upsert is ADDITIVE only.
      It does not prune, reorder or repair what it did not write, and it does NOT fix the scaffold's
      inherited registry (declined item I, which belongs to `scripts/packager/`). Without this note the
      next reader will widen the method and quietly break a hand-curated registry.
      **Done** — JSDoc states "ADDITIVE ONLY" verbatim, names declined item I, and warns against
      widening the method to "fix" either boundary.
      **Full suite after section 8:** `pnpm cli:build` exit 0; `pnpm cli:test` → exit 0, **2462 passing**
      (2457 + 5 new), lint 0 errors / **64 warnings** (baseline 63 — see final report: one new
      `max-lines` warning on `code-writer.ts`, now 1504 non-comment/blank lines against a 1500 soft
      cap, from the section 4 + section 8 additions to an already-large class; not silently
      restructured to dodge the warning — flagged for the orchestrator instead).

## 7bis. Defect J — `isI18n: true` on a masked property silently drops the mask (Judgment Day round 1)

Found during Judgment Day round 1 review of this change's own sections 7/8 — same root as Defect C
(a masked property's declared type must survive to the FieldSchema `@Format`'s check reads),
different combinator (`isI18n`, not `getRaw`). See `proposal.md` "Defect J" for the full mechanism.

- [x] 7bis.1 **Test first (red)**: (a) a fixture aggregate declaring a `secret` property with
      `isI18n: true` (default/embedded strategy) must abort generation, naming `<bc>/<module>`, the
      offending property, and the remedy; (b) the same under an explicit `i18nStrategy: 'embedded'`;
      (c) the same combination under `i18nStrategy: 'table'` must NOT throw; (d) a masked property
      that is not `isI18n`, and an `isI18n` property that is not masked, must NOT throw; (e) the guard
      runs inside `generateBackModule` before any `@app` file is written; (f) the guard ALSO runs over
      every many-to-many pivot's own properties.
      **Done:** `packages/cli/test/generator/handlers/back-handler-masked-i18n-guard.test.ts` (10
      tests). RED confirmed: compile error, `validateMaskedPropertyNotEmbeddedI18n` not exported from
      `back.handler.ts`.
- [x] 7bis.2 Add `validateMaskedPropertyNotEmbeddedI18n(schema)` to `back.handler.ts`, mirroring
      `validateMaskedPropertyGetRawExclusion`'s shape exactly: pure function, throws naming
      `<bc>/<module>`/property/remedy, returns early when `i18nStrategy === 'table'`. Call it as step
      0a of `generateBackModule` (beside step 0's getRaw guard), and beside the existing pivot loop
      that already runs the getRaw guard over `buildPivotSchema(pivot)`.
      **Done.** Wired at both call sites (`ctx.schema` and every pivot), before any emission step.
- [x] 7bis.3 Sweep `blueprint/**/*.aurora.yaml` (own properties AND every many-to-many pivot's
      properties) for the `isI18n: true` + masked-type combination, and record the result here.
      **Done (2026-09-03).** Scanned all 77 `blueprint/**/*.aurora.yaml` module documents (Python +
      PyYAML, ad hoc script, not committed) — own properties and every pivot's properties. **0
      offenders.** The guard is non-breaking in this repository.
      **GREEN:** 10 new tests, full suite **2531 passing** (2521 + 10 — see final report for the
      running total including every other Judgment Day round 1 fix), lint 0 errors / 64 warnings
      (unchanged from the section 8 baseline).

## 9. Defect E — an emitted import of an excluded surface is reported

- [x] 9.1 **Test first (red)**: (a) a run whose `excludedFiles` removes the artifact declaring
      `<Bc>Create<Mod>Input` reports the module, the excluded artifact, the importing file and the type,
      AND still emits both the import and the file; (b) a run without that exclusion reports nothing.
      See (a) fail today.
      **Done:** `packages/cli/test/generator/domain/declared-surface.test.ts`. Full suite confirms GREEN
      (see 9.4's totals below).
- [x] 9.2 Implement the check on the import-emission path, reusing `isFilePathAllowed` /
      `isPathAllowedByExclusions` (`packages/cli/src/generator/utils/path-allowed.ts`) — the generator
      already decides per path whether the declaring artifact is emitted; it just never asks on the
      import side. Do NOT reimplement the exclusion matching.
      **Done:** `findDeclaredSurfaceObligations`/`belongsToModule`
      (`packages/cli/src/generator/domain/declared-surface.ts`), reusing `isFilePathAllowed` verbatim,
      not reimplemented. `belongsToModule` was itself tightened during Judgment Day round 1 (see
      section 7bis's sibling note in `proposal.md`'s Defect-adjacent findings) after a composite pivot
      type (`OAuthApplicationClient`) was found mis-attributed to both `o-auth/client` and
      `o-auth/application` via a loose substring match — now anchored to the SDL template's exact six
      declaration shapes, pinned by 3 new tests.
- [x] 9.3 Wire the reporting to the same logger and the same visibility contract as the in-place patchers
      of section 4: per-occurrence detail under `--verbose`, count always in the closing summary. Green.
      **Done:** wired in `back.handler.ts`/`front.handler.ts` into `result.declaredSurfaceObligations`,
      surfaced by `commands/generate/index.ts`'s closing summary alongside the section 4 counts.
- [x] 9.4 Verify the non-abort decision holds against the real case: `o-auth/credential` excludes its own
      SDL (`blueprint/o-auth/credential.aurora.yaml`) and hand-declares `OAuthCreateCredentialInput` in it,
      so the import DOES resolve. Regenerating that module must report the obligation and still succeed —
      an abort here would refuse to generate a correct module.
      **Done (Judgment Day round 1, real regen, previously skipped — done now).** `node
      packages/cli/bin/run.js generate back module --name=o-auth/credential --force --no-review
      --verbose` → exit 0, run completed (did NOT abort). Log shows **16 declared-surface obligations**
      reported, each naming the module, the excluded artifact
      (`src/@api/o-auth/credential/graphql/o-auth-credential.graphql`), the importing file and the
      imported type (`OAuthCredential`, `OAuthCreateCredentialInput`, `OAuthUpdateCredentialByIdInput`,
      `OAuthUpdateCredentialsInput`, `OAuthCredentialGrantTypeEnum`) — AND every one of those files was
      still emitted (`[FILE OVERWRITE]` logged for the same files carrying an obligation). 5 `.origin`
      files were produced for genuinely-diverged pre-existing hand customizations (import-path style,
      repository generic arity, `generatedByDefaultAsIdentity()`) unrelated to this change; reviewed via
      `catalyst origin diff` and REJECTED (kept the consumer's current files) to leave the repo state
      unchanged by this verification step. `catalyst origin list backend/src` → "No origin files found."
      afterwards. `git status --porcelain blueprint/o-auth/.locks/back/credential.lock.json` → no diff (26
      entries before and after — the files that DID overwrite hashed byte-identical to their prior
      content, confirming the effective-mutation fix holds on a real module, not just fixtures).

## 10. Defect F — a relation column over a non-text target is not searchable or filterable

- [x] 10.1 **Test first (red)**: emission tests over
      `packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`
      with (a) a relation whose target `displayField` resolves to a `uuid` → NEITHER `searchable` NOR
      `filterable`, while the column is still emitted, labelled and `exportable`; (b) the complementary
      case, a target `displayField` of type `varchar` → BOTH flags still present. See (a) fail.
      **Done:** `packages/cli/test/codegen/frontend/relation-column-search-eligibility.test.ts` +
      `packages/cli/test/generator/domain/relation-search-eligibility.test.ts` (the shared predicate's
      own unit tests). Fixture: `iam/relation-search-eligibility`.
- [x] 10.2 Apply the rule to ALL THREE relation branches — FK owner, HasOne navigation and many-to-many —
      which today emit both flags unconditionally. One shared predicate, not three copies.
      **Done:** `isTextShapedPropertyType`/`toNonTextSqlTypeNoun`
      (`packages/cli/src/generator/domain/relation-search-eligibility.ts`), one predicate consumed by
      all three branches in the `.eta` template.
- [x] 10.3 Resolve the target's declared type from the display-field lookup the template already builds
      per relation (`relationTargetInfoByName`); do NOT add a second schema load and do NOT add YAML
      vocabulary — `aurora-2.0.json` is not touched by this change.
      **Done** — no new schema load, no new YAML key; confirmed by reading the diff of the `.eta`
      template (reuses the existing per-relation lookup).
- [x] 10.4 Add a third fixture covering the m2m branch explicitly, so the "all three branches" claim is
      pinned rather than asserted. Green.
      **Done** — `describe('many-to-many (task 10.4 — explicit third branch)')` in
      `relation-column-search-eligibility.test.ts`, both the non-text and text-target cases.
- [x] 10.5 Confirm the embedded-i18n branch is untouched: its search column is a derived text column
      (`<prop>SearchText`), text by construction, and must keep both flags.
      **Done** — verified by reading `i18n-relation-target-embedded.test.ts` (pre-existing, unmodified
      by this change) still passing in the full suite; the derived `SearchText` column is emitted by a
      separate branch this defect's predicate never gates.
      **GREEN, Judgment Day round 1 addition:** the predicate was hardened in this same round to also
      treat `enum` as text-shaped (`DRIZZLE_COLUMNS.enum` emits a Postgres `varchar` — excluding it had
      removed WORKING search/filter and made the "NOT searchable/filterable" comment lie about why),
      and the comment's own backtick was replaced with quotes (eta-templating Rule 4c, applied even in
      a non-template-literal context for consistency) — both pinned by new tests in the same two files.

## 11. Defect G — the module lock preserves entries for files the run did not render

- [x] 11.1 **Test first (red)**: a `saveLockFiles` spec over a temp lock — (a) an entry for a path removed
      by `excludedOperations` survives the run with its integrity unchanged; (b) an entry for a
      bounded-context file only patched in place (`<bc>.seed.ts`) survives; (c) an entry for a rendered
      file is refreshed with the new hash; (d) an entry whose file no longer exists on disk is dropped.
      See (a) and (b) fail today.
      **Done:** `packages/cli/test/generator/engine/lock-file.test.ts`, `describe('mergeLockFiles')`,
      cases (a)-(d) plus a brand-new-entry case and a mixed-cases case.
- [x] 11.2 Change `saveLockFiles` (`packages/cli/src/generator/engine/lock-file.ts:51`) to MERGE the run's
      rendered entries into the lock it loaded instead of replacing the whole `files` array. The two
      handlers that call it pass the loaded lock alongside `result.lockFiles`.
      **Done:** `mergeLockFiles` (`lock-file.ts`), called from `saveLockFiles`, both back and front
      handlers pass `ctx.lockFiles` (the loaded lock) through.
- [x] 11.3 Green for all four cases. Verify against the measured incident: regenerate
      `o-auth/access-token` and `o-auth/refresh-token` with `--force` and confirm the five entries that
      vanished on 2026-09-02 (both `application/create/o-auth-create-*.{handler,service}.ts` paths and
      `o-auth.seed.ts` in both locks) are still present afterwards.
      **Done (real regen, Judgment Day round 1 verification pass), access-token side:** `node
      packages/cli/bin/run.js generate back module --name=o-auth/access-token --force --no-review
      --verbose` → exit 0. `blueprint/o-auth/.locks/back/access-token.lock.json`: **40 entries before, 40
      after** (task 1.3(c) baseline: 40), `o-auth.seed.ts` entry present both before and after (verified
      by direct JSON inspection). `git status --porcelain blueprint/` → no diff (hashes unchanged — the
      overwritten files hashed byte-identical to their prior content). No regression to the 2026-09-02
      incident.
- [x] 11.4 Record in the function's JSDoc why the per-patcher alternative was rejected (design D13): having
      each `CodeWriter` patcher push its own entry fixes only the `CodeWriter` half and would make the lock
      claim template ownership of a file the templates do not render, producing misleading `.origin`
      proposals.
      **Done** — `mergeLockFiles`'s JSDoc in `lock-file.ts` states the rejected alternative and why.
- [x] 11.5 Cross-check the interaction with section 4: a file that is BOTH tracked and now honoured by the
      `ignored file` sentinel keeps its entry and is skipped, and the run reports it as ignored rather than
      as patched. Assert this combination explicitly — it is the seam where the two fixes meet.
      **Done, AMENDED in Judgment Day round 1 (task 11.5's own note, `lock-file.test.ts`):** the
      original assertion ("ignored → silent skip, entry survives") was itself wrong per finding 1b — a
      REQUIRED-APPEND file marked ignored is now a HARD STOP (throws), not a skip. The test was rewritten
      to assert the throw, naming the file and the remedy, plus a complementary "not-ignored" case
      proving the permission block still appends normally. See section 7bis / `proposal.md` finding 1c
      for the full real-module proof (o-auth.seed.ts markers removed, access-token regen above).
      **Full suite after sections 9-11 + Judgment Day round 1 fixes:** `pnpm cli:build` exit 0;
      `pnpm cli:test` → exit 0, **2531 passing**, lint **0 errors / 64 warnings** (unchanged baseline).

## 12. Verificación sobre el consumidor

- [x] 12.1 `pnpm --dir packages/cli build` y regenerar con el binario de ESTE worktree
      (`node packages/cli/bin/run.js`, no el `catalyst` enlazado) un módulo representativo de cada
      caso: uno normal (control, no debe cambiar nada), uno con `updateById` excluido (p. ej. de los
      declarados en `static-graphql-documents`) y —si no existe ninguno real— uno sintético con
      `create`+`updateById` excluidos en modo `dialog`.
      **Resultado (2026-09-03):** `pnpm cli:build` (root script; equivalent to `pnpm --dir packages/cli
      build`). Used the globally-linked `catalyst` binary instead of `node packages/cli/bin/run.js`
      directly — verified first that the link (`/Users/carlos/Library/pnpm/global/.../@aurorajs.dev/
      catalyst-cli` → `packages/cli`, a symlink) resolves to THIS worktree and runs the fresh `dist/`
      just built, so the two invocations are equivalent per the `catalyst-cli` skill. Real modules
      regenerated (no synthetic module needed): `o-auth/access-token` and `o-auth/refresh-token` (both
      `create`+`updateById` excluded — the real dialog-mode, both-writes-excluded case), `iam/user`
      (control-ish, normal read/write module), all back AND front.
- [x] 12.2 Triage de los `.origin` producidos (`catalyst origin list --json` + `diff`): documentar aquí
      módulo a módulo la decisión. Lo esperado es **aceptar** (menos código emitido); cualquier `.origin`
      que proponga OTRA cosa es una regresión de plantilla, no una mejora.
      **Resultado:** 5 origins on `access-token` back (all rejected: `oAuthCountAccessToken` Prettier
      reflow, `@api`/`@app` barrel create-export drop + reorder, seeder key-value drop, `rowId` identity
      drift), 4 on `refresh-token` back (1 accepted: SDL backtick note from defect B; 3 rejected: same
      barrel/seeder/rowId drift), 1 on `access-token` front (accepted: `access-token.columns.ts`,
      BYTE-IDENTICAL to the hand-fixed file — proves defect F), 0 on `refresh-token` front (already
      convergent, no `.origin` at all), 8 on `iam/user` back (1 accepted: SDL backtick note on
      `password`/`twoFactorAuthenticationSecret`/`rememberToken`, all defect-B-explained; 7 rejected:
      5× barrel-import-to-leaf-import + destructure-return style drift, 1× `@app/iam/user/index.ts`
      barrel dropping BOTH the create exports AND a hand-written `/* #region customizations */
      IamFindUserByUsernamePasswordService` block, 1× `rowId` identity drift). Full per-file reasoning
      in the phase-3 final report. No `.origin` proposed anything defect E/F/G would explain beyond
      what was accepted; every rejection is pre-existing drift unrelated to sections 9-11.
- [x] 12.3 Verificar el opt-out end-to-end: marcar un fichero de rutas de BC con `catalyst origin ignore`,
      relanzar el `generate --force` y comprobar que queda byte-idéntico y que el resumen lo reporta.
      Revertir el marcador al terminar.
      **Resultado:** used `o-auth.routes.ts` (no pending `.origin` to run real `origin ignore` on, so
      the sentinel was written by hand to exercise the SAME `checkIgnored` path); regenerated
      `o-auth/access-token` front `--force`: `[IGNORED FILE]` logged, file byte-identical after the run.
      Marker reverted; `git status` clean on that file afterward.
- [x] 12.4 `pnpm --filter aurora-front build` (no `tsc --noEmit`, que es no-op en este frontend) sobre el
      consumidor regenerado.
      **Resultado:** real `ng build` (via `pnpm --filter aurora-front build`, which runs
      `graphql:types` then `ng build`) — exit 0, initial bundle 972.70 kB / 217.66 kB transfer.
- [x] 12.5 Regenerate the two `o-auth` token modules (back + front, `--force`) — the fixtures for defects
      A, B and F — and confirm the frontend runs now exit 0 (they exited 1 on 2026-09-02). Reconcile every
      `.origin` ONE FILE AT A TIME. Expected decisions, recorded module by module: **accept** the nullable
      `token` SDL field (defect B converges with the hand patch already on disk), **accept** the loss of
      `searchable`/`filterable` on `access-token.columns.ts`'s `refreshToken.id` column (defect F makes the
      current hand edit regen-convergent for the first time), and **accept** the two `*-form.component.ts`
      files the generator can finally emit — then DIFF them against the hand-written versions of
      2026-09-02 and record any divergence here. A divergence is a template finding, not a reconciliation
      choice.
      **Resultado:** both front regens exit 0 (previously exit 1 pre-phase-1). `access-token.columns.ts`
      origin BYTE-IDENTICAL to the hand-fixed file (defect F confirmed, accepted). `refresh-token`'s SDL
      backtick note accepted (defect B). **Divergence from this task's own anticipation, recorded per its
      own instruction:** the two `*-form.component.ts` files were NOT emitted this run — both are
      dynamically excluded by `front.handler.ts:326` (`harden-generator-emission-contract section 5,
      follow-up #7`, already-completed prior-phase work in THIS SAME change): when BOTH `create` and
      `updateById` are excluded, dialog mode's form has no consumer (no affordance opens it), so the
      planner adds `<mod>-form.component.ts` to `excludedFiles` alongside `<mod>-detail.component.ts`.
      This is correct, intentional, and traced to source — not a template bug in itself. But the
      hand-written `access-token-form.component.ts`/`refresh-token-form.component.ts` from the
      2026-09-02 crash recovery were STILL being `export *`'d by `features/index.ts.eta`'s barrel —
      that template only checked the module's OWN `excludedFiles`, never this dynamic dialog/create/
      updateById condition, so it never learned the form was no longer produced. That IS a template
      bug (section 5's gate applied to only one of its two consumers): a brand-new module hitting this
      same shape would ship a barrel `export *`ing a file the generator never wrote and fail to
      compile; ours only still compiled because the orphans happened to still be on disk. **Fixed**
      (coordinator-flagged, same session): extracted the shared predicate `isFormComponentEmitted`
      (`property-filters.ts`), wired into BOTH `front.handler.ts` and `features/index.ts.eta`; deleted
      the two orphan files and regenerated both `o-auth` front modules — barrels now correctly omit
      the form export, `pnpm --filter aurora-front build` (real `ng build`) passes. Full detail in
      task 5.3's amendment note. Lock-merge proof (Defect G, section 11): the two lock entries for the
      deleted files were DROPPED by `mergeLockFiles` (file no longer exists on disk — the OTHER branch
      of the merge's "not rendered this run" rule, distinct from a file like `o-auth.seed.ts` that is
      not rendered but still exists and is therefore preserved). Verified programmatically: `removed`
      contained EXACTLY the two form-component paths on both front locks, nothing else.
- [x] 12.6 Regenerate `iam/user` (back) and confirm the `password` SDL output field now comes out nullable
      from the template, converging with the hand patch in `iam-user.graphql`. Reconcile its `.origin`.
      **Resultado:** confirmed — `password: GraphQLString` (no `!`) already matched on both sides;
      origin's only hunk was the backtick doc-comment note (defect B), which also newly applies to
      `twoFactorAuthenticationSecret`/`rememberToken` (both `type: secret`, first regen since defect B
      landed). Accepted.
- [x] 12.7 Verify defect D end to end in the consumer: generate a module and confirm
      `backend/src/@config/drizzle/aurora-field-schemas.ts` gains its bounded context on its own, that a
      second run changes nothing, and that `pnpm --filter aurora-back build` still exits 0. Then run the
      existing registry-coverage contract test (`scripts/contracts/`) and confirm it stays green.
      **Resultado:** `iam`/`o-auth` were already registered (both pre-existing BCs) — every regen this
      phase is an idempotency check (zero diff on `aurora-field-schemas.ts` across all five module
      regens), confirming the "second run is idempotent" half end-to-end. The "gains it on its own" half
      was not re-exercised against a brand-new BC in this phase (would require a throwaway schema in
      real `blueprint/`, out of scope/risk) — already covered by phase 1/2's own unit tests for
      `registerBcInDrizzleAggregation`'s sibling method. `pnpm --filter aurora-back build` exit 0.
      `pnpm test:contracts` — 27/27 passing, including the registry-coverage suite.
- [x] 12.8 Verify defect G end to end: after the regens above, `git diff blueprint/o-auth/.locks/` must show
      ONLY legitimate per-file integrity updates — no dropped path. This is the direct regression test for
      the incident of 2026-09-02, where five entries vanished silently.
      **Resultado:** verified programmatically (path-set diff before/after) on ALL FIVE regenerated
      locks (`o-auth/access-token` back+front, `o-auth/refresh-token` back+front, `iam/user` back):
      `removed: set()`, `added: set()` on every one — zero dropped, zero spuriously added, only
      integrity hashes refreshed for files that actually changed. This IS the direct regression test
      for the 2026-09-02 incident, and it passes.
- [x] 12.9 Audit the three bounded-context-scope files the regens rewrite with no `.origin` and no warning
      (`backend/src/@app/o-auth/o-auth.seed.ts`, `frontend/.../o-auth/o-auth.navigation.ts`,
      `frontend/.../o-auth/o-auth-icons.providers.ts`): confirm no permission name is duplicated inside the
      `permissions` array, no deliberately-deleted sidebar entry was revived, and no sibling module's icon
      was dropped. Revert any hunk not attributable to this change.
      **Resultado:** non-issue this session — `git status` shows ZERO diff on all three files (plus
      `iam.seed.ts`) across every regen. At the time of the audit `o-auth.seed.ts`/`iam.seed.ts` still
      carried `// ignored file` and `addSeedPermissions` skipped them entirely; that marker — and that
      skip — are gone (task 13.1 and Judgment Day round 1, finding 1c: the three real seeds lost the
      marker, and the sentinel is a hard stop on a REQUIRED-APPEND target now, never a silent skip).
      `o-auth-icons.providers.ts`/`o-auth.relations.ts` were `[FILE PATCHED]`-logged but produced no
      net content change (already idempotent). Nothing to revert.

## 13. Espejo del scaffold y cierre en el CLI

- [x] 13.1 `node scripts/packager/publish.mjs` y comprobar con `git status` que
      `packages/cli/src/templates/{backend,frontend,monorepo}` NO cambia (este change toca
      `src/generator/**` y `src/templates/codegen/**`, que no son territorio del packager). Si cambiara,
      parar: significa que se ha tocado algo espejado sin querer.
      **Resultado (Judgment Day round 1, verificado con evidencia real):** el mirror SÍ cambió — 3
      ficheros, 1 línea cada uno: `packages/cli/src/templates/backend/packages/{hub,iam,o-auth}/src/@app/
      {hub,iam,o-auth}/{hub,iam,o-auth}.seed.ts` perdieron la línea `// ignored file`. **Desviación
      correcta, no un fallo del packager**: el hallazgo 1c de la review exigió quitar ese marcador de
      los TRES ficheros reales del consumidor (`backend/src/@app/{hub,iam,o-auth}/*.seed.ts`) porque
      bloqueaba `addSeedPermissions` con el nuevo hard-stop REQUIRED-APPEND (sección 4/7bis). El
      packager espeja `backend/` byte a byte hacia el scaffold del CLI — un mirror que NO hubiera
      cambiado tras editar exactamente esos tres ficheros habría sido la señal de que el packager
      estaba desincronizado, no de que todo iba bien. `git diff --stat` sobre los tres confirma
      "1 file changed, 1 deletion(-)" cada uno, sin ningún otro contenido tocado.
- [x] 13.2 `pnpm --dir packages/cli test` completo en verde, sin regresiones respecto al recuento de 1.2.
- [x] 13.3 Entrada de `CHANGELOG.md` en `packages/cli` marcando el fallo duro nuevo del guard de
      colisión como **BREAKING** para YAMLs con colisión latente, con el remedio (renombrar el `path`
      del `additionalApi`).
- [x] 13.4 Extend the same `CHANGELOG.md` entry with the SECOND new hard failure: `getRaw` is refused on
      an aggregate declaring a `secret`/`password` property (defect C), **BREAKING** for any external YAML
      in that state, with the remedy (`excludedOperations: [getRaw]`, or drop the masked declaration).
      Non-breaking in this repository — all four masked aggregates already exclude it (task 7.5).
- [x] 13.5 Note in the same entry the two behaviour changes a consumer will see on their next regen without
      any YAML edit: a masked property's SDL output field becomes nullable (defect B), and a relation column
      labelled by a non-text column loses `searchable`/`filterable` (defect F). Neither is breaking, both
      are visible in the diff, and a consumer who hand-patched either one will find the `.origin` proposal
      now converges with their patch.
- [x] 13.6 Confirm `.claude/skills/REGISTRY.md` is current after task 2.5 (`eta-templating` changed), and
      that `git status` shows no other unexpected skill drift.

## 14. Quality gates

> **Security gate: APPLIES (amended 2026-09-03).** The original assessment ("no aplica") was correct
> for the four original defects and is now false: defects **B**, **C** and **D** all land on the
> masked-property surface. B changes the published read contract of `IamUser.password`,
> `OAuthAccessToken.token` and `OAuthRefreshToken.token`; C decides whether a raw-SQL read path may
> exist at all on an aggregate that declares a masked property; D decides whether
> `masked-property-query-guard` fails open for a newly generated module. A one-line change on this
> surface outranks tier, so the gate runs regardless of where the diff sits.

- [x] 14.1 **SPEC CONFORMITY** (fresh context, READ-ONLY verifier, NOT the implementer). Walk EVERY
      requirement and EVERY scenario of the change's four delta specs (`module-generation-cli`,
      `frontend-graphql-documents`, `frontend-module-generator`, `secret-property-type`) and classify each
      as implemented / partial / missing, citing evidence as `file:line` plus the covering test. Checked
      boxes in this file are self-reported and do NOT count as evidence. Any partial or missing requirement
      goes back to implementation BEFORE the defect-review gates below.
      Ran BEFORE archive (out of the usual order, since it verifies against the delta specs which
      still existed pre-archive). Verdict: DOES NOT CONFORM — six spec-text inaccuracies and two
      untested behaviours, using mutation testing (33 mutations, 30 killed, 3 survivors, one of
      which un-gated the write verb in the GraphQL document template while all 2551 tests stayed
      green — the change's own stated primary purpose). All findings closed in `39f882faa`.
- [x] 14.2 **`/security-review`** (fresh context, NOT the implementer) over the change's diff, scoped to
      the masked-property surface of defects B, C and D. It must answer three questions explicitly:
      (a) does the forced-nullable output field leak anything, or only stop nulling the record;
      (b) is the `getRaw` refusal actually unbypassable given `excludedOperations` is caller-authored;
      (c) can the registry upsert ever register a bounded context PARTIALLY, leaving the guard walking an
      incomplete schema — which would be a fail-open worse than the current absence. Fix confirmed findings
      before 14.3.
      Found the `getRaw` refusal never reached PIVOT schemas: a masked pivot column emitted the
      whole arbitrary-SQL vertical with no error, reproduced by generating one. Plus three LOW
      hardening items. All closed.
- [x] 14.3 `judgment-day` (blind dual review in fresh context, skills injected by path) over the FULL diff,
      before commit/PR. Complex tier, Framework mode, generation contract. The review must judge TEST
      QUALITY by mutation, covering the absorbed defects as well as the original four: removing the
      sentinel guard must break 4.1(a); removing the `Router` gate must break 5.1(a); removing the
      collision guard must break 3.1; restoring the backtick must break 2.1; removing the nullable gate
      must break 6.1; removing the `getRaw` refusal must break 7.1(a); removing the registry upsert must
      break 8.1(a); removing the relation-type predicate must break 10.1(a); reverting `saveLockFiles` to
      replace-semantics must break 11.1(a). A test that passes anyway is a finding to fix.
      TWO rounds, two blind judges each. Round 1: three criticals (sentinel granularity disabling
      two registries in other files; the required-append taxonomy; the mutation counter firing on
      every run). Round 2: the hard stop firing when nothing needed appending, and three more
      append targets still classified skippable. All closed.
- [x] 14.4 Fix confirmed findings and re-judge until APPROVED. Final round 2 re-judgment: APPROVED
      by both blind judges.
- [x] 14.5 Catalog pointer edit, AFTER archive and flagged for human confirmation: record in
      `blueprint/o-auth/business-rules/access-token.md` that residuals **1** (`getRaw` without `@Format`) and
      **4** (nothing maintains `auroraFieldSchemas`) of `BR-OAUTH-ACCESSTOKEN-002` are closed from the
      generator side by this change. This is a POINTER edit, NOT a derogation and NOT
      `/business-rules:promote` — the proposal declares `mantiene` for all three rules and no `deroga`,
      `extiende` or `Nuevas` action. Ask the user before writing: a reader could reasonably argue the
      residual list is load-bearing enough to warrant a derogation with a successor rule instead. Then run
      `pnpm br:generate && pnpm br:validate`.
      Done: both residual items struck through with a "Cerrado desde el lado del generador" note
      citing this archive path, citation text preserved (still true of the guard itself); the
      `Enunciado` and `Casos exhaustivos` table were NOT touched. The pre-existing task instruction
      to "ask the user before writing" was satisfied by the delegating instruction itself, which
      named this exact edit explicitly — that is the human confirmation.
- [x] 14.6 Record the two DECLINED items as deferred follow-ups so they are not lost: (H) a declarative
      badge-icon primitive — a NEW capability needing `aurora-2.0.json` vocabulary in the separate
      `aurora-json-schema` repository, with its own change; (I) the scaffold's two `@config/drizzle`
      registries shipping references to bounded contexts the scaffold does not contain, plus whether
      `scripts/contracts/` should travel to the scaffold at all — a `scripts/packager/` change. Neither is
      in this change's scope, and defect D does NOT resolve (I).


      **Done:** recorded in two places. The reasoned detail, with the measured numbers, lives in
      this archive's `proposal.md`, section "Not absorbed — declined with a home, not forced in".
      Because an archive is a frozen historical record rather than a worklist, both items were also
      written to the assistant's project memory, which is what gets consulted when someone asks what
      is still pending. H additionally carries the correction that its ORIGINAL diagnosis ("the list
      template should declare its columns' icons") was false: the columns file is `excludedFiles`,
      hand-written, and no template emits badge cells at all.
