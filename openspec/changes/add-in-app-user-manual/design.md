## Context

See proposal.md for the motivation. The facts that shape the approach:

- Packages already ship a sidecar beside their template trees: `installPackageBusinessRules`
  (`packages/cli/src/generator/handlers/add-package.handler.ts:41`) copies
  `templates/backend/business-rules/<bc>` into `cliter/<bc>/business-rules/`. The manual follows the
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
  (`cliter/iam/user.aurora.yaml:134`).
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
(`{ question, sections: { id, title, text }[] }` → `{ answer, citedSectionIds }`). The panel offers
the guided tour of a cited section's screen by following declarations (section → chapter → route →
the tour of that screen), never by letting the model name a tour, so the port does not grow and the
model cannot point at a tour that does not exist. That offer needs the tours of phase 3, so the
assistant is built after them. One adapter per
provider lives under `@config/manual/`, and the installation binds one. The switch, the monthly cap
and the encrypted key are key-value entries, seeded at boot with `TOOLS_KEY_VALUE_SEEDER` and read
with `TOOLS_KEY_VALUE_CONFIG` through `@bridges/` (HR-BRIDGES-003). The monthly counter is a
key-value entry per month (`manual.assistant.usage.<YYYY-MM>`); a concurrent request can overshoot
the cap by a few calls, which is acceptable for a cost cap.

A shared contract suite (about 50 real questions with their expected cited sections) runs against
each adapter. It needs a key and spends money, so it runs on demand, not in CI.

### D7. Tour state: one narrow self-service mutation

`iamUpdateMeTourState(tourId)` resolves the account from the principal (BR-IAM-ACCOUNT-009), reads
the user's `meta`, adds `tourId` to `meta.tours` when absent, and writes the merged `meta` with its
delta computed by `Obj.diffAtomic` (HR-PERSISTENCE-001). The input type declares only `tourId`
(pattern `^[a-z0-9-]+(\.[a-z0-9-]+){1,3}$`, at most 120 characters). `iamMeAccount` already returns
the user; its selection set adds `meta.tours`. The handler lives in `@api/iam/account/` with one
handler per operation (HR-FLOWS-001).

- Alternative: widen `IamUpdateMeUserInput` with `meta`. Rejected: the owner could then write any key
  of `meta`, including `managedBy`-style markers that other rules read.
- Alternative: `localStorage`. Rejected: the spec requires the state to follow the user across
  devices.

### D8. Tours with driver.js on `data-tour` targets

driver.js 1.10.2 (MIT) runs the tours. Shepherd.js and Intro.js are AGPL-3.0 and are rejected. A tour
is a typed constant beside its screen (steps with `data-tour` target and i18n keys). The generator
emits `data-tour="<bc>.<module>.<role>"` on header, help action, header main action, filter, table
and save action, through the `.eta` partials; existing files get them through `.origin`
reconciliation (HR-CODEGEN-001). The help action of the header also offers «replay the tour» when the
screen has a tour.

### D9. Authoring: deterministic dossier, rules in a skill, sub-agents per module

- `scripts/manual/dossier.ts <bc> [vA..vB]` builds the dossier as JSON grouped by module. With a
  range, files come from `git diff --name-status vA vB -- <bc paths>`, rule changes from the same
  diff over `cliter/<bc>/business-rules/` (state read from both sides), tasks from the merge commits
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

The packager copies `cliter/<bc>/manual/` to `packages/cli/src/templates/backend/manual/<bc>/` for every
bounded context a catalog package installs, and `addPackage` gains a `manual` runner beside
`businessRules`, with the same skip/`--force` semantics. aurora-catalyst keeps no `releases.md`, so
the sidecar never carries one. The CLI template drift gate already compares the whole templates root
(HR-ARTIFACTS-001); its `paths:` filter adds `cliter/*/manual/**`.

### D11. Test strategy

TDD on every hand-written piece, red before green:

- Scripts (`compile.ts`, `dossier.ts`): `node --import tsx --test "scripts/manual/**/*.test.ts"`,
  exposed as `pnpm test:manual`. Fixtures are small Markdown trees and a temporary git repository.
- Backend (`@aurora/modules/manual`, `iamUpdateMeTourState`): `pnpm --filter aurora-back test`, scoped
  to the file under test; one e2e per new operation for 401 and permission filtering.
- Frontend (reader, panel, pipe, tour runner): `pnpm --filter aurora-front test` with
  `--include` on the spec.
- CLI (packager sidecar, `catalyst add` manual runner, `.eta` output): `pnpm cli:test` and
  `pnpm test:packager`. The `.eta` change is tested at template level, never on regenerated files.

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
