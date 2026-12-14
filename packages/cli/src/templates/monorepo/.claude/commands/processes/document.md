---
name: 'PROCESSES: Document'
description: Draft the process catalog of a bounded context and migrate its CONTEXT.md.
category: Processes
tags: [processes, catalog, bootstrap, context]
---

Skill: `.claude/skills/catalyst-processes-guard/SKILL.md` — read it before running this command.

Draft `blueprint/<bc>/processes.yaml` from the evidence of one bounded context, migrate its
`CONTEXT.md` and add the manual markers. One run per BC, one pull request per BC.

**Input**: `<bc>` (kebab-case), a directory of `blueprint/`.

**Steps**

1. **Gather the evidence** (delegate the reading when it is large)

   - Navigation tree: `frontend/src/app/domains/admin/apps/<bc>/<bc>.navigation.ts` (the screens).
   - Guided actions: `blueprint/<bc>/actions.yaml` (the ids a step references).
   - Manual chapters: `blueprint/<bc>/manual/<lang>/*.md`, for every language.
   - Dossier PRDs: `pnpm manual:dossier <bc>`.
   - `blueprint/<bc>/CONTEXT.md`, every section.
   - Business rules: `blueprint/<bc>/business-rules/*.md` and `blueprint/business-rules-index.json`.

2. **Draft the catalog** following the skill (format, lifecycle, what is a process and what is not)

   - One process per user goal that crosses screens, with ordered steps, each `{ action, optional? }`, `action` being the id of a guided action of `blueprint/<bc>/actions.yaml`. When a step has no action, declare it there (an `open` action with a label for every language of the bounded context's manual) as part of the draft.
   - `goal` in Spanish, one sentence; `id` kebab-case English.
   - `rules`: only existing, non-derogated rule ids that limit the process; a rule that only
     describes presentation (layout, order, tabs) is not cited.
   - An action of another BC is narrated in the manual, never declared as a step.
   - `status: active` only when `actions.yaml` declares every step action; a process decided in a PRD but
     not shipped is `planned`. Never mark `active` a process that references an undeclared action.

3. **Migrate `CONTEXT.md`** (design D7)

   - Remove «Key Business Rules». An entry covered by an existing rule: delete it. A technical fact
     (a hash, a signature, a storage detail): move it to Technical Notes. An entry about a module
     that is declared but not implemented, or a behavior the YAML declares but no code enforces: keep
     it in Technical Notes as declared intent, with no rule. An entry the code contradicts: drop it, or
     restate the true fact in Technical Notes when it is a gotcha, and list it in the report with
     file:line evidence. Any other entry no rule covers: do not drop it silently; list it under `Nuevas` in the
     report of this command, for whoever writes the proposal or the pull request description, so it
     follows the `/business-rules:promote` flow.
   - Split «Main Flows»: a flow that reaches a business end through one or more screens goes to
     `processes.yaml`; a law goes to a rule (existing id in `rules`, or `Nuevas` as above); handler
     orchestration goes to Technical Notes. A flow with no screen (an API, a headless job) goes to
     Technical Notes only; its visible effect, if any, belongs to the manual (see the skill, «What a
     process is»). When a flow moves to Technical Notes, replace each law sentence with the id
     of its rule, or list it under `Nuevas`.
   - Sweep every other section (Purpose, Modules, Dependencies, Technical Notes, the capability and
     gotcha sections) sentence by sentence for laws: a behavior the system enforces on users or data
     (a rejection, a uniqueness, an encryption or a value never returned, a state transition, a
     permission check). Each law takes the same branch as a «Key Business Rules» entry: covered by a
     rule → replace the sentence, or its law clause, with the rule id, or delete it; a technical fact →
     it stays; declared but not enforced → declared intent; contradicted by the code → drop it or
     restate the true fact, with file:line in the report; anything else → `Nuevas`, and the law
     leaves `CONTEXT.md` (a handler description of the same behavior stays as orchestration).
     Developer facts stay as they are: where the code lives, which port to inject, how to wire it,
     gotchas. Edit the least text that removes the law, in current-state voice.
   - Keep every section; only the sentences above change.

4. **Add the markers**

   For each `active` process, put `<!-- process: <id> -->` on its own line under the H2 that narrates
   it, in the chapter of the screen of its first mandatory step (the `route` the dossier gives that step), in every language of the manual. If no section
   narrates an `active` process, write it with `/manual:write` conventions or leave the process
   `planned` and say so.

5. **Validate**

   ```bash
   pnpm processes:validate
   pnpm manual:compile
   node scripts/packager/publish.mjs
   ```

   Both checks must pass before the pull request. The packager mirrors `processes.yaml`, `CONTEXT.md`
   and the manual into `packages/cli`; commit that diff in the same pull request.

6. **Present for review**

   Show the user the catalog, the `CONTEXT.md` diff and the list of rules declared as new; the pull
   request review is the approval. Open one pull request per BC.

**Guardrails**

- Declare nothing the evidence does not support; a doubtful process stays out of the draft and is
  listed in the report.
- Do not create or edit business-rule files here; new rules follow `/business-rules:promote`.
- Do not write a process for a BC without navigation screens.
- Catalog text is Spanish only in `goal`; everything else is identifiers.
