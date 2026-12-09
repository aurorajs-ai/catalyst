# Proposal

## Why

The help-center assistant knows which screen a manual section documents (`screen`, `route`) but not
how the user reaches it: asked «¿cómo creo una cuenta de servicio?» it answers «en Cuentas» instead of
«Plataforma > IAM > Cuentas». The only navigation paths today are hand-written lines in the chapters
(«Abre **Accounts** en el menú **IAM**», `blueprint/iam/manual/es/account.md:11`), and they have already
drifted from the menu: the Spanish sidebar shows «Cuentas» (`frontend/public/i18n/navigation/es.json:4`).

## What Changes

- The manual compile (`scripts/manual/compile.ts`) keeps, for every navigation item, its translation
  key, its parent chain and its sidebar group, and resolves them per language through the frontend
  translation files into a navigation path (group label included, e.g. `["Plataforma", "IAM", "Cuentas"]`).
- Every compiled section carries a `navPath` (`string[]`) in `manual.<lang>.json`: the path of its
  chapter's screen, extended or replaced by the section's own `<!-- nav: ... -->` marker.
- New section marker `<!-- nav: <translation.key>[, <translation.key>...] -->`: in a chapter with a
  route it appends to the computed path (a tab of the screen); in a general chapter it declares the
  full path. Keys resolve per language at compile time; an unknown key fails the compile.
- The compile writes the path into the HTML of every chapter (start of its introduction) and in place
  of each `nav:` marker, so human readers see the same path the assistant gets.
- The ≈70 hand-written «Abre **…** en el menú **…**» / «Open **…** in the **…** menu» lines are
  removed from the bounded-context chapters, and the steps that began with them are rewritten.
- A new general chapter (`docs/manual/<lang>/01-navegacion.md`) describes the application shell, one
  section per control with its full `nav:` path: header (search, help, language, fullscreen, palette,
  theme) and profile menu (Account, User manual, Log out).
- The four hard-coded English tooltips of the site header (Language, Fullscreen / Exit fullscreen,
  Palette, Theme) and the three options of its theme menu (Light, Dark, System) become `navigation.*`
  translation keys in `es` and `en`.
- Backend: `ManualReadSection` exposes `navPath`; the message builder renders it as a `nav`
  attribute of each `<section>`; the fixed system prompt gains one instruction to state the
  navigation path when telling the user where to go (the prefix stays cacheable).
- The `nav:` marker is documented in the chapter template of `catalyst-user-manual`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `in-app-user-manual`: the compiled outputs carry a navigation path per section, the chapter HTML
  shows it, and a new requirement defines the `nav:` marker and its compile-time resolution.
- `user-manual-assistant`: each section sent to the model carries its navigation path, and the
  assistant states it when it tells the user where to go.
- `user-manual-authoring`: the chapters no longer hand-write menu paths (the compile writes them),
  and a general chapter describes the controls of the application shell.

## Processes affected

None. The change adds no screen and alters no path between screens; `tools.set-up-custom-field`
(the only process of `blueprint/tools/processes.yaml`) is untouched.

## Business rules affected

- BR-TOOLS-ASSISTANT-USAGE-003 — mantiene: the conversation window still carries only question and
  answer; the navigation path travels inside the sections of the current message.
- BR-TOOLS-ASSISTANT-USAGE-004 — mantiene: offered actions are unchanged; the path is descriptive text
  on sections the principal may already read, never a new action.
- BR-TOOLS-ASSISTANT-USAGE-006 — mantiene: the screen context is untouched; the path comes from the
  compiled manual, never from the client.

## Harness rules applicable

- HR-PORTS-001 COMPLY — `@app/tools` keeps reading the manual only through the `ManualSectionReader`
  port of `@aurora/modules/manual`; the port gains a field, no direct import of the catalog.
- HR-BARRELS-005 COMPLY — new imports go through the existing module barrels (`domain/index.js`).
- HR-BARRELS-002 COMPLY — no `@bridges` file is touched.
- HR-ACL-001 COMPLY — no `as unknown as` double cast is introduced in `@app` or `@aurora`.
- HR-FLOWS-001 COMPLY — the ask handler keeps its single composite flow; it only maps one more field.
- HR-CODEGEN-001 COMPLY — the navigation files (`*.navigation.ts`, `navigation-data.ts`) are read,
  not edited; `site-header.ts` is hand-written.
- HR-PERSISTENCE-001 COMPLY — no persistence delta is computed.
- HR-ARTIFACTS-001 COMPLY — `manual.<lang>.json` / `manual-index.<lang>.json` stay gitignored build
  outputs; the CLI template mirror keeps its drift gate (`cli-template-drift-check.yml`).

## Impact

- Tooling: `scripts/manual/compile.ts` and `compile.test.ts` (and their mirror under
  `packages/cli/src/templates/monorepo/scripts/manual/`), `ManualCompileRoots` gains the i18n root.
- Backend: `backend/src/@aurora/modules/manual/domain/{manual.types.ts,manual-section-reader.port.ts}`,
  `application/manual-catalog-section-reader.ts`; `backend/src/@app/tools/assistant-usage/`
  (model port section type, ask handler, `tools-assistant-build-model-messages.function.ts`), and the
  assistant contract questions. Mirrored into `packages/cli/src/templates/backend/`.
- Frontend: `layout/site-header.ts` (four tooltips, three theme options), `public/i18n/navigation/{es,en}.json`,
  `public/i18n/manual/{es,en}.json` (label of the rendered path). No GraphQL or component change for
  the manual reader.
- Content: every bounded-context chapter with a hand-written menu line (10 BCs, `es` and `en`),
  new general chapter in `docs/manual/{es,en}/`, `.claude/skills/catalyst-user-manual/SKILL.md`,
  `.claude/skills/REGISTRY.md` (regenerated).
- Operations: `pnpm manual:compile` must run again for the backend to see the new JSON.
- Post-archive: technical docs reviewed with `catalyst-docs-from-spec` (the change touches
  `scripts/` and `backend/src/@aurora/`), recorded in task T-441.
