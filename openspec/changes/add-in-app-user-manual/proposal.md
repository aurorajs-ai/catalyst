Backlog: T-325 (phase 1), T-326 (phase 2), T-327 (phase 3) — milestone m-30.

## Why

The user manual of an installed Aurora solution ships today as a PDF or a separate web document. It
drifts from the version of the application it describes, it is not where the user works, and nobody
can search it by intent. A manual that lives beside each module, travels with its package and is
consulted inside the application removes the PDF and gives users help at the screen where they need
it.

## What Changes

Four pieces share one source, delivered in phases: (1) manual and its authoring mechanism, (2)
lexical search, (3) assistant and guided tours.

- **Manual source.** One Markdown file per screen and language, under
  `cliter/<bc>/manual/<lang>/<module>.md`, with a frontmatter that declares the screen route; the
  permission comes from the navigation tree for that route. A package ships its manual as a sidecar, exactly like its business rules,
  and `catalyst add` copies it into the project. General chapters (getting started, concepts) live in
  a project-level folder and come first.
- **Build-time compilation.** One script (`unified` + `remark`/`rehype`, sanitized once with
  `rehype-sanitize`) compiles every installed manual into `manual.<lang>.json` (sections with id,
  screen, title, HTML and plain text) and `manual-index.<lang>.json`. Both are derived build outputs,
  never edited and never committed. The index follows the order of the application's navigation tree,
  so it grows with every installed package without a hand-maintained menu.
- **In-app reading.** Everything lives inside the Angular application, with its session, theme and
  permissions: a `/manual` route (side index, table of contents of the page) and a contextual help
  panel (Spartan sheet) opened from the page header of each screen. The rendered HTML is trusted
  through a single pipe, because Angular's sanitizer strips `playsinline` and the HTML is already
  sanitized at build time.
- **Animated examples without a player.** Process examples are MP4 (H.264) videos rendered as
  `<video autoplay muted loop playsinline>`, paused when the user prefers reduced motion. They MAY be
  recorded by scripts (Playwright `recordVideo` + `ffmpeg`) so that they can be re-recorded when a
  screen changes.
- **Authoring mechanism (phase 1).** Writing the manual by hand from scattered sources is the reason
  the PDF drifts. Three parts write it, in four stages:
  - A script in `scripts/manual/` (tested with `node --test`) builds an evidence dossier per bounded
    context and module: sources at the first release, or the change set between two releases.
  - A skill, `catalyst-user-manual`, holds the content rules: user-visible behavior only, never
    internals (no field names, environment variables or security parameters, so a rule such as
    `BR-IAM-USER-003` never becomes "locked after 5 attempts for 900 s"). A reference to another
    bounded context is a link to that context's manual, following `@bridges` or `@config`.
  - A command family, `/manual:*`, runs one sub-agent per module with that module's dossier, so the
    context of each sub-agent stays bounded. A person reviews the output in the pull request.

  The four stages:
  1. `reconcile-prd` (first release): aligns each PRD with what was actually built.
  2. `write <bc>` (first release): writes the manual of one bounded context from the aligned PRD,
     tasks, business rules and code.
  3. A release log, `cliter/<bc>/manual/<lang>/releases.md`, with one format for every bounded
     context.
  4. `release <version>` (every later release): adds, changes or removes manual content and appends
     the release log entry, from the evolution PRDs, the tasks completed, the business rules added,
     changed or derogated, and the code added, changed or removed since the previous release.

  Two repositories, two version lines:
  - In aurora-catalyst, a package's manual describes the package's current state and has no release
    log. It ships inside `@aurorajs.dev/catalyst-cli`, so the CLI version identifies it.
  - In an installed project, the release log uses the application version that `pnpm release`
    creates (tag `vX.Y.Z`), which is also the version the user sees in the sidebar. The change set
    of a bounded context is `git diff vA..vB` over its paths (`cliter/<bc>`, `backend/src/@app/<bc>`,
    the frontend app folder) plus the `Done` tasks labelled `bc:<bc>` in that interval. A package
    sidecar never carries `releases.md`, so it never collides with the project's history.
  - A PRD is tied to its tasks, not to a bounded context. The script reaches the PRDs of a release
    through the `documentation` field of its tasks, which supports several evolution PRDs and several
    applications in one installation. Copying a PRD into the project (`backlog doc create`) is the
    one manual step.
- **Search (phase 2).** A backend endpoint answers lexical search over the manual sections with Orama
  and its Spanish stemmer, behind a port. The backend loads `manual.<lang>.json` at boot; no table and
  no migration. The endpoint records searches that return no result or get no click; semantic or
  hybrid search is added in the same engine only when that record shows real failures.
- **Assistant (phase 3).** The help panel's input box sends the question plus the ids of the sections
  the search returned; the backend resolves the ids to text from its own copy and never accepts free
  text as context. The model sits behind a neutral port (question + sections in, answer + cited
  section ids out) with one adapter per provider, chosen per installation in `@config/`. An on/off
  switch, a monthly request cap and the encrypted provider key live in `tools` key-value.
- **Guided tours (phase 3).** Per-screen tours with driver.js (MIT). Steps target stable `data-tour`
  attributes emitted by the `.eta` templates. The "already seen" state is stored under one key of
  `iam` user `meta`, written by a narrow self-service mutation that cannot touch any other key of
  `meta`.

## Capabilities

### New Capabilities

- `in-app-user-manual`: manual source layout and frontmatter, build-time compilation and its derived
  outputs, the `/manual` route, the contextual help panel, the navigation-ordered index and the
  animated examples.
- `user-manual-search`: the lexical search endpoint over manual sections, its port and Orama adapter,
  and the record of failed searches.
- `user-manual-assistant`: the neutral assistant port, the per-provider adapters, the ids-only request
  contract, citations, and the switch, cap and key held in key-value.
- `user-manual-authoring`: the evidence dossier script, the content rules, the `/manual:*` stages,
  the release log format and the version anchors of both repositories.
- `guided-tours`: per-screen tour definitions, `data-tour` targets, the driver.js runner and the
  persisted "seen" state.

### Modified Capabilities

- `package-installer-cli`: `catalyst add` also copies the package's manual sidecar into
  `cliter/<bc>/manual/`.
- `iam-account-self-service`: a self-service mutation writes the tour state under its own key of
  `meta`, acting only on the token's account.
- `frontend-module-generator`: the generated screens carry `data-tour` attributes on their stable
  elements.

## Open questions

- The detailed design of the help panel (layout of manual, search results and conversation in one
  panel) is still open and is decided before phase 2.
- Data handling differs per client; the provider adapter and the switch cover it, but the choice of
  the first adapter is open.
- Whether the generator also emits a skeleton `.md` per module from the YAML field descriptions.

## Deferred follow-ups

- Project-specific code and its PRDs leave aurora-catalyst: `production-planning` (and
  `.backlog/docs/tradichem/`) belongs to its installed project, which continues its own line of
  development. Separate change; entry point: the `PACKAGES` catalog in
  `packages/cli/src/generator/domain/config.ts`.
- Video delivery. Trigger: the first recorded video. The chosen approach serves videos as static
  frontend assets, like images:
  - source: the MP4 lives beside its chapter, in `cliter/<bc>/manual/media/`;
  - copy: `scripts/manual/compile.ts` copies it to `frontend/public/manual/<bc>/` (git-ignored),
    and the Angular build publishes it with the other static files;
  - reference: the chapter embeds it by a site-relative path, e.g.
    `/manual/tools/crear-una-clave-valor.mp4`;
  - packages: the packager sidecar carries `media/` to installed projects with the chapters.

  A video has no permission check, and that is deliberate. The frontend already publishes the code of
  every screen without a session, so a video adds only the screen's shape. The real risk is the data
  on screen: a video is recorded with demonstration data only, never with a client's real data. The
  `catalyst-user-manual` skill gets this rule in the same change that builds the delivery. Neither `storage-account` nor a signed URL nor a
  backend route is needed, so it works the same with the Local and the Azure provider.

  Still missing: a recording script (Playwright `recordVideo` + `ffmpeg` is the intended tool). The
  MP4 files are versioned in git; Git LFS enters only if their weight becomes a measured problem.

## Business rules affected

- `BR-IAM-ACCOUNT-009` — mantiene: the tour-state mutation is a self-service operation and acts only
  on the token's account.

### Nuevas

None.

## Harness rules applicable

- `HR-PORTS-001` — COMPLY: the search engine and the assistant model are ports with adapters; no
  provider or engine type leaks into `@aurora` or into the consumers.
- `HR-BRIDGES-003` — COMPLY: the assistant reads key-value through the existing `tools` ports; no
  new cross-BC dependency bypasses `@bridges/`.
- `HR-BARRELS-002` — COMPLY: any new `@bridges` contract is exported from the module barrel and its
  adapter from its sub-barrel.
- `HR-BARRELS-005` — COMPLY: new code imports through barrels, not deep paths.
- `HR-CODEGEN-001` — COMPLY: the `data-tour` attributes are added in the `.eta` templates and reach
  existing generated files through `.origin` reconciliation, with no parallel module.
- `HR-FLOWS-001` — COMPLY: the search and assistant endpoints follow barrel-and-spread with one
  handler each.
- `HR-PERSISTENCE-001` — COMPLY: the tour-state write merges one key of `meta` and computes its
  delta with `Obj.diffAtomic`.
- `HR-ACL-001` — COMPLY: adapters use the canonical types, with no `as unknown as` double cast.
- `HR-ARTIFACTS-001` — COMPLY: `manual.<lang>.json` and `manual-index.<lang>.json` are build outputs
  and are not committed.

## Impact

- **Frontend:** new `/manual` route, help panel, rendering pipe, tour runner; page header gains a help
  button; new dependency `driver.js`.
- **Backend:** manual loader at boot, search endpoint (Orama, `@orama/stemmers`), assistant endpoint
  and provider adapters, one self-service mutation in `iam`.
- **Tooling:** a compile script in `scripts/` (`unified`, `remark-*`, `rehype-*`), run by both builds;
  the dossier script in `scripts/manual/`.
- **Harness:** new skill `catalyst-user-manual` and `/manual:*` commands, shipped in the scaffold
  mirror; `REGISTRY.md` is regenerated.
- **CLI:** `catalyst add` copies the manual sidecar; the packager builds it from `cliter/<bc>/manual/`;
  the `.eta` templates emit `data-tour`.
- **Configuration:** new key-value keys for the assistant switch, monthly cap and provider key.
- **Data:** the assistant sends the question and manual sections to the configured external provider
  only when its switch is on.
