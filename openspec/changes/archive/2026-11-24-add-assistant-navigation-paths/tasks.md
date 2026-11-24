# Tasks

TDD is active: every implementation task is preceded by its failing test. Runners:
compile `node --import tsx --test scripts/manual/compile.test.ts` (folder: `pnpm test:manual`);
backend `pnpm --filter aurora-back test src/@aurora/modules/manual/ src/@app/tools/`;
frontend `pnpm --filter aurora-front test --include src/app/domains/admin/layout/site-header.spec.ts`.

## 1. Compile: navigation paths, `nav:` marker and rendered path (design D1–D5)

- [x] 1.1 Update the fixture of `scripts/manual/compile.test.ts`: `translation` on every fixture
  navigation item, `i18nDir` in `roots`, and `frontend/public/i18n/{navigation,manual,alpha}/{es,en}.json`
  fixtures (group labels, item names, `manual.chapter.NavigationPath`, a tab key); update «reserves
  the intro id» to expect `intro` plus `intro-2`. Verify the suite fails only on the missing `i18nDir`
  / `navPath` behavior, not on fixture errors.
- [x] 1.2 Write failing tests for the chapter path: Spanish and English paths of a `navMain` item with
  its parent (`Plataforma > Alpha > Widgets`-style), a `projects` item starting with the projects
  label, a `navSecondary` item with no group name, a general section with `[]`, a missing translation
  failing with key and language, an item on a path without `translation` failing with its url, and an
  unrelated item with a missing translation NOT failing. Verify they fail.
- [x] 1.3 Implement D2 + D3 in `scripts/manual/compile.ts`: extend `NavigationEntry` (translation,
  parents, group), `NAVIGATION_GROUP_LABELS` (comment naming `app-sidebar.ts`), `i18nDir` in
  `ManualCompileRoots` and `isMain`, the cached translation resolver, and `navPath` on `ManualSection`.
  Verify 1.2 passes and `pnpm test:processes` still passes (`validate.ts` reads `url` only).
- [x] 1.4 Write failing tests for the marker: append in a routed chapter (only that section changes),
  full path in a general chapter, several comma-separated keys, unknown key failing with chapter, key
  and language, two markers in one section failing with chapter and section. Verify they fail.
- [x] 1.5 Implement D4 (`NAV_MARKER`, resolved per section after the H2 split). Verify 1.4 passes.
- [x] 1.6 Write failing tests for the rendered path: intro of a routed chapter starts with
  `<label>: <strong>A > B > C</strong>` in `html` and `label: A > B > C` in `text`; a routed
  chapter without intro text gets an `intro` section holding the path; the marker is replaced by the
  section's full path and never appears in `html`. Verify they fail.
- [x] 1.7 Implement D5 (mdast paragraph, label `manual.chapter.NavigationPath`) and add that key to
  `frontend/public/i18n/manual/es.json` («Dónde está») and `en.json` («Where to find it»). Verify 1.6
  passes, `pnpm test:manual` passes, and `pnpm manual:compile` succeeds on the repository with
  `navPath` `["Plataforma","IAM","Cuentas"]` on `iam.account.crear-una-cuenta` in
  `backend/src/assets/manual/manual.es.json`.
- [x] 1.8 Add one line about the `nav:` marker to `scripts/manual/README.md`, beside the video marker.
  Verify the README names the marker and its two meanings.

## 2. Backend: the path reaches the model (design D6)

- [x] 2.1 Write failing specs: `manual-catalog-section-reader.spec.ts` (searched and link-added sections
  carry their record's `navPath`), `tools-assistant-build-model-messages.function.spec.ts` (`nav="A > B
  > C"` after `route` when non-empty, absent when empty, the system prompt holds the navigation line and
  is identical for two inputs with different sections), and the ask handler spec (`navPath` reaches the
  model input). Verify they fail with the scoped backend runner.
- [x] 2.2 Add `navPath: string[]` to `ManualSectionRecord` (`manual.types.ts`) and `ManualReadSection`
  (`manual-section-reader.port.ts`), copy it in `ManualCatalogSectionReader.toRead` keeping its
  `@rule BR-TOOLS-ASSISTANT-USAGE-004` citation; add it to `ToolsAssistantModelSection`
  (`tools-assistant-model.port.ts`), map it in `tools-ask-assistant-assistant-usage.handler.ts`, render
  the attribute and the prompt line in `tools-assistant-build-model-messages.function.ts`. Verify 2.1
  passes and the adapter specs (`anthropic`, `openai-compatible`) still pass with the scoped runner.
- [x] 2.3 Add a `validate` row to `backend/test/assistant-contract/questions.es.json` for «¿Cómo creo
  una cuenta de servicio?» (route `/iam/account`, coverage `ANSWERED`, expected section
  `iam.account.crear-una-cuenta`). Verify the harness specs (`pnpm --filter aurora-back test
  test/assistant-contract/harness`) load the file without error.

## 3. Frontend: translated header controls (design D7)

- [x] 3.1 Write failing tests in `site-header.spec.ts`: the language, fullscreen (and exit fullscreen),
  palette and theme tooltips render `navigation.Language`, `navigation.Fullscreen`,
  `navigation.ExitFullscreen`, `navigation.Palette`, `navigation.Theme`, and the three options of the
  theme menu render `navigation.ThemeLight`, `navigation.ThemeDark`, `navigation.ThemeSystem`. Verify
  they fail with the scoped frontend runner.
- [x] 3.2 Add the eight keys to `frontend/public/i18n/navigation/es.json` (Idioma, Pantalla completa,
  Salir de pantalla completa, Paleta, Tema, Claro, Oscuro, Sistema) and `en.json` (Language,
  Fullscreen, Exit fullscreen, Palette, Theme, Light, Dark, System), and use them in `site-header.ts`
  through `*transloco` (tooltips, and the literal options at lines 248, 259 and 270). Verify 3.1
  passes and, with `pnpm dev`, the Spanish header shows «Idioma» on hover and the theme menu lists
  «Claro», «Oscuro», «Sistema».

- [x] 3.3 Write a failing test in `nav-user.spec.ts`: the profile menu item shows the tooltip
  `navigation.ProfileMenu` («Menú del perfil»), the trigger has no `aria-label`, and its text starts
  with the visible name and ends with an `sr-only` «Menú del perfil». Then add the key to `navigation/es.json` («Menú del
  perfil») and `en.json` («Profile menu») and bind it in `sidebar/nav-user.ts`. Verify it passes with
  the scoped frontend runner.

## 4. Manual content (design D7; `catalyst-user-manual`)

- [x] 4.1 Write `docs/manual/es/01-navegacion.md` and `docs/manual/en/01-navegacion.md`: intro about the
  sidebar groups, one H2 per control in header order (search, help, language, fullscreen, palette,
  theme) then profile menu (Account, User manual, Log out), each with its `nav:` marker; the palette
  section says it appears only when the installation offers it; the theme section names the options as
  the translated menu shows them («Claro», «Oscuro», «Sistema» in es; «Light», «Dark», «System» in en). Verify `pnpm manual:compile` passes
  and `general.01-navegacion.idioma` carries `navPath` `["Idioma"]` in `manual.es.json`.
- [x] 4.1b Prefix the three profile menu markers of `01-navegacion.md` (es and en) with
  `navigation.ProfileMenu`. Verify `pnpm manual:compile` passes and `general.01-navegacion.cerrar-sesion`
  carries `navPath` `["Menú del perfil","Cerrar sesión"]` in `manual.es.json`; regenerate the CLI
  mirror.
- [x] 4.2 Remove the hand-written menu lines from the `tools` chapters (es and en) and rewrite the steps
  that began with them, following `catalyst-user-manual`. Verify `grep -rn "en el menú \*\*\|in the \*\*.*menu" blueprint/tools/manual` returns nothing and `pnpm manual:compile` passes.
- [x] 4.3 Do the same in the chapters of `automation`, `business-partner-portal`, `dashboard`, `hub`,
  `iam`, `northwind`, `queue-manager`, `reporting` (including «Abre **Reportes** en el menú lateral») and
  `sap-integration`; add `<!-- nav: business-partner-portal.legal-entity.Contacts -->` to the contacts
  section of `legal-entity.md` (es, en). Verify `grep -rnE "Abre \*\*.*en el menú|Open \*\*.* menu" blueprint/*/manual`
  returns nothing, `pnpm manual:compile` passes, and the contacts section carries
  `["Proyectos","Portal de Partners","Maestros","Sociedades","Contactos"]`.
- [x] 4.4 Review the `tools` manual with `catalyst-user-manual` («Keeping a chapter current») and
  record the outcome (`sin cambios | actualizado <chapters>`) on T-441's manual criterion.

## 5. Authoring convention (design D7)

- [x] 5.1 Document the `nav:` marker in the chapter template of `.claude/skills/catalyst-user-manual/SKILL.md`:
  what belongs (a tab or a shell control the tree cannot know, as translation keys) and what does not
  (the screen's own menu path, literal text, a key without scope), and that a chapter never writes its
  menu path. Verify the template section names the marker and both lists.
- [x] 5.2 Run `catalyst-update-skill-registry` to regenerate `.claude/skills/REGISTRY.md`. Verify the
  registry diff reflects the edited skill and nothing else drifts.

## 6. Mirror and catalog reviews

- [x] 6.1 Regenerate the CLI template mirror with `node scripts/packager/publish.mjs`. Verify `git status`
  lists the mirrored compile, backend, frontend, i18n and `docs/manual` files, and `pnpm test:packager`
  and `pnpm cli:test` pass.
- [x] 6.2 Run `/processes:check` and `/business-rules:check` over the branch for `tools`. Verify and
  record both outcomes (`sin cambios | actualizados <ids>`) on T-441's process-and-rules criterion.

## 7. Verification

- [x] 7.1 AC4 with the real model: `pnpm manual:compile`, then `pnpm test:assistant-contract` (from
  `backend/`, key in a separate terminal per the contract README). The results file never carries the
  answer text, so the answer is read in the worktree app (`pnpm dev`), asked from a screen other than
  Cuentas: verify it states `Plataforma > IAM > Cuentas` with the steps, and record that excerpt as
  evidence on T-441.
- [x] 7.2 SPEC CONFORMITY: in FRESH context, a read-only verifier walks every requirement and scenario
  of the three delta specs and classifies each as implemented, partial or missing with file:line and
  the covering test. Verify no partial or missing item remains (gaps go back to their group first).
- [x] 7.3 FINAL verification: `judgment-day` (two blind judges, orchestrator-verified findings, one
  scoped re-judge) plus `/code-review high` because the diff touches `packages/`, in FRESH context.
  Verify every confirmed finding is fixed and the scoped runners of groups 1–3, `pnpm test:manual`,
  `pnpm test:processes` and `pnpm manual:compile` pass.

## Workflow follow-up

- After archive, document the change with `catalyst-docs-from-spec` (it touches `scripts/` and
  `backend/src/@aurora/`) and record the docs pull request number on T-441.
- No `/business-rules:promote`: the proposal declares only `mantiene`.
