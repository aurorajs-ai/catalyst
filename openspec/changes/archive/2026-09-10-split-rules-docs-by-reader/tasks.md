> **Read first.** Line numbers below are measured against the branch `docs/rules-format-location` at
> proposal time. Re-anchor by section HEADING, not by number, once you start editing — every deletion
> shifts the lines beneath it. The catalog rule content you write is **Spanish**; identifiers,
> frontmatter keys, enum values and citations stay **English**; every other artifact this change
> touches keeps the language it has today. Do not "harmonize" that mix.
>
> **Never create a file that is not named in these tasks.** The only new file this change is
> authorized to add is `blueprint/harness-rules/docs-location.md` (task 5.1). If you conclude another
> one is needed, stop and ask — see `design.md` D9.

## 1. Relocate the unique BR content before anything is deleted

- [x] 1.1 Move `docs/business-rules/README.md:103-123` (`## Convención de identificadores`) into
      `.claude/skills/business-rules-guard/references/format.md`, as a new section placed after
      `## Layout del archivo` (:8). Verify by reading `format.md` end to end and confirming the ID
      convention (`BR-<BC>-<AGG>-<NNN>`, UPPERCASE, zero-padded sequence, never reused) appears
      exactly once in the file.
- [x] 1.2 Move `docs/business-rules/README.md:154-175` (`## Mezcla deliberada de idiomas`) into
      `.claude/skills/business-rules-guard/references/format.md`. `SKILL.md` states the rule in one
      line (convention 4); `format.md` currently does not carry the element-by-element table at all.
      Verify by confirming the table survives verbatim in `format.md` and that no sentence was
      translated in the move.
- [x] 1.3 Move `docs/business-rules/README.md:176-198` (`## Estado y severidad`, both subsections)
      into `.claude/skills/business-rules-guard/references/format.md`, mirroring where the HR sibling
      keeps it (`.claude/skills/harness-rules-guard/references/format.md`, `## Estado y severidad`).
      `format.md:88-89` lists the enum VALUES in the metadata table but never their meaning — that
      meaning is what you are moving. Verify both `### Estado` and `### Severidad` tables are present
      in `format.md`.
- [x] 1.4 Move `docs/business-rules/README.md:906-919` (`## Límites operativos del catálogo`, the
      catalog-size warning ladder) into `.claude/skills/business-rules-guard/references/audit.md`,
      after `## Sección A — SALUD` (:43). Its reader is whoever reads an audit report. `audit.md`
      already documents the same ladder under `### Buckets y acciones`, so fold in any action
      wording the existing table lacks instead of adding a second copy, and verify every boundary
      against `scripts/business-rules/audit.ts` — it compares with `>=`, so the top bucket is
      `≥ 1000`, not `> 1000`.
- [x] 1.5 Walk `docs/business-rules/README.md` section by section (headings at :67, :85, :124, :199,
      :265, :314, :384, :577, :602, :619, :643, :722, :801, :862, :881) and, for EACH one, record in
      the PR description which target file already covers it — `format.md`, `workflow.md`,
      `audit.md`, `SKILL.md` or `ARCHITECTURE.md` — with a `file:line` citation, or relocate it the
      way 1.1-1.4 did. Verify by producing that mapping table; a section with no target and no
      relocation is a content-loss defect, not a simplification.

## 2. Relocate the unique HR content

- [x] 2.1 Fold `docs/harness-rules/README.md:259-337` (`## Cómo crear, derogar y modificar reglas`,
      including `### Crear una regla nueva`, `### Derogar una regla`, `### Modificar una regla` and
      `### COMPLY / VIOLATE / DEROGATE`) into
      `.claude/skills/harness-rules-guard/references/format.md` as a workflow section. Do NOT create
      `references/workflow.md` for HR and do NOT create `docs/harness-rules/ARCHITECTURE.md` — see
      `design.md` D9. Verify the three procedures survive and that
      `.claude/skills/harness-rules-guard/SKILL.md` "How to work with each route" points at the new
      section.
- [x] 2.2 Walk `docs/harness-rules/README.md` section by section (headings at :14, :34, :60, :77,
      :94, :121, :137, :161, :223, :241, :338, :369, :385) and record the same coverage mapping as
      1.5, citing `.claude/skills/harness-rules-guard/references/{format,enforcement}.md` or
      `SKILL.md`. Verify by producing the mapping table.
- [x] 2.3 Reconcile the two divergent copies of the HR-vs-BR format table BEFORE deleting either.
      `docs/harness-rules/README.md:231` has a `` `### Tests` `` row that
      `.claude/skills/harness-rules-guard/references/format.md:179`'s table lacks; that `format.md`
      table has a `` `detect` `` row the README lacks. The surviving table lives in `format.md` and
      MUST carry BOTH rows. Verify by counting rows: the merged table has 9 aspect rows.
- [x] 2.4 Reconcile the three divergent BR rule templates BEFORE deleting any of them. The canonical
      section list is `.claude/skills/business-rules-guard/references/format.md:79-146` (8 sections:
      `Enunciado`, `Diagrama de cascada`, `Casos exhaustivos`, `Asunciones a verificar`,
      `Implementa`, `Tests`, `Reglas relacionadas`, `Derogación`).
      `docs/business-rules/README.md:265` lists 6 (missing `Asunciones a verificar` and
      `Derogación`); `docs/business-rules/README.md:199` lists 7 (missing `Derogación`). Confirm
      `format.md` is the strict superset and that nothing in either README block is absent from it.
      Verify by listing the 8 headings from `format.md` and diffing against both README blocks.

## 3. Shrink the two catalog READMEs to orientation maps

- [x] 3.1 Rewrite `docs/business-rules/README.md` (927 lines) as an orientation map of roughly 40
      lines: what the system is (~5 lines), a file table naming each piece of the system and what it
      is for, the operational command table (`pnpm br:generate`, `br:validate`,
      `br:validate:citations`, `br:check`, plus the `/business-rules:*` slash commands), and
      pointers — "how do I write a rule" → `.claude/skills/business-rules-guard/references/format.md`;
      "how do I operate" → `references/workflow.md`; "how do I read an audit" → `references/audit.md`;
      "how does it work" → `docs/business-rules/ARCHITECTURE.md`; "how do I port it" →
      `docs/business-rules/MIGRATION.md`. Drop the `## Índice` TOC (:8-66) — a 40-line map needs no
      table of contents — and drop the dangling reference to
      `docs/proposals/business-rules-system.md` (:924-925), a path that does not exist on disk.
      Verify with `wc -l docs/business-rules/README.md` (≤ 60) and by confirming the file contains no
      `### Enunciado`, no frontmatter YAML block and no rule template.
- [x] 3.2 Rewrite `docs/harness-rules/README.md` (395 lines) as the same kind of ~40-line map, with
      the HR command table (`pnpm hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels`, and the
      `/harness-rules:audit` slash command — note there is deliberately no `promote` or `document`
      command) and pointers to `.claude/skills/harness-rules-guard/references/format.md` and
      `references/enforcement.md`. Keep the cross-pointer to the BR catalog. Verify with `wc -l`
      (≤ 60) and by confirming the file contains no `### Enunciado` and no frontmatter YAML block.
- [x] 3.3 Update the skill pointers that currently send the agent to the READMEs for content the
      READMEs no longer hold: `.claude/skills/business-rules-guard/SKILL.md:90-92`,
      `.claude/skills/harness-rules-guard/SKILL.md:181` and `:199`,
      `.claude/skills/harness-rules-guard/references/enforcement.md:6`,
      `.claude/skills/harness-rules-guard/references/format.md:4`,
      `.claude/skills/business-rules-guard/references/format.md:4`,
      `.claude/skills/business-rules-guard/references/workflow.md:6`. Each must now describe the
      README as an orientation map, not as "the canonical convention doc". Verify with
      `rg -n 'docs/(business|harness)-rules/README' .claude/` and reading every hit.
- [x] 3.4 Replace `docs/business-rules/MIGRATION.md:51-113` (the system file map, which duplicates
      `docs/business-rules/ARCHITECTURE.md:642-701`) with a pointer to that section, KEEPING the
      migration-specific classification prose around it (NEW / MODIFIED / GENERATED / repo-SPECIFIC),
      which `ARCHITECTURE.md` does not carry. Verify by confirming `MIGRATION.md` no longer contains
      the `docs/business-rules/README.md ← guía operativa` file-tree block and that its step-by-step
      procedure (`## Procedimiento paso a paso`) is untouched.
- [x] 3.5 Confirm nothing moved that a script or generator owns: `docs/business-rules/_schema.json`,
      `docs/harness-rules/_schema.json`, `docs/business-rules/INDEX.md` and
      `docs/harness-rules/INDEX.md` are all still at their original paths. Verify with
      `ls docs/business-rules docs/harness-rules` and by re-reading
      `scripts/business-rules/validate-catalog.ts:23` and
      `scripts/harness-rules/validate-catalog.ts:114`.

## 4. Update the prose pointers outside the two directories

- [x] 4.1 Update `CLAUDE.md:254` (`## Business rules` section, the trailing
      "conventions: `docs/business-rules/README.md`") to name the skill reference as the place the
      rule FORMAT lives, keeping the README as the orientation entry point. Verify by reading the
      edited line.
- [x] 4.2 Update root `README.md:61` and `:63` (the "Catálogos de reglas" bullets) so each catalog
      links to its README as a map and names the guard skill as where the format and procedure live.
      Verify by reading lines 57-65 of the edited file.
- [x] 4.3 Update `openspec/config.yaml:53` — today it reads "documented in
      `docs/business-rules/README.md` and `CLAUDE.md`" — so the language-mix statement points at the
      surviving home. While there, close the measured asymmetry by naming the HR equivalent as well:
      the file's Harness Rules block has no such pointer. Verify with
      `pnpm exec openspec validate --strict` for the change and by re-reading the edited `context:`
      block; do NOT restructure the file's other keys.
- [x] 4.4 Update the remaining prose pointers that name the README as the source of the rule
      template: `.claude/commands/business-rules/document.md:58`,
      `scripts/business-rules/document.ts:127` (the scaffold comment it emits) and
      `scripts/business-rules/parse-catalog.ts:8` (the JSDoc "see" reference). Each must point at
      `.claude/skills/business-rules-guard/references/format.md`. Verify with
      `rg -n 'docs/business-rules/README' scripts/ .claude/commands/` returning no hit that promises
      format content.
- [x] 4.5 Check `blueprint/production-planning/CONTEXT.md:71`, which cites the BR README. Read the
      sentence before editing: it offers a quick ORIENTATION summary, so by the placement criterion
      its target is the orientation map, `docs/business-rules/README.md`, and the line already names
      it. Repoint it at a skill reference ONLY if the sentence is about rule format or procedure.
- [x] 4.6 Do NOT edit anything under `openspec/changes/archive/**`, and do NOT edit anything under
      `packages/cli/src/templates/**`. The archive is historical record; the template directory is
      packager output regenerated in task 7. Verify with
      `git diff --name-only` before the mirror step: neither path appears.

## 5. Add the re-duplication guard (one new Harness Rule)

> Order matters: this task runs AFTER tasks 3.1 and 3.2. Once the rule is published, any
> `Write`/`Edit` to those two READMEs carrying the detect pattern is blocked — including your own
> cleanup edits.

- [x] 5.1 Create `blueprint/harness-rules/docs-location.md` with file-level frontmatter
      `scope: project`, `bounded_contexts: []`, today's `last_updated`, bilingual `keywords`
      (Spanish + English, e.g. `documentación de reglas` / `rules documentation`, `formato de regla`
      / `rule format`, `docs location`, `duplicación`), and
      `paths: [docs/business-rules/README.md, docs/harness-rules/README.md]` — exactly those two
      files, no glob. Add `detect` with `pattern: '### Enunciado'` and a `message` that starts with
      `HR-DOCS-001 (blocking):` and names
      `.claude/skills/<catalog>-guard/references/format.md` as the correct home. The `pattern` is a
      LITERAL SUBSTRING matched with `String.includes` — a regex would never match; see `design.md`
      D3. Verify the frontmatter against `docs/harness-rules/_schema.json`.
- [x] 5.2 Write the rule body `## HR-DOCS-001 — <título corto en español>` with the EM-DASH `—`
      (U+2014) separator, the metadata table (`Estado: active`, `Severidad: blocking`, `Origen`
      citing this change), `### Enunciado`, `### Casos exhaustivos` (a decision matrix with at least
      one SÍ row and one **NO** row — e.g. editing the file table is allowed, pasting a rule template
      is not) and `### Anchor patterns` describing the same pattern the `detect` declares. Omit
      `### Implementa` unless every backticked path in it resolves on disk (`hr:validate` exits 2
      otherwise). Follow `.claude/skills/harness-rules-guard/references/format.md` exactly. Verify
      the section set against that reference.
- [x] 5.3 Run `pnpm hr:generate && pnpm hr:validate`. Verify `hr:validate` exits `0`, and confirm
      `blueprint/harness-rules-index.json` now carries `byId["HR-DOCS-001"].detect.pattern` and that
      `docs/harness-rules/INDEX.md` gained a row linking to
      `../../blueprint/harness-rules/docs-location.md`.
- [x] 5.4 Prove the guard actually blocks: attempt an `Edit` on `docs/harness-rules/README.md`
      inserting a line `### Enunciado`. Verify the tool is refused with the content-guard banner
      citing `HR-DOCS-001`, then confirm a normal edit to the same file (adding a row to its file
      table) still succeeds. Record both outcomes as evidence; leave the file in its clean state.

## 6. Move the project-specific PRD out of the inheritable docs tree

- [x] 6.1 `git mv docs/PRD-RELACIONES-CRUZADAS.md .backlog/docs/PRD-RELACIONES-CRUZADAS.md`
      (creating `.backlog/docs/`). Verify with `git status` that the move is recorded as a rename and
      that `docs/` no longer contains the file.
- [x] 6.2 Update the three frontend citations to the new path:
      `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.graphql.ts:46`,
      `frontend/src/app/domains/admin/apps/biller/billing-run/billing-run.columns.ts:62`,
      `frontend/src/app/domains/admin/apps/biller/billing-run/billing-run.cross-context.spec.ts:15`.
      These are comment-only edits — change no code. Verify with
      `rg -n 'PRD-RELACIONES-CRUZADAS' frontend/` showing three hits, all naming `.backlog/docs/`.
- [x] 6.3 Update the backlog task files that cite the path in their `Files to touch` lists —
      `.backlog/tasks/t-4*`, `t-4.1*`, `t-4.3*`, `t-4.4*`, `t-22*` — and the sentence in T-4's
      description that names it. Edit the task FILES only; change no task status, label, or board
      state. Verify with `rg --hidden -n 'docs/PRD-RELACIONES-CRUZADAS' .backlog/` returning nothing.
- [x] 6.4 Confirm the sweep is complete and correctly scoped:
      `rg --hidden -n 'PRD-RELACIONES-CRUZADAS' --glob '!openspec/changes/archive/**' --glob '!packages/cli/src/templates/**'`
      shows every remaining hit pointing at `.backlog/docs/`. The 7 hits under
      `openspec/changes/archive/**` are HISTORICAL RECORD and MUST NOT be rewritten — an archived
      change correctly describes the path as it was when it was archived. `rg` skips dot-directories
      without `--hidden`, so `.backlog/` is invisible if you omit the flag.

## 7. Regenerate the CLI scaffold mirror

- [x] 7.1 Run `node scripts/packager/publish.mjs` (there is NO npm alias for it — do not look for
      one) and commit the resulting changes under `packages/cli/src/templates/`. Verify with
      `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` returning
      empty after the commit — that is the exact command
      `.github/workflows/cli-template-drift-check.yml` runs on any PR touching `docs/**` or
      `.claude/**`.
- [x] 7.2 Confirm the mirror reflects the intended new state: the emitted
      `packages/cli/src/templates/monorepo/docs/` no longer contains `PRD-RELACIONES-CRUZADAS.md`,
      its `docs/{business,harness}-rules/README.md` are the shrunk versions, and
      `packages/cli/src/templates/monorepo/blueprint/harness-rules/docs-location.md` is present. Verify
      by listing those paths.

## 8. Verification gates (each with evidence)

- [x] 8.1 Run `pnpm br:validate` and record the exit code. Verify it exits `0`; if it exits `2`,
      a `### Implementa` path stopped resolving and must be fixed before proceeding.
- [x] 8.2 Run `pnpm hr:validate` and record the exit code. Verify it exits `0`.
- [x] 8.3 Run `pnpm test:packager` (the declared test command for this task). Verify every test
      passes, in particular the `INDEX.md` `- Generado:` sentinel assertion
      (`scripts/packager/monorepo-mirror-artifacts.test.mjs:113-122`) and the dangling-link assertion
      over the emitted HR `INDEX.md` (`:187-201`), which now has to resolve the new
      `docs-location.md` link.
- [x] 8.4 Run prettier over the changed files in `backend/` and `frontend/` only. `scripts/` sits
      outside `PRETTIER_WORKSPACES` — do NOT run prettier across `scripts/`, and do not reformat
      `docs/`, which is kept with manual wrap (root `README.md`, "Convenciones"). Verify the diff
      contains no unrelated reformatting.
- [x] 8.5 Run `pnpm hr:lint-barrels` if the frontend files were touched beyond comments. If the only
      frontend change is the comment path (task 6.2), state that and skip. Verify by inspecting
      `git diff -- frontend/`.
- [x] 8.6 Walk the six acceptance criteria of backlog task T-7 and record evidence
      (`file:line` or command output) for each: (1) the placement criterion is written down;
      (2) no format section is duplicated between either `docs/<x>-rules/README.md` and its skill's
      `format.md`; (3) `CLAUDE.md` and the root `README.md` point at the new place;
      (4) `_schema.json` is unmoved and `br:validate` / `hr:validate` pass; (5) `pnpm test:packager`
      passes and the mirror reflects the new state; (6) the guard exists and was demonstrated to
      block (task 5.4). Verify by producing that six-row evidence table in the PR description.

## 9. Independent review (fresh context, not the implementer)

- [x] 9.1 SPEC CONFORMITY pass, run in FRESH context by a READ-ONLY verifier (Read/Grep/Glob plus
      Bash for the gate commands; it never edits). Walk EVERY requirement and scenario in
      `openspec/changes/split-rules-docs-by-reader/specs/documentation-conventions/spec.md` and
      classify each as implemented, partial, or missing, citing `file:line` evidence. Checked boxes
      in this file are self-reported and do not count. Pay particular attention to the "unique
      paragraph" scenario: sample at least five sections from the 1.5 and 2.2 mapping tables and
      confirm the content really landed where the table claims. Any partial or missing item goes back
      to implementation BEFORE 9.2 runs.
- [x] 9.2 `judgment-day` (dual blind review) in FRESH context over the full diff. T-7 is
      `tier:complex`, so the verification gate is the two-judge protocol
      (`.claude/skills/judgment-day/SKILL.md`), NOT a single `/code-review` pass. The judges must
      also weigh whether any unique paragraph was lost in the relocation, not only whether the
      remaining text is correct. Fix every confirmed finding before the PR. The conformity addendum
      of the direct path does not apply here: task 9.1 already checks conformity against the delta
      spec. No security-review task is scheduled: the diff touches
      no authentication/authorization path, no secret or env handling, no public endpoint, no upload,
      no raw query and no crypto/token/session code.
- [x] 9.3 Open the PR to `main` from `docs/rules-format-location`, with the 8.6 evidence table and
      the 1.5 / 2.2 coverage mappings in the description. Verify the CI drift check passes — it is
      the gate that catches an uncommitted mirror.

## 10. Deferred, deliberately not done here

- [x] 10.1 Record in the PR description (not as work) that the HR skill still has no
      audit-interpretation guide while BR has one
      (`.claude/skills/business-rules-guard/references/audit.md`, 287 lines). Writing
      `.claude/skills/harness-rules-guard/references/audit.md` is NEW content, not relocation, and is
      out of scope for this change; its entry point when it is picked up is
      `.claude/skills/harness-rules-guard/SKILL.md` plus `scripts/harness-rules/audit.ts`. Do not
      write it here. No `/business-rules:promote` task follows this change — the proposal declares no
      rule actions — and there is no `/harness-rules:promote` lifecycle to schedule.
