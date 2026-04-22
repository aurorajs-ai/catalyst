## 1. Author SKILL.md

- [x] 1.1 Create the directory `backend/.claude/skills/catalyst-handler-composer/references/`
- [x] 1.2 Write `backend/.claude/skills/catalyst-handler-composer/SKILL.md` YAML frontmatter
      (`name: catalyst-handler-composer`, `description` with explicit trigger phrases — "compose a
      handler", "writing create/update/find/delete handler", "`@Injectable()` + `main()` method",
      "custom domain operation"; `license: MIT`; `metadata.author: aurora`; `version: '1.0'`)
- [x] 1.3 Write the "When to Use" section listing explicit trigger conditions (handler creation,
      pre-persistence validation, event emission, custom domain action composition)
- [x] 1.4 Write the blocking Pre-flight Checklist table mapping each handler file pattern
      (`*-create-*.handler.ts`, `*-update-*.handler.ts`, `*-find-*-by-id.handler.ts`,
      `*-paginate-*.handler.ts`, `*-get-*.handler.ts`, `*-delete-*.handler.ts`, custom domain
      operation) to the required reference file read
- [x] 1.5 Write the "Where does the logic go?" decision tree (validation / business rule / pre-check
      query → `Handler.main()`; persistence / event emission → `Service.main()`) with a minimal
      iam/tag example
- [x] 1.6 Write the Anti-patterns section enumerating the six explicit smells (CQRS classes,
      CommandBus injection, Value Object construction, `aggregate.commit()`, TS preservation
      markers, hardcoded enum strings) with catalyst alternatives
- [x] 1.7 Write the Naming Conventions table adapted for catalyst (Handler, Service, Resolver,
      Controller, DTO patterns consistent with `catalyst-project-structure`)
- [x] 1.8 Write the Import Order section (Node.js → NestJS → external libs → `@app` / `@api` /
      `@infrastructure` → relative)
- [x] 1.9 Write the Cross-references section with unconditional pointers to
      `catalyst-project-structure` and `catalyst-review-module`, plus conditional pointers to
      `catalyst-field-schema`, `catalyst-nestjs-primitives`, `catalyst-backend-testing` ("when they
      exist, otherwise consult source at `<path>`")

## 2. Author references/create-handler.md

- [x] 2.1 Read the current `backend/src/@app/iam/tag/application/create/iam-create-tag.handler.ts`
      on disk to capture its exact shape
- [x] 2.2 Write `backend/.claude/skills/catalyst-handler-composer/references/create-handler.md` with
      sections "When it applies", "Canonical signature", "Decorators (`@ApplySchema` +
      `@EmitEvent`)", "Typical `main()` body", "Expected errors (`ConflictException`,
      `ValidationException`)", "Pre-persistence validation placement", "Archetype-specific
      anti-patterns"
- [x] 2.3 Inline the real `IamCreateTagHandler` code with annotations on the role of each decorator,
      parameter, and call
- [x] 2.4 Add an example of pre-create validation (duplicate check via repository query) and explain
      exactly where it sits within `main()` relative to the service call

## 3. Author references/update-handler.md

- [x] 3.1 Read the current `iam-update-tag-by-id.handler.ts` on disk to capture its exact shape
- [x] 3.2 Write `references/update-handler.md` with sections "When it applies", "Canonical
      signature", "Decorators (`@ApplySchema` + `@EmitEvent`)", "`Obj.diff()` pattern",
      "`NotFoundException` handling", "Expected errors", "Archetype-specific anti-patterns"
- [x] 3.3 Inline the real `IamUpdateTagByIdHandler` code with the `Obj.diff()` delta calculation
      pattern and `HandlerMeta` flow annotations

## 4. Author references/read-handler.md

- [x] 4.1 Read the current `iam-find-tag-by-id.handler.ts` and `iam-paginate-tags.handler.ts` on
      disk to capture their exact shapes
- [x] 4.2 Write `references/read-handler.md` covering all three read archetypes (findById, get,
      paginate), the `@Format` decorator, `QueryStatement` usage with `include` for relations, and
      pagination response shape
- [x] 4.3 Inline the real `IamFindTagByIdHandler` and `IamPaginateTagsHandler` examples with
      annotations
- [x] 4.4 Add a short cross-reference paragraph pointing to the source of `QueryStatement` and
      criteria builders (conditional: to `catalyst-field-schema` skill once it exists, otherwise to
      the source file path)

## 5. Author references/delete-handler.md

- [x] 5.1 Read the current `iam-delete-tag-by-id.handler.ts` on disk to capture its exact shape
- [x] 5.2 Write `references/delete-handler.md` with sections "When it applies", "Canonical
      signature", "Decorators (`@EmitEvent`)", "`NotFoundException` pattern", "Cascading
      considerations", "Archetype-specific anti-patterns"
- [x] 5.3 Inline the real `IamDeleteTagByIdHandler` code with annotations

## 6. Author references/custom-domain-operation.md

- [x] 6.1 Search for non-CRUD handlers under `backend/src/@app/` (grep for application subfolders
      whose names are not in `{create, find, get, paginate, update, delete}`); if at least one
      exists, use it as anchor
- [x] 6.2 Write `references/custom-domain-operation.md` with sections "What counts as a custom
      domain operation" (provision, cancel, approve, reject, activate, …), "Structure under
      `application/<operation>/`", "Naming pattern `[Pkg][Action][Entity]Handler`", "Dispatch path
      (resolver/controller calls `handler.main()` directly; no CommandBus)"
- [x] 6.3 Include a real anchored example (if 6.1 found one) or a synthesized example with an
      explicit "no real anchor in catalyst today — update this when a domain operation lands" note

## 7. Refactor catalyst-review-module for coherence

- [x] 7.1 Edit `backend/.claude/skills/catalyst-review-module/SKILL.md`: remove the lines that
      reference `.claude/skills/aurora-criteria/SKILL.md` and
      `.claude/skills/aurora-additional-apis/SKILL.md` (no counterpart in catalyst backend)
- [x] 7.2 Edit `backend/.claude/skills/catalyst-review-module/SKILL.md`: add a reference to
      `catalyst-handler-composer` in the "Load Applicable Skills" section, guarded by "when the
      module has handlers"
- [x] 7.3 Grep `backend/.claude/skills/catalyst-review-module/SKILL.md` for CQRS vocabulary
      (`execute()`, `CommandHandler`, `QueryHandler`, `commandBus`, `Value Object`,
      `aggregate.commit`). For each match outside an explicit anti-pattern section, rewrite in
      catalyst vocabulary (`main()`, `@Injectable()`, `FieldSchema`, `@EmitEvent`, direct handler
      call)

## 8. Register the skill in CLAUDE.md

- [x] 8.1 Edit `backend/CLAUDE.md`: add a row to the "Skills (Auto-invoke based on context)" table —
      Context column = "Composing a handler (create/update/find/delete/custom domain op) in
      `@app/*/application/*/`"; Read This File column =
      `.claude/skills/catalyst-handler-composer/SKILL.md`
- [x] 8.2 Edit the "Project Skills Index" one-liner at the bottom of `backend/CLAUDE.md` to include
      `skills/catalyst-handler-composer:{SKILL.md,references/create-handler.md,references/update-handler.md,references/read-handler.md,references/delete-handler.md,references/custom-domain-operation.md}`

## 9. Regenerate REGISTRY.md

- [x] 9.1 Invoke the `catalyst-update-skill-registry` skill to regenerate
      `.claude/skills/REGISTRY.md` from disk
- [x] 9.2 Open `.claude/skills/REGISTRY.md` and confirm the new entry for
      `catalyst-handler-composer` appears under the backend scope with correct description and path;
      confirm the count of entries equals the count of `SKILL.md` files on disk

## 10. Verification

- [x] 10.1 Open each `references/*.md` and diff its inlined example against the current on-disk
      contents of the referenced handler file; reconcile any mismatch
- [x] 10.2 Grep `SKILL.md` and all `references/*.md` for residual CQRS vocabulary (`CommandHandler`,
      `QueryHandler`, `commandBus`, `queryBus`, `Value Object`, `aggregate.commit`,
      `AI-generated code`); confirm every occurrence sits inside an explicitly-marked anti-pattern
      section
- [x] 10.3 Open each reference file from a cold read and confirm the SKILL.md pre-flight checklist
      routes correctly (no orphan references, no missing rows, no broken file paths)
- [x] 10.4 Grep `backend/.claude/skills/catalyst-review-module/SKILL.md` for `.claude/skills/` and
      confirm every referenced path resolves to an existing file on disk
- [x] 10.5 Run `openspec validate catalyst-handler-composer-skill --strict` and confirm the change
      reports as valid

## 11. v2.0 — CLI-first gate and additionalApis workflow

- [x] 11.1 Rewrite `SKILL.md` frontmatter `description`: emphasize that the skill fills in business
      logic inside CLI-generated handlers AND refines `additionalApis` scaffolds, not that it
      creates handler files from scratch; add a "does NOT apply when" clause for tasks that look
      like they want a file created outside the CLI workflow
- [x] 11.2 Add a new top-level section **"Step 0 — CLI-First Gate"** in `SKILL.md`, placed BEFORE
      "When to Use", with an ASCII decision tree covering three branches: standard CRUD (YAML
      `operations` / `excludedOperations` / `excludedFiles` + `catalyst load`), custom endpoint
      (YAML `additionalApis` + `catalyst load` + refine scaffold), hand-write from scratch (STOP and
      surface to user)
- [x] 11.3 Add a preamble to the existing pre-flight checklist in `SKILL.md` clarifying that the
      table applies only when the target file already exists on disk; if it does not exist, go back
      to Step 0
- [x] 11.4 Replace the "Non-CRUD domain operation handler" row in the pre-flight checklist with a
      row whose reference points to `references/additional-apis-workflow.md` (and remove the old
      pointer to `references/custom-domain-operation.md`)
- [x] 11.5 Add anti-pattern #7 to `SKILL.md`: "hand-writing a controller, resolver, or handler file
      the CLI would generate via standard operations or `additionalApis`" with the YAML +
      `catalyst load` alternative
- [x] 11.6 Create
      `backend/.claude/skills/catalyst-handler-composer/references/cli-first-workflow.md`
      documenting: the `catalyst load back module --name=<bc>/<module> --force` command (with `-n`
      and `-f` aliases, plus `--tests`, `--verbose`, `--noGraphQLTypes` flags), the
      `excludedOperations` YAML switch with the full list of recognized operations, the
      `excludedFiles` YAML switch, and the lockfile / `.origin` interaction on regeneration
- [x] 11.7 Create
      `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`
      documenting: the `additionalApis` YAML shape, the three files the CLI scaffolds per entry
      (controller + resolver + handler), the CLI defaults (payload type, auth permission, return
      type, handler body stub), the five refinement phases (payload → auth → return → service
      injection → business logic), the mutation vs query variants, and the conditional branches for
      `hasTenant` / `hasAuditing` / i18n
- [x] 11.8 Anchor `additional-apis-workflow.md` primary example on the real scaffolded files for
      `iam/role/inherit-permissions-role`; include an inline snippet of the CLI templates that
      produced them so the AI sees the exact defaults it is refining
- [x] 11.9 Delete
      `backend/.claude/skills/catalyst-handler-composer/references/custom-domain-operation.md`
      (content consolidated into `additional-apis-workflow.md`)
- [x] 11.10 Update the preamble of `references/create-handler.md`, `references/update-handler.md`,
      `references/read-handler.md`, and `references/delete-handler.md` to read (or equivalent):
      "This reference applies only when the handler file already exists on disk — the CLI generated
      it from a standard operation. If the file does not exist, return to Step 0 of `SKILL.md` and
      route through the CLI first."
- [x] 11.11 Update `backend/CLAUDE.md` Project Skills Index one-liner: replace the
      `custom-domain-operation.md` entry with `cli-first-workflow.md` and
      `additional-apis-workflow.md` in the list of references for `catalyst-handler-composer`
- [x] 11.12 Regenerate `.claude/skills/REGISTRY.md` via the `catalyst-update-skill-registry` skill
      to reflect the updated reference list (no description change; the trigger phrase still
      matches)
- [x] 11.13 Run Prettier on every modified or newly-created file in this section
- [x] 11.14 Run `openspec validate catalyst-handler-composer-skill --strict` and confirm the change
      reports as valid after the v2.0 edits
- [x] 11.15 Grep `SKILL.md` and all `references/*.md` for residual CQRS vocabulary and for mentions
      of `custom-domain-operation.md` as a file reference; fix any hit that slipped through the v2.0
      rewrite
