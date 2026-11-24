## Context

See proposal.md for the motivation. The facts that shape the approach:

- Packages already ship a sidecar beside their template trees: `installPackageBusinessRules`
  (`packages/cli/src/generator/handlers/add-package.handler.ts:41`) copies
  `templates/backend/business-rules/<bc>` into `blueprint/<bc>/business-rules/`. The manual follows the
  same shape.
- `backend/src/@aurora/modules/` and `frontend/src/@aurora/modules/` are scaffold code that every
  project receives (`health`, `lang`, `theme`…). `packages/core-back` and `packages/core-front` are
  not touched by this change.
- The page header is markup emitted by the `.eta` templates (`templates/codegen/partials/form/`), not
  a shared component. A help action and `data-tour` targets therefore come from the generator.
- The application version already exists: `pnpm release` (`scripts/bump-version.ts`) bumps the three
  `package.json`, commits and tags `vX.Y.Z`; the sidebar shows it (`app-sidebar.ts:110`).
- Tasks cite their PRD in the `documentation` field (for example T-169); milestones do not cite
  documents. A task merges through a `task/T-nn` branch, and the merge commit names it.
- `user.meta` is `jsonb`, and its YAML description already lists onboarding state as a use
  (`blueprint/iam/user.aurora.yaml:134`).
- Angular's sanitizer keeps `autoplay`, `muted`, `loop` and `src` on `<video>` but strips
  `playsinline` (`@angular/core` `_debug_node-chunk.mjs:3140`).

## Goals / Non-Goals

**Goals:**

- One Markdown source per screen and language feeds the reader, the search, the assistant and the
  authoring mechanism.
- The manual content reaches the browser only through the backend, so permissions apply to it.
- Every external engine or provider sits behind a port owned by the consumer.

**Non-Goals:**

- Moving `production-planning` and its PRD out of aurora-catalyst (deferred follow-up in the
  proposal).
- Semantic or hybrid search. It enters only if the record of failed searches shows real failures.
- A visual editor for the manual. Authors edit Markdown and review it in a pull request.
- Help actions and tour targets on hand-written screens. Each hand-written screen adds them where its
  owner wants them, with the same markup the generator emits.

## Decisions

### D1. The backend owns the compiled manual and serves it filtered by permission

The compile script writes `manual.<lang>.json` and `manual-index.<lang>.json` into
`backend/src/assets/manual/` (git-ignored), which `nest-cli.json`'s `assets/**/*` entry copies to
`dist`. A scaffold module `backend/src/@aurora/modules/manual/` loads them at boot and exposes three
read operations: the index, one chapter, and the search. Each operation drops the sections whose
`permission` the principal does not hold.

- Alternative: ship the JSON as a frontend asset. Rejected: any authenticated or anonymous client
  could read chapters of screens it cannot open, and the assistant would need a second copy anyway.
- Alternative: a database table. Rejected: the content is a build output of the version deployed; a
  table adds a migration and a sync step with no gain.

### D2. The compile script runs once, with unified and a sanitizer

`scripts/manual/compile.ts` uses `unified` with `remark-parse`, `remark-gfm`, `remark-frontmatter`,
`remark-rehype`, `rehype-sanitize` and `rehype-stringify` (all MIT). The sanitizer schema allows
`<video>` with `autoplay`, `muted`, `loop`, `playsinline` and `src`, and nothing executable. Section
ids derive from the file path and the heading slug, so they stay stable between builds. A file
without `route` in its frontmatter fails the build with its path. The script reads the navigation
tree statically with `ts-morph` (`frontend/src/app/domains/admin/navigation-data.ts` and the
`<bc>.navigation.ts` arrays it spreads), never by importing frontend code at runtime: the barrels it
imports from also pull Angular providers. The tree gives both the order and the permission of each
route; a route the tree does not have fails the build. General chapters in `docs/manual/<lang>/`
come first.

- Alternative: render Markdown in the browser. Rejected: it moves the sanitization to every client
  and duplicates it for the search and the assistant.

### D3. One trusted-HTML pipe in the frontend

The reader binds the section HTML through a single pipe that calls `bypassSecurityTrustHtml`. The
bypass is safe because the HTML was sanitized at build time (D2) and arrives only from the backend.
It is needed because Angular strips `playsinline`, and without it iOS opens the video full screen.
Reduced motion is handled in the reader: when `prefers-reduced-motion: reduce` matches, the reader
removes `autoplay` and pauses the videos after render.

### D4. Frontend reader and help panel live in the scaffold `@aurora/modules/manual`

`frontend/src/@aurora/modules/manual/` holds the `/manual` route (index, chapter, table of contents),
the help panel (`hlm-sheet`), the trusted-HTML pipe and a small data-access service for the three
backend operations. All layout goes through Spartan primitives. The detailed layout of the panel
(manual, search results and conversation together) is designed before phase 2; phase 1 ships the
panel with the chapter only.

The panel has two entries. The help action of a screen's page header opens it on that screen's
chapter. A global help action in the site header opens it with no chapter and the search box focused,
on any screen. Without the global entry, searching and asking would need the user to already know
which screen holds the answer, which defeats both. The search box and the assistant's conversation
live in the panel in both modes.

### D5. Search behind a port, Orama as the first adapter

The search handler depends on a `ManualSearchEngine` port (index sections, query with language). The
first adapter uses Orama 3.1.18 (Apache-2.0) with `@orama/stemmers` for the language of each
manual. The port lives in `@aurora/modules/manual`; the adapter is bound in
`@config/manual/manual.providers.ts`, following `catalyst-provider-composition` (HR-PORTS-001,
HR-ACL-001). MiniSearch 7.2.0 is the alternative if Orama's stemmer quality or size disappoints.

Failed searches (no result, or no click before the next search or the panel closes) are written as
one structured log line with a fixed event name, the query, the language and the time, and no user
identifier. The logs of the deployment already persist; a table would be built for a report nobody
has asked for yet (YAGNI). The click signal comes from the frontend through the same search
operation family.

### D6. Assistant: ids in, neutral port, key-value controls

The assistant operation takes `{ question, sectionIds }`. The handler resolves the ids against its
own compiled copy (D1), drops forbidden sections, and calls the `ManualAssistantModel` port
(`{ question, sections: { id, title, text }[] }` → `{ answer, citedSectionIds }`). One adapter per
provider lives under `@config/manual/`, and the installation binds one. The switch, the monthly cap
and the encrypted key are key-value entries, seeded at boot with `TOOLS_KEY_VALUE_SEEDER` and read
with `TOOLS_KEY_VALUE_CONFIG` through `@bridges/` (HR-BRIDGES-003). The monthly counter is a
key-value entry per month (`manual.assistant.usage.<YYYY-MM>`); a concurrent request can overshoot
the cap by a few calls, which is acceptable for a cost cap.

A shared contract suite (about 50 real questions with their expected cited sections) runs against
each adapter. It needs a key and spends money, so it runs on demand, not in CI.

### D7. Tour state: generic add/remove on a catalog of owner-writable `meta` lists

`iamAddMeMetaItems(key, items)` and `iamRemoveMeMetaItems(key, items)` resolve the account from the
principal (BR-IAM-ACCOUNT-009), read the user's `meta`, add or remove the items in the list under
`key`, and write the merged `meta` with its delta computed by `Obj.diffAtomic` (HR-PERSISTENCE-001).
`items` is one item or a list (GraphQL `JSON`). A constant catalog in `@app/iam/account/` declares
every owner-writable key: its item validator and an optional identity path (a dot path such as
`person.id`); without one, items compare by value. A key outside the catalog is refused, and one
invalid item refuses the whole request. Adding an existing identity keeps the stored item, so the
operation is idempotent. The first entry is `tours` (identifiers matching
`^[a-z0-9-]+(\.[a-z0-9-]+){1,3}$`, at most 120 characters, compared by value). After a write the
handler evicts the cached principal, because `iamMeAccount` returns it with `user.meta`. Each
operation has one handler (HR-FLOWS-001) and hand-written transports in `@api/iam/account/`. Both
operations return the resulting list, so the client never merges.

- Alternative: one narrow mutation per feature (`iamUpdateMeTourState`). Rejected: a second `meta`
  list (object items with add and remove) is already planned, and each feature would add its own
  handler and transports.
- Alternative: a generic `set(key, value)`. Rejected: the client would read, merge and send the whole
  list, so two devices lose each other's writes; add and remove run the merge on the server.
- Alternative: the identity path in each call. Rejected: two callers of one key with different paths
  would store duplicates with no error; the path is a property of the data, so the catalog holds it.
- Alternative: widen `IamUpdateMeUserInput` with `meta`. Rejected: the owner could then write any key
  of `meta`, including `managedBy`-style markers that other rules read.
- Alternative: `localStorage`. Rejected: the spec requires the state to follow the user across
  devices.

### D8. Tours with driver.js on `data-tour` targets, authored with the manual

driver.js 1.10.2 (MIT) runs the tours. Shepherd.js and Intro.js are AGPL-3.0 and are rejected. The
generator emits `data-tour="<bc>.<module>.<role>"` on header, help action, header main action, filter,
table and save action, through the `.eta` partials; existing files get them through `.origin`
reconciliation (HR-CODEGEN-001).

A tour is a file of the manual authoring channel, one per language:
`blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml`, named after the chapter of the screen, with
`steps: [{ target, title, text }]`. `target` is the full `data-tour` value; title and text are
written in the language of the folder. The compile attaches `tour: { id, steps }` to the chapter in
`manual-index.<lang>.json` (the tour id is the chapter id) and fails when a tour file has no chapter
of the same name or a step has a missing or unknown field. The manual GraphQL index exposes `tour`.
In the frontend, `ManualService.tourForRoute(route)` returns the tour of the chapter of the screen;
on navigation the runner registers it and starts it when the user has not seen it. The runner is
source-agnostic and reads and records seen tours through the generic `CurrentAccountService` meta
members. The help panel offers «replay the tour» when the screen has a tour. The `/manual:write`
sub-agents write the tour file beside the chapter.

- Alternative: a typed TypeScript constant beside each screen with i18n keys. Rejected: the reviewer
  does not see the text, and it drifts from the chapter without a failure (the same reason D12
  rejects i18n keys for video steps).
- Alternative: one steps vocabulary for tours and videos. Rejected: a tour highlights and explains,
  a video clicks and types; they share the channel, not the vocabulary.

### D9. Authoring: deterministic dossier, rules in a skill, sub-agents per module

- `scripts/manual/dossier.ts <bc> [vA..vB]` builds the dossier as JSON grouped by module. With a
  range, files come from `git diff --name-status vA vB -- <bc paths>`, rule changes from the same
  diff over `blueprint/<bc>/business-rules/` (state read from both sides), tasks from the merge commits
  of `task/T-nn` branches in `git log --merges vA..vB` filtered by the `bc:<bc>` label, and PRDs from
  those tasks' `documentation` field. Without a range, it lists the module sources and every task
  labelled `bc:<bc>`.
- The skill `catalyst-user-manual` (`.claude/skills/catalyst-user-manual/SKILL.md`) holds the
  content rules, the chapter template, the release-log format and the four stages. It points to
  `cognitive-doc-design` for structure.
- The commands `/manual:reconcile-prd`, `/manual:write`, `/manual:release` run the script, then one
  sub-agent per module with that module's dossier and the skill path. The orchestrator merges
  nothing; each sub-agent writes its own files, and a person reviews the pull request.
- Both the skill and the commands ship in the scaffold mirror; `REGISTRY.md` is regenerated with
  `catalyst-update-skill-registry`.

- Alternative: one skill that reads everything in one context. Rejected: a bounded context's PRD,
  tasks, rules and code do not fit one context with quality, and collecting the change set is
  mechanical work that a script does the same way every time.

### D10. Package sidecar for the manual

The packager copies `blueprint/<bc>/manual/` to `packages/cli/src/templates/backend/manual/<bc>/` for every
bounded context a catalog package installs, and `addPackage` gains a `manual` runner beside
`businessRules`, with the same skip/`--force` semantics. aurora-catalyst keeps no `releases.md`, so
the sidecar never carries one. The CLI template drift gate already compares the whole templates root
(HR-ARTIFACTS-001); its `paths:` filter adds `blueprint/*/manual/**`.

### D11. Test strategy

TDD on every hand-written piece, red before green:

- Scripts (`compile.ts`, `dossier.ts`): `node --import tsx --test "scripts/manual/**/*.test.ts"`,
  exposed as `pnpm test:manual`. Fixtures are small Markdown trees and a temporary git repository.
- Recording script (`record.ts`): the same runner covers the steps-file parser, the step-to-locator
  mapping and the marker resolution in `compile.ts`. The browser recording itself is verified by
  recording the pilot video and watching it, not by a unit test.
- Backend (`@aurora/modules/manual`, `iamAddMeMetaItems`, `iamRemoveMeMetaItems`): `pnpm --filter aurora-back test`, scoped
  to the file under test; one e2e per new operation for 401 and permission filtering.
- Frontend (reader, panel, pipe, tour runner): `pnpm --filter aurora-front test` with
  `--include` on the spec.
- CLI (packager sidecar, `catalyst add` manual runner, `.eta` output): `pnpm cli:test` and
  `pnpm test:packager`. The `.eta` change is tested at template level, never on regenerated files.

### D12. Videos: recorded from declared steps, served as static assets

A video is recorded by a script, never by hand, so that it can be recorded again when its screen
changes.

- **Declaration.** The chapter marks the video with `<!-- video: <slug> -->`. The steps live in
  `blueprint/<bc>/manual/<lang>/videos/<slug>.yaml`, one file per language, beside the chapter they
  illustrate: `route`, `setup` (run without recording) and `steps` (recorded). A step is `click`,
  `fill`, `select` or `expect`, and it finds its control by role and visible label (Playwright
  `getByRole`/`getByLabel`), the same words the chapter uses. The sub-agent that writes a chapter
  writes its steps files too.
- **Recording.** `pnpm manual:record <bc> [<lang>]` (`scripts/manual/record.ts`) builds the backend
  and the frontend once and starts the frontend. For each steps file it creates an empty database,
  starts the built backend against it on its own port (migrations and seeders at boot, including the
  bootstrap administrator), signs in and runs `setup` in a context without video, passes the session
  (`localStorage`, through `storageState`) to a context with `recordVideo`, opens `route`, runs
  `steps`, converts the WebM to MP4 H.264 with `ffmpeg` into `blueprint/<bc>/manual/media/<slug>.mp4`,
  and stops the backend. It never touches the shared database or the `pnpm dev` servers.
- **Delivery.** The compile script replaces each marker with
  `<video src="/manual/<bc>/<slug>.mp4" autoplay muted loop playsinline>` and copies the MP4 to
  `frontend/public/manual/<bc>/` (git-ignored); the Angular build publishes it with the other static
  files. The compile fails when a marker has no MP4 or a steps file has no marker. The MP4 files are
  versioned in git, and the package sidecar already carries the whole `blueprint/<bc>/manual/` folder to
  installed projects.
- **Stages.** `/manual:write` runs `manual:record` after the sub-agents and before the compile; a
  failed step goes back to the sub-agent of that module. `/manual:release` runs the steps of every
  video as a check, and keeps the new MP4 only for bounded contexts with changes in the release or
  with a changed steps file.
- **No permission check.** The frontend already publishes the code of every screen without a session,
  so a video adds only the screen's shape. The real risk is the data on screen, and an empty database
  with declared setup removes it by construction. Neither `storage-account` nor a signed URL nor a
  backend route is needed.

- Alternative: one Playwright script per video. Rejected: code per video is harder for a sub-agent
  to write and for a person to review, and nothing ties it to the chapter's words.
- Alternative: reuse the guided tours (D8) as video steps. Rejected: a tour highlights elements, it
  does not click or type, and its targets do not cover form fields.
- Alternative: steps with i18n keys in one file for every language. Rejected: the reviewer does not
  see what is pressed, and the steps can drift from the chapter text without a failure.
- Alternative: setup through GraphQL or SQL. Rejected: GraphQL is a second vocabulary in the same
  file; SQL skips the application rules and can show data the application never creates.
- Alternative: record against the development database or a copy of it. Rejected: the video would
  show whatever rows it holds, and in an installed project those are client data.
- Alternative: record every video and keep every MP4 on each release. Rejected: a recording is never
  byte-identical, so every release would rewrite every MP4 in git.

## Risks / Trade-offs

- [The navigation tree is the order source, but it lives in frontend code] → The compile script reads
  the same navigation definitions the sidebar uses; a chapter whose route is not in the tree goes to
  the end of its bounded context and the build prints its path.
- [A task merged without a `task/T-nn` branch is invisible to the dossier] → The dossier still lists
  its files from the diff; the author sees code changes without a task and writes from the code.
- [The assistant cap can overshoot under concurrent requests] → Accepted; the cap protects cost, not
  correctness.
- [A provider adapter changes its answers over time] → The contract suite runs before enabling an
  adapter in an installation and after a provider model change.
- [Failed-search logs are only as good as the log retention of the deployment] → Accepted until a
  report on them is requested.
- [The auto-mode classifier may refuse the recording script's `CREATE DATABASE` inside a Claude
  session] → The person runs `pnpm manual:record` with `!`; the other stages do not change.
- [`bypassSecurityTrustHtml` is a trust boundary] → Only the manual pipe uses it, only on HTML
  received from the backend manual operations, and `/security-review` covers it.

## Migration Plan

No data migration. Each phase deploys on its own:

1. Phase 1 (manual and authoring): compile script, backend read operations, reader and help panel,
   generator help action, sidecar, skill and commands. Without manual files the help action hides
   and `/manual` shows the general chapters only.
2. Phase 2 (search): search operation and adapter.
3. Phase 3 (assistant and tours): the assistant ships with its switch off; tours need the
   `data-tour` regeneration and the tour-state mutation.

Rollback per phase is the revert of its pull request; the only persisted state is `meta.tours`,
which other code ignores.

## Open Questions

- The first assistant adapter, chosen with the first client that turns the assistant on. It changes
  no spec and no port.
- Whether the generator also emits a skeleton `.md` per module from the YAML descriptions. It adds a
  generator output, not a behavior of this change.
