## Context

See `proposal.md` — Why for the motivation and the two measured drifts. What the design has to work
around is the mechanical shape of the readers:

- **The `docs/` READMEs have no automated reader.** No script, hook or CI workflow opens
  `docs/business-rules/README.md`, `ARCHITECTURE.md`, `MIGRATION.md` or `docs/harness-rules/README.md`.
  The four hooks that touch the catalogs (`inject-prompt-context.ts`, `business-rules-injector.ts`,
  `harness-rules-content-guard.ts`, `architecture-checkpoint.ts`) read only the generated JSON indexes
  under `blueprint/`. `MIGRATION.md` has no reader at all beyond a human porting the system.
- **Two files in the same directories DO have hardcoded readers.** `_schema.json` is opened at a
  fixed path by `scripts/business-rules/validate-catalog.ts:23` and
  `scripts/harness-rules/validate-catalog.ts:114`; `INDEX.md` is written at a fixed path by
  `scripts/business-rules/generate-index.ts:69` and `scripts/harness-rules/generate-index.ts:200`, and
  the packager mirror test asserts its normalized sentinel
  (`scripts/packager/monorepo-mirror-artifacts.test.mjs:113-122`) and that every relative link in the
  emitted HR `INDEX.md` resolves (`:187-201`).
- **`docs/**` is a publishing surface.** `scripts/packager/monorepo.mjs:30` copies it wholesale into
  `packages/cli/src/templates/monorepo/`, and `.github/workflows/cli-template-drift-check.yml`
  re-runs `node scripts/packager/publish.mjs` on any PR touching `docs/**` or `.claude/**`, failing if
  `git status --porcelain` shows drift under the three template directories. There is no npm alias for
  that command — verified absent from `package.json`.
- **The write-time content-guard is already catalog-driven.**
  `.claude/hooks/harness-rules-content-guard.ts` reads `byId[*].detect` from
  `blueprint/harness-rules-index.json` and hardcodes no rule, so giving a new rule blocking teeth is a
  catalog edit.

## Goals / Non-Goals

**Goals:**

- One home per piece of content, chosen by its reader, so a second copy has nowhere legitimate to go.
- No content loss: every unique paragraph in a shrinking README lands somewhere.
- A mechanical guard against re-duplication, with its limitation stated rather than oversold.
- The repo never passes through a state where a pointer names a file that no longer exists.

**Non-Goals:**

- Writing new documentation. The only genuinely new prose is the ~40-line orientation README per
  catalog and the new rule file; everything else is relocation.
- Closing the HR audit-guide gap (deferred; see `proposal.md` — What Changes).
- Any change to `packages/cli/src/templates/codegen/**`, the generation contract, or the packager's
  own logic. The mirror is regenerated, never hand-edited.
- A general-purpose duplicate-content linter. The guard is one catalog rule, not a new mechanism.

## Decisions

### D1 — The reader decides placement, not symmetry

The catalogs are siblings, and the temptation is to give them mirrored file trees. That is exactly
what produced the drift: `docs/harness-rules/README.md` grew a format section because
`docs/business-rules/README.md` had one, and each then evolved on its own.

The rule adopted instead: place a document by asking who opens it and when. The agent opens the skill
`references/` while writing a rule (progressive disclosure means the skill body and its references
are what actually reaches the model); a human opens `docs/<x>-rules/ARCHITECTURE.md` when changing
`scripts/`; a script opens `_schema.json`; nobody opens `INDEX.md`, a generator writes it.

*Alternative considered — keep format in `docs/` and have the skill point at it.* Rejected on the
measured read path: the guard skills already tell the agent to read `docs/<x>-rules/README.md` for
"high-level system context", which is precisely the indirection that let two format specs coexist.
Format is consumed at rule-writing time, and rule-writing time is the skill.

*Alternative considered — delete `docs/<x>-rules/README.md` entirely.* Rejected: a human arriving at
`docs/` with no map has to guess which of five files to open. The README earns ~40 lines as a map,
not as content.

### D2 — `MIGRATION.md` stays; only its duplicated file map becomes a pointer

Its reader is whoever ports the catalog system into another repository, and that reader is not
served by the skill (they may not have the skill yet). The one duplicated block is the system file
map at `MIGRATION.md:51-113`, which restates `ARCHITECTURE.md:642-701`; that block is replaced by a
pointer, and the migration-specific framing around it (NEW / MODIFIED / GENERATED / repo-SPECIFIC
classification) is kept, since `ARCHITECTURE.md` does not carry it.

### D3 — The guard is ONE new content-blocked Harness Rule, and its `detect.pattern` must be a literal substring

`HR-DOCS-001` is added in a new topic file `blueprint/harness-rules/docs-location.md`, following the
existing convention (one file per topic, `HR-<TOPIC>-<NNN>`, ids never reused; the catalog has no
`DOCS` prefix today, so `001` is free). It declares:

- `paths`: exactly the two files it governs — `docs/business-rules/README.md` and
  `docs/harness-rules/README.md`. The schema requires each path to start with a repo top-level
  (`^(backend|frontend|blueprint|scripts|docs)/.+`), which `docs/...` satisfies, and
  `globToRegex` anchors a metachar-free path to an exact match.
- `detect.pattern`: **`### Enunciado`**.

**Correction to the brief.** The plan for this change assumed a regex alternation of heading texts
was available, on the strength of `references/enforcement.md`'s "keep `pattern` a substring literal
unless an unambiguous regex is genuinely needed". Measured, that option does not exist: the guard
matches with `content.includes(detect.pattern)`
(`.claude/hooks/harness-rules-content-guard.ts`, `runGuard`), and
`docs/harness-rules/_schema.json` documents `pattern` as "Literal substring searched in the
to-be-written content. Matched with `String.includes` (no regex)". A regex would be compared as
literal text and would never match — a guard that silently never fires is worse than no guard.

So the design picks the single literal with the best coverage. `### Enunciado` is the first section
of the canonical rule template in BOTH catalogs, so one literal covers all three drifted blocks:
`docs/business-rules/README.md:224` and `:283` and `docs/harness-rules/README.md:184`. It is a
markdown heading, so prose that merely mentions the word does not trigger it — `ARCHITECTURE.md`
already contains one such prose mention and is outside the rule's `paths` anyway. And it is the
marker that no orientation map can legitimately need: a file table, a command table and a list of
pointers never contain a rule-section heading.

*Alternative considered — pattern `## Estructura de un archivo de reglas`.* It names the container
section rather than its content, and would miss `docs/business-rules/README.md:265`
(`## Plantilla para reglas`), which is the block a developer actually copies and the more drifted of
the two. Strictly worse coverage.

*Alternative considered — two or three rules, one literal each.* Rejected: the consented scope is one
new artifact, and each extra rule buys a narrower marker at the cost of a permanently larger catalog.

Severity is `blocking` (a `detect` rule blocks by construction; `informational` would misdescribe
what the reader experiences) and `scope: project` with `bounded_contexts: []`, matching every other
core rule. `keywords` stay deliberately bilingual per the catalog convention.

### D4 — The guard is installed LAST, and the rule file is outside its own `paths`

Two ordering hazards, both mechanical:

- Once `HR-DOCS-001` is active, any `Write`/`Edit` to the two READMEs whose incoming text contains
  `### Enunciado` is blocked. The READMEs must therefore be rewritten to their clean state BEFORE
  `pnpm hr:generate` publishes the rule; otherwise the implementer blocks their own cleanup and has to
  work around the guard with a shell heredoc, which defeats the point of measuring that it works.
- The rule file itself must contain `### Enunciado` — it is a mandatory section of every rule. Because
  `paths` lists only the two README files, writing `blueprint/harness-rules/docs-location.md` is never
  self-blocked.

The verification of the guard is therefore an explicit step at the end: attempt the forbidden write
and confirm exit 2 with the rule's message.

### D5 — Rule content stays Spanish; everything else this change writes is English

Per the catalog convention (and `CLAUDE.md`), the new rule's prose — Enunciado, the decision matrix,
anchor patterns, the `detect.message` — is written in **Spanish**, while its identifier, frontmatter
keys, enum values and any citation stay in **English**. The OpenSpec artifacts, the rewritten
READMEs and the skill references follow the repository's documentation language as they do today.
The mix is deliberate; it is not to be harmonized.

### D6 — Test strategy: no TDD phase, four measured gates instead

This change writes no hand-written logic — it moves prose, edits pointers, adds a catalog entry and
regenerates two generated artifacts. There is nothing to red/green, and inventing a test for a
documentation move would be TDD theater. The declared runner for the task is `pnpm test:packager`
(`node --test "scripts/packager/**/*.test.mjs"`), and completion is judged by four gates, each with
evidence:

1. `pnpm br:validate` → exit `0`.
2. `pnpm hr:validate` → exit `0` (exit `2` means a `### Implementa` path no longer resolves).
3. `node scripts/packager/publish.mjs` then `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` → empty after committing the mirror.
4. `pnpm test:packager` → all pass, including the `INDEX.md` sentinel and dangling-link assertions.

Plus one behavioral check that no script covers: the guard actually blocks (D4).

### D7 — `docs/PRD-RELACIONES-CRUZADAS.md` moves to `.backlog/docs/`

The packager copies `.backlog/config.yml` only (`scripts/packager/monorepo.mjs:22`), so
`.backlog/docs/` is invisible to the scaffold, and the document lands beside the five backlog tasks
that cite it. Moving it rather than deleting it preserves the measured content that T-4 and its
subtasks depend on.

*Alternative considered — a new top-level `prd/` or `internal-docs/` directory.* Rejected: that is a
new architectural artifact, outside the consent this change carries, to solve a problem an existing
directory already solves.

Archived OpenSpec changes under `openspec/changes/archive/**` mention the old path in 7 places. They
are historical record and are left untouched: an archive that describes a path that existed when it
was written is correct, and rewriting it would falsify the record.

### D8 — Ordering so no pointer ever dangles

Content is created before the pointer that names it, and pointers are updated before the content they
used to name is removed. Concretely: fold unique content into its target home → rewrite the READMEs →
update the external pointers (`CLAUDE.md`, root `README.md`, `openspec/config.yaml`, the command and
script prose) → move the PRD and update its citations → add and publish the rule → regenerate the
mirror. `tasks.md` sequences this.

### D9 — No new files beyond the one consented rule; two placements follow from that

Two gaps surface while relocating, and both are resolved WITHOUT creating a file:

- **`docs/harness-rules/` has no `ARCHITECTURE.md`** (the directory holds only `README.md`,
  `INDEX.md` and `_schema.json`). None is created. HR's mechanism documentation already has a home
  with a real reader: `.claude/skills/harness-rules-guard/references/enforcement.md` describes the
  three activation layers and the advisory-vs-content-blocked split, and
  `scripts/_catalog-runtime/README.md` describes the shared parser. Nothing in the HR README is
  script-mechanism prose that those two do not cover.
- **The HR skill has no `references/workflow.md`.** The create / derogate / modify procedure at
  `docs/harness-rules/README.md:259-337` is folded into
  `.claude/skills/harness-rules-guard/references/format.md` as a workflow section rather than into a
  new reference file. Its reader is the agent authoring a rule — the same reader `format.md` already
  serves — and the decided target layout lists a `workflow.md` for BR only.

The implementer does not get to revisit either placement: if a third gap appears that seems to need a
new file, that is an artifact-gate stop, not an implementation detail.

### D10 — Three BR sections are unique, not duplicated, and must survive the shrink

Measured against `.claude/skills/business-rules-guard/references/format.md`, three sections of
`docs/business-rules/README.md` have no counterpart there and would be LOST by a naive delete:
`## Convención de identificadores` (:103), `## Mezcla deliberada de idiomas` (:154) and
`## Estado y severidad` (:176) — `format.md` states the enum values inside the metadata table
(:88-89) but never their semantics. The HR sibling has them (`format.md` "## Estado y severidad",
`SKILL.md` "## Identifier convention"), which is why the asymmetry is easy to miss. These three move
INTO `format.md` before the README section is removed. `## Límites operativos del catálogo` (:906) is
audit-scaling behavior and moves into `references/audit.md`.

## Risks / Trade-offs

- **The guard sees only the AI's edit tools.** A human editing either README in an IDE, or an agent
  writing through a Bash heredoc, is not blocked; and for `Edit`/`MultiEdit` the hook scans only the
  incoming `new_string`, not the merged file. → Mitigation: accepted and stated, not hidden. The AI
  wrote all of this documentation, so the most likely duplicator is exactly the one the guard covers.
  `pnpm hr:check` over the working tree remains the exhaustive backstop.
- **One literal substring is a narrower net than the requirement.** A duplicator who copies the
  frontmatter table without the section template escapes. → Mitigation: `### Enunciado` covers all
  three blocks that actually drifted; a wider net is not available (D3), and the residual gap is
  documented rather than papered over.
- **Content loss while shrinking a 927-line README.** → Mitigation: the shrink is done as an
  inventory, section by section, each one classified as duplicated-elsewhere (delete) or unique
  (relocate first, then delete), with the target file and line cited in the task. The reviewer's
  conformity pass re-checks it against the spec's "unique paragraph" scenario.
- **Mirror drift fails CI silently late.** Regeneration is not habitual and has no npm alias. →
  Mitigation: a dedicated task runs `node scripts/packager/publish.mjs` and commits the result, and the
  drift command is asserted with `git status --porcelain` before the PR.
- **The new rule file changes the generated `docs/harness-rules/INDEX.md`**, which the packager test
  asserts every relative link of. → Mitigation: `blueprint/harness-rules/**` is inside the packager's
  copy globs (`scripts/packager/monorepo.mjs:29`), so the new topic file ships and its link resolves;
  `pnpm test:packager` after the mirror regeneration proves it.
- **`HR-DOCS-001` constrains future legitimate edits.** Anyone later wanting a format example inside a
  catalog README will be blocked. → Mitigation: that is the intent, and the block message names
  `format.md` as the correct home, so the guard teaches rather than merely refuses.
