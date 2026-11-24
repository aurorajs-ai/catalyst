## Context

See proposal.md (Why) for the gap. The facts that shape the approach, measured on 2026-11-01:

- **Business rules are the path-scoped safety layer.** `.claude/hooks/business-rules-injector.ts`
  (PreToolUse on Write/Edit) injects the rules whose `paths` globs match the edited file, from the
  `byPath` index of `blueprint/business-rules-index.json` (286 patterns), at most three, `blocking`
  first; `inject-prompt-context.ts` adds rules matched by prompt text. A rule states a law that limits
  one or more processes; it never describes the user's path through screens.
- **`CONTEXT.md` has no runtime.** Only the root `CLAUDE.md` instruction («check `blueprint/<bc>/CONTEXT.md`
  if it exists») reaches it; no hook injects it and no script validates it. The CLI does not generate
  it (`packages/cli/src/ai/domain/reader.ts` reads a different `.ai/CONTEXT.md`).
- **Two of its sections duplicate or blur other owners.** `tools` «Key Business Rules» restates the
  mailbox rules of `blueprint/tools/business-rules/mailbox.md`; `iam` «Main Flows» mixes a law
  (no privilege escalation, `BR-IAM-ROLE-004`), handler orchestration and user-visible steps.
- **The manual is the only source of the help-center assistant.** Its design (branch `task/T-338`,
  D5/D15) answers only from permission-filtered manual sections, defers business rules and rejects
  source code. The catalog is therefore an authoring input, never a runtime input.
- **Precedent for a declarative per-BC file beside the manual:** the assistant design (D12) puts
  `blueprint/<bc>/manual/actions.yaml` next to the chapters, compiled and validated against navigation.
- **The CLI reads only `*.aurora.yaml` under `blueprint/<bc>/`** (`packages/cli/src/sheets/sync/yaml-to-sheet.ts:84`),
  so a sibling `processes.yaml` does not reach the generator.
- **Gates already in place:** `evaluateAcceptanceGate` (`scripts/backlog/close.ts:1534`) refuses to
  open the pull request of a dispatched attempt while an acceptance criterion is unticked; the root
  `CLAUDE.md` requires the same tick on the interactive path. `HUMAN_REVIEW_PATHS`
  (`scripts/backlog/guards.ts`) marks a pull request for human review when its diff reaches a soft path.

## Goals / Non-Goals

**Goals:**

- One owner per question: rules own the laws, the catalog owns the processes, the manual owns the
  narrative, `CONTEXT.md` owns developer context.
- Every reference in the catalog is checkable by a script; the only free text is the `goal` sentence.
- The catalog stays current on every path (direct, SDD, `local`, `frontier`) through gates that
  already exist, with a human approving each change.

**Non-Goals:**

- Injecting processes into the context by path. No incident asks for it; `business-rules-injector.ts`
  is left as is.
- Modelling branches inside a process. A condition is a law and belongs to a rule the process cites.
- Binding a step to a YAML operation (`create`, an `additionalApis` path). Rejected below (D3).
- Migrating the 18 non-pilot `CONTEXT.md` files in this change.

## Decisions

### D1. A body-level YAML file per BC, not a frontmatter

`blueprint/<bc>/processes.yaml` holds the list as the body of its own file. A frontmatter is metadata
about a document; the process list is the content, so a Markdown frontmatter would put two documents
in one file. YAML keeps it declarative (golden rule 1) and machine-checkable.

```yaml
processes:
  - id: grant-access
    goal: Una persona entra en la aplicacion y solo ve lo que su rol permite.
    steps:
      - { screen: iam.role, optional: true }
      - { screen: iam.tenant, optional: true }
      - { screen: iam.account }
    rules: [BR-IAM-ROLE-004, BR-IAM-ACCOUNT-007]
    status: active
```

Alternatives: frontmatter of `CONTEXT.md` (rejected: content as metadata); a process spec per
capability in `openspec/specs/` (rejected: 62 % of tasks never update a spec, and a spec covers one
capability); a living PRD synced by deltas (rejected: a second current-state source next to specs,
and one PRD spans several BCs — IAG7 touches `tools`, `iam` and the portal).

### D2. Identity and citation

`id` is kebab-case English (identifiers in English, content in Spanish, as for business rules),
unique within its BC, cited outside it as `<bc>.<id>` (`iam.grant-access`), the same shape as chapter
ids (`iam.account`). It is fixed for the life of the process: rewording the manual title never breaks
a link. A retired id is never reused.

### D3. A step names a screen only

A step declares `screen` (a `<bc>.<module>` present in the BC navigation tree) and optionally
`optional: true`. Order is the list order. The step's narrative (fields, buttons) is the manual's.
Binding a step to a YAML operation was considered: it only detects an operation that disappears, not
the frequent case of an operation that changes behavior; it must understand per-layer
`excludedOperations`; and screen-specific actions (copying the permissions of one role to another)
are not YAML operations. With no incident behind it, it is left out (golden rule 3).

### D4. One-way relation to business rules

A process cites rules by id in `rules`; a rule never cites a process. Two-way references drift. The
reverse view, if ever needed, is computed by the index generator, as `byPath` is today. The rule stays
the only owner of its statement; the catalog never restates it.

### D5. The manual narrates each process through a marker

The H2 of the chapter that narrates a process carries `<!-- process: <id> -->`, like the video
marker. The process is narrated in the chapter of the screen where it starts (the existing «Processes
across several screens» rule of `catalyst-user-manual`), linking the sections of the other screens.
The coverage check becomes deterministic: every `active` process has exactly one marker in each
language of the BC manual; a marker naming an unknown or non-`active` id fails. `planned` processes
need no marker; `retired` ones must have none.

### D6. Validation: catalog checks in a validator, coverage in the manual compile

A validator (`scripts/processes/validate.ts`, `pnpm processes:validate`) checks the catalog on its
own: schema (only the declared keys), unique ids, screens in the navigation tree, rule ids in the
business-rules index (and not `derogated`). `pnpm manual:compile` checks the markers (D5), because it
already parses every chapter. The validator runs where `br:validate` runs in CI. Test strategy:
test-first with `node --test` through `tsx` (`pnpm test:processes`), as the other tooling scripts;
the marker checks extend the compile tests (`pnpm test:manual`).

### D7. `CONTEXT.md` keeps developer prose only

Purpose, Dependencies, Technical Notes and gotchas stay. «Key Business Rules» is removed: each entry
covered by the catalog is deleted; an entry the catalog does not cover becomes a `proposed` rule
through `/business-rules:promote` (declared in the proposal's `Nuevas`), so nothing is dropped
silently. «Main Flows» is split: the user path goes to `processes.yaml`, a law to a rule, the
orchestration to Technical Notes. The root `CLAUDE.md` «Bounded Context Documentation» section names
both files.

### D8. Drafting and keeping it current: a skill, three deterministic triggers, review as approval

The model drafts and updates processes with the `processes-guard` skill (format, sources, how to judge whether a diff
changes a process). No hook writes or judges: a script cannot tell a label change from a flow change.
The skill is loaded by:

1. a path rule `.claude/rules/route-processes.md` (`paths: blueprint/*/processes.yaml`), so anyone who
   opens the file loads the skill — secondary, it covers hand edits outside a task;
2. an acceptance criterion that `catalyst-backlog` adds to every task labelled `bc:<bc>`:
   «Procesos y reglas de negocio de `<bc>` revisados: procesos con `/processes:check`, reglas con
   `/business-rules:check` — sin cambios | actualizados <ids>».
   The existing close gate enforces the tick (dispatched: `evaluateAcceptanceGate`; interactive: the
   `CLAUDE.md` tick rule). One criterion covers both living catalogs because the owner asked for one
   closing review, not two. Each catalog keeps its own skill and command family, with the same names:
   the new `processes-guard` skill with `/processes:check` and `/processes:document` owns the process
   catalog; the existing `business-rules-guard` skill with `/business-rules:check` (which already
   validates a branch, a pull request or the working tree) and `/business-rules:document` owns the
   rules. No third skill orchestrates
   them: the criterion is the orchestration, and a combined skill would be one more mechanism over two
   owners;
3. a `## Processes affected` section of SDD proposals (rule in `openspec/config.yaml`), next to
   `## Business rules affected`.

Approval is the pull request: `blueprint/*/processes.yaml` joins `HUMAN_REVIEW_PATHS`, so a dispatched
worker proposes without blocking and a person approves by merging. No `proposed` state is needed;
states are `planned | active | retired`. A PRD's processes enter as `planned` when the PRD is
decomposed (`catalyst-backlog` PRD planning loop) and become `active` with the piece that ships them.

### D9. Bootstrap per BC with one command

`/processes:document <bc>` reads the navigation tree, the manual chapters, the PRDs of the dossier,
«Main Flows» and the BC rules; writes `processes.yaml`; migrates `CONTEXT.md` (D7). One run per BC,
one pull request each. Pilots `tools` and `iam`: their manuals already narrate processes («Dar acceso
a una persona a la aplicación», «Dar de alta un campo personalizado de principio a fin»), so the
draft can be checked against real chapters and the markers added in the same run.

### D10. Architectural artifact gate

1. **Reason:** processes have no current-state owner; the coverage check of the manual ran empty for
   `tools` and `iam` (proposal, Why).
2. **Conflicts:** business rules own laws (kept, cited); `openspec/specs` own SDD capability detail
   (untouched); the PRD owns intent (kept, feeds `planned`); `CONTEXT.md` loses only the sections that
   duplicated other owners; the assistant keeps reading only the manual.
3. **Impact:** a new file kind per BC, a validator in CI, one acceptance criterion on every `bc:`
   task, one proposal section, one soft path; shipped to installed projects through the CLI monorepo
   templates beside the business-rules skill and commands.
4. **Documentation for future AI runs:** the skill holds what belongs in a process and what does not
   (narrative → manual, conditions → rules); `docs/processes/README.md` orients and links the skill
   without copying its format (the HR-DOCS-001 principle, though that rule's paths do not cover it);
   the skill registry and the root `CLAUDE.md` point to it.
5. **Consent:** given by the owner in the exploration of 2026-11-01, for the shape above.

## Risks / Trade-offs

- [The acceptance criterion becomes a box ticked without looking] → the judge of Medium/Complex
  tasks checks it against the diff; a process change found after merge is an incident that tightens
  the skill, not a new gate.
- [A BC with no navigation tree screens (backend-only BC) has processes with no screen] → none
  measured; a process needs at least one screen, and a BC without screens declares no processes.
- [The marker check fails a BC whose manual is not written yet] → the check runs only for BCs that
  have a manual folder; `active` processes of a BC without manual are reported, not failed, until
  its first `/manual:write`.
- [Installed projects receive a new mechanism] → shipped empty: no `processes.yaml` until the owner
  runs `/processes:document`.

## Migration Plan

1. Validator, skill, rule, command, backlog and OpenSpec wiring, templates.
2. Pilot `tools`, then `iam`: one `/processes:document` run and pull request each, with the markers in
   their manual chapters.
3. The other BCs on demand, one run each. Rollback: delete `processes.yaml` and revert the wiring;
   no runtime depends on it.

## Open Questions

- Value of `openspec/specs` next to processes, business rules and the manual. Evaluated with data
  once the catalog is in use; it does not change this design (the only SDD touch is one proposal
  section).
