---
name: catalyst-processes-guard
description: >
  Guards and guides the business-process catalog of a bounded context (`blueprint/<bc>/processes.yaml`).
  Trigger: adding, changing or retiring a process («proceso de negocio»); opening or editing a
  `processes.yaml`; judging whether a diff changes a process; closing a `bc:<bc>` task (process review
  criterion); a `## Processes affected` section in a proposal; a PRD decomposed into `planned`
  processes; any `/processes:*` command (`/processes:check`, `/processes:document`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: 'Mentioning proceso de negocio, processes.yaml, /processes:check, /processes:document, process catalog, files under blueprint/<bc>/processes.yaml.'
  triggers:
    - processes.yaml
    - proceso de negocio
    - process catalog
    - catálogo de procesos
    - processes:check
    - processes:document
    - Processes affected
---

## When to Use

- Creating, editing or retiring a process in `blueprint/<bc>/processes.yaml`.
- Judging whether a diff (branch, pull request, working tree) changes a process: `/processes:check`.
- Bootstrapping the catalog of a bounded context (BC) from its evidence: `/processes:document <bc>`.
- Ticking the acceptance criterion «Procesos y reglas de negocio de `<bc>` revisados» of a `bc:<bc>` task.
- Writing the `## Processes affected` section of an SDD proposal.
- Decomposing a PRD whose flows are new processes (they enter as `planned`).

Orientation map: `docs/processes/README.md` (it carries no format; the format lives here).

## What a process is

A **process** is the ordered set of actions that takes the business to a state with value of its own
(granting a person access: optionally prepare a role, optionally create a tenant, then create the
account; the person can now sign in). A user or a service account starts it. An **action** is one
operation of the system; it has value only as part of a process.

The business end separates a process from an action; the number of actions or of screens does not.
A state is a business end when it passes these three tests:

- It is written as a state reached, not as an activity: «un proveedor queda dado de alta», not
  «rellenar la ficha del proveedor».
- Someone in the business asks for it by name, without naming screens, records or buttons. The
  business asks for «acceso para María», never for «un rol».
- The work can stop there: someone can now do something they could not do before, and no further
  action is needed to collect that value. A role with no account fails (it only serves the next
  action); an account with its role passes.

A business end may be the entry of another process (`plan-campaign` ends where `record-production`
starts): the work changes hands or moment at that point.

The format below declares the path of a process as guided actions. Work the system does with no person
(a scheduled job, a service account) enters the catalog and the manual by its visible effect, never
by its mechanism:

| The automatic work... | Where it goes |
| --- | --- |
| Has a human part: a person configures it, supervises it or receives its result | A process that declares the human part; the automatic work is its starting point or the result the person checks, never a step (`sap-integration.extract-business-object`, `business-partner-portal.review-supplier-invoice`) |
| Changes data the user sees, with no human part | No process; one sentence in the manual chapter of the screen where the result shows |
| Has no visible effect | Neither catalog nor manual; `CONTEXT.md` Technical Notes |

The catalog is the current-state owner of that sequence. One owner per question:

| Question | Owner |
| --- | --- |
| Which goals exist, over which actions, in which order | `blueprint/<bc>/processes.yaml` |
| How the user does it (fields, buttons, screenshots) | The manual (`blueprint/<bc>/manual/`) |
| A law that limits it (condition, branch, limit, cascade) | A business rule (`blueprint/<bc>/business-rules/`) |
| Why the code is shaped as it is (orchestration, gotchas) | `blueprint/<bc>/CONTEXT.md` (developer prose only) |

Test for each sentence you are about to put in a process:

- Describes an action of a screen and its position in the path → process step.
- Describes how the screen looks or what to click → manual.
- Starts with «if / cannot / only when / at most» → business rule, cited from `rules`; never a branch
  or a step of the process.
- Describes handlers, sagas, tables → `CONTEXT.md` Technical Notes.

## Format

`blueprint/<bc>/processes.yaml`. The only top-level key is `processes`; a BC without the file declares no
processes. Each process has exactly the keys `id`, `goal`, `steps`, `rules`, `status`; each step has
`action` and optionally `optional: true`, nothing else (an unknown key fails validation).

```yaml
processes:
  - id: grant-access
    goal: Una persona entra en la aplicación y solo ve lo que su rol permite.
    steps:
      - { action: create-role, optional: true }
      - { action: create-tenant, optional: true }
      - { action: create-account }
    rules: [BR-IAM-ROLE-004, BR-IAM-ACCOUNT-007]
    status: active
```

- `id`: kebab-case English, unique within the BC, cited outside it as `<bc>.<id>` (`iam.grant-access`),
  the same shape as chapter ids. Fixed for the life of the process: rewording the manual title never
  changes it. The id of a `retired` process is never reused.
- `goal`: one sentence in Spanish (the language of the business rules). Identifiers in English,
  content in Spanish: do not harmonize.
- `steps`: non-empty, ordered; list order is the order. `action` is the kebab-case id of a guided action of
  `blueprint/<bc>/actions.yaml` of the same BC (see `catalyst-user-manual`); the kind of the step (open or
  create) is the `kind` of that action, so a step carries no verb of its own. While the process is `active`
  the id must be declared in that file (a BC without it has no ids); a `planned` or `retired` process only
  needs the kebab-case id, because an action requires an existing screen and a `planned` process precedes
  it. A step that needs an action no screen of the BC declares yet is drafted by declaring that action in
  `actions.yaml` (an `open` action with a label for every language of the bounded context's manual). An action of another BC (where the result
  shows up) is narrated in the manual, never declared as a step. Do not bind a step to a YAML operation
  (`create`, an `additionalApis` path); that was rejected in the design for lack of an incident.
- `rules`: business-rule ids (possibly `[]`) that limit the process. They must exist in
  `blueprint/business-rules-index.json` for every status; an `active` process may not cite a `derogated`
  rule (a `retired` one may cite a rule derogated after it). A rule that only describes presentation
  (layout, order, tabs) limits no path and is not cited.
- A process needs at least one action; a BC without guided actions declares no `active` processes.

## Lifecycle

| Status | Meaning | Transition happens when |
| --- | --- | --- |
| `planned` | Decided (in a PRD), not shipped | The PRD is decomposed into tasks (`catalyst-backlog` PRD planning loop) |
| `active` | Shipped; the manual narrates it | The pull request of the piece that ships it flips it; the marker enters the manual in the same change |
| `retired` | No longer exists | The pull request that removes it from the product; keep the entry so its id is never reused |

- Never mark `active` a process that references an action `actions.yaml` does not declare.
- `planned` needs no marker in the manual; `retired` must have none.

## Relation to business rules (one-way)

A process cites rules by id in `rules`; a rule never cites a process (two-way references drift). The
rule is the only owner of its statement: the process never restates it. If a condition changes what
the user may do in the process, write or find the rule and cite it.

## The marker in the manual

The H2 of the manual chapter that narrates a process carries `<!-- process: <id> -->` on its own line.
The process is narrated in the chapter of the screen of its first mandatory step, linking the sections of the other
screens (see `catalyst-user-manual`, «Processes across several screens»). `pnpm manual:compile` enforces
it per language of a BC with a manual: every `active` process has exactly one marker; a marker for an
unknown or non-`active` id fails. An `active` process in a BC with no manual folder is a warning until
its first `/manual:write`.

## Judging whether a diff changes a process

Read the diff of the touched BCs (`blueprint/<bc>`, its backend and frontend folders) and ask, in this
order:

| The diff... | Changes a process? |
| --- | --- |
| Adds or removes a screen (navigation item, module) that a user path crosses | Yes: add/remove a step or a process |
| Changes the order in which screens are reached | Yes: reorder steps |
| Makes a step optional or mandatory | Yes: toggle `optional` |
| Introduces a rule that limits a path | Yes: add the rule id to `rules` (the rule itself goes through `/business-rules:*`) |
| Ships a `planned` process | Yes: flip it to `active` and add the marker |
| Changes a label, a field, a column, a validation message, styling | No |
| Changes behavior inside one screen without changing the path | No (manual and rules, not the catalog) |

When in doubt, the question is: «would a person following the manual reach their goal through a
different sequence of screens?». Yes → the catalog changes. Report the outcome as
`sin cambios | actualizados <ids>`.

## Keeping it current (three triggers)

1. The path rule `.claude/rules/route-processes.md` loads this skill when `blueprint/*/processes.yaml` is
   opened (secondary: it covers hand edits outside a task).
2. Every `bc:<bc>` task carries the criterion «Procesos y reglas de negocio de `<bc>` revisados:
   procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados
   <ids>». Tick it with the outcome before opening the pull request.
3. SDD proposals declare `## Processes affected` before `## Business rules affected` (`None` allowed).

**Approval is the pull request.** `blueprint/*/processes.yaml` is a soft path: a dispatched worker changes
it without stopping and the pull request is marked for human review; the merge is the approval. There
is no `proposed` state.

## Commands

| Command | Function |
| --- | --- |
| `/processes:check [args]` | Validates a branch, pull request or the working tree against the catalog and reports `sin cambios \| actualizados <ids>` |
| `/processes:document <bc>` | Drafts the catalog of a BC from its evidence and migrates its `CONTEXT.md` |

```bash
pnpm processes:validate   # schema, unique ids, actions in actions.yaml (active), rules in the index
pnpm manual:compile       # marker coverage per language
pnpm manual:dossier <bc>  # the dossier holds the BC processes
pnpm test:processes       # validator tests
```

`pnpm processes:validate` passes on a repository with no `processes.yaml`. Run it, and
`pnpm manual:compile`, after any catalog change; do not commit while either fails.

## Anti-patterns

1. Putting a condition or a branch in a process. It is a law: a rule cites it, the process cites the rule.
2. Copying a rule statement, a field list or a button sequence into a process or its `goal`.
3. Changing an `id` or reusing a `retired` one.
4. Marking `active` without a declared action or without the marker in every language.
5. Listing every conceivable flow up front. Add a process when a business end exists or is
   decided in a PRD.
6. Citing a process from a business rule.
7. Adding keys (`operation`, `actor`, `branches`) the schema does not declare.
8. Treating the catalog as an input of the help-center assistant: it only reads the manual.
