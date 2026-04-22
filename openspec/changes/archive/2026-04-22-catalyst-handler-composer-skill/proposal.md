## Why

The Aurora Catalyst backend has two skills today (`catalyst-project-structure`,
`catalyst-review-module`) — both about navigating or auditing existing code, neither about writing
code. Claude Code therefore invents structure or drags CQRS residue (Command/Query classes,
`aggregate.commit()`, Value Objects) when implementing in `@app/*/application/*/`, even though
catalyst dropped that architecture. The frontend already solved its equivalent via decomposition
into seven trigger-scoped skills; the backend must follow and start with its highest-impact piece:
handler composition.

A mid-implementation audit surfaced a deeper, more structural gap: the skill as first drafted taught
Claude to **write handler files from scratch**, but catalyst's entire backend paradigm is
**CLI-first** — the `aurora-catalyst-cli` generator emits every controller, resolver, handler,
service, DTO and GraphQL schema from the module's `*.aurora.yaml` and keeps them regenerable.
Hand-writing those files means fighting the generator. The AI's real contribution is (a) filling in
business logic inside a handler the CLI already generated, and (b) refining the scaffolds the CLI
produces for `additionalApis` declarations — never manually creating new controller/resolver/handler
files. The v2.0 of this proposal reflects that realization.

## What Changes

- Create a new skill `catalyst-handler-composer` at
  `backend/.claude/skills/catalyst-handler-composer/` with a routing `SKILL.md` plus **six
  references** (`create-handler.md`, `update-handler.md`, `read-handler.md`, `delete-handler.md`,
  `cli-first-workflow.md`, `additional-apis-workflow.md`). Skill operates in COMPOSE mode only;
  audit stays with `catalyst-review-module`.
- Put a **Step 0 — CLI-First Gate** at the very top of `SKILL.md` that routes every handler task
  through one of three branches before any hand edit: standard CRUD → YAML `operations` /
  `excludedOperations` / `excludedFiles` + `catalyst load`; custom endpoint → YAML
  `additionalApis` + regenerate + refine scaffold; from-scratch hand-write → explicit STOP and
  discuss with the user because this is almost always the wrong move.
- Include in `SKILL.md` a blocking pre-flight checklist mapping handler file patterns
  (`*-create-*.handler.ts`, `*-update-*.handler.ts`, `*-find-*-by-id.handler.ts`,
  `*-paginate-*.handler.ts`, `*-get-*.handler.ts`, `*-delete-*.handler.ts`, `additionalApis`
  handler) to the required reference. The table is only consulted **after** Step 0 has routed the
  task through the CLI.
- Include a "Where does the logic go?" decision tree (validation / pre-check → `Handler.main()`;
  persistence / events → `Service.main()`) and an Anti-patterns section enumerating seven
  catalyst-specific smells with alternatives. The seventh smell — **hand-writing a controller,
  resolver, or handler file the CLI would generate** — is the one the audit revealed.
- Anchor every CRUD code example in real handlers under `backend/src/@app/iam/tag/application/`
  (canonical anchor module). Anchor the `additional-apis-workflow.md` example on
  `iam/role/inherit-permissions-role` (the only real `additionalApis`-scaffolded handler on disk
  today).
- Document in `cli-first-workflow.md` the canonical regeneration command
  `catalyst load back module --name=<bc>/<module> --force` (with `-n` / `-f` aliases), the
  `excludedOperations` / `excludedFiles` YAML switches, and the interaction with lockfiles and
  `.origin` files.
- Document in `additional-apis-workflow.md` the three files the CLI scaffolds per `additionalApis`
  entry (controller + resolver + handler), the defaults the CLI chooses (payload =
  `Update…ByIdInput`/`Dto` or `QueryStatement`, auth = `<bc>.<mod>.update`/`.get`, return =
  `boolean` or `Entity[]`, handler body = TODO stub), and the refinement phases the AI executes
  after regeneration (types → auth → return → services → business logic). Cover both
  `resolverType: mutation` and `resolverType: query`, plus the conditional `hasTenant` /
  `hasAuditing` / i18n branches.
- Refactor `catalyst-review-module/SKILL.md` for coherence (in the same change): remove stale
  references to non-existent skills (`aurora-criteria`, `aurora-additional-apis`), add reference to
  `catalyst-handler-composer`, and correct any residual CQRS vocabulary outside anti-pattern
  contexts.
- Register the new skill in `backend/CLAUDE.md` auto-invoke table and regenerate
  `.claude/skills/REGISTRY.md` via the `catalyst-update-skill-registry` skill.

## Capabilities

### New Capabilities

- `catalyst-handler-composer-skill`: the AI-facing skill that teaches how to compose business logic
  inside CLI-generated NestJS handlers in the catalyst backend (create, update, read, delete, custom
  domain operation via `additionalApis`) following the `@Injectable()` + `main()` +
  declarative-decorator architecture, and how to route all handler work through the CLI-first gate.

### Modified Capabilities

<!-- No baseline capability spec exists for catalyst-review-module in openspec/specs/, so its refactor is captured here as requirements under the new capability (dead refs + handler-composer cross-reference) rather than as a delta spec. -->

## Impact

- **Files created**:
  - `backend/.claude/skills/catalyst-handler-composer/SKILL.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/create-handler.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/update-handler.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/read-handler.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/delete-handler.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/cli-first-workflow.md`
  - `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`
- **Files removed** (inside the same directory, so technically created-and-later-removed during
  iteration):
  - `backend/.claude/skills/catalyst-handler-composer/references/custom-domain-operation.md` —
    content consolidated into `additional-apis-workflow.md` with the richer refinement workflow
- **Files modified**:
  - `backend/.claude/skills/catalyst-review-module/SKILL.md` — remove dead refs, add
    handler-composer ref, verify CQRS-free vocabulary
  - `backend/CLAUDE.md` — add auto-invoke row + update Project Skills Index (reference list updated
    to six files)
  - `.claude/skills/REGISTRY.md` — regenerated via `catalyst-update-skill-registry`
- **Dependencies**: none blocking. Three future backend skills (`catalyst-field-schema`,
  `catalyst-nestjs-primitives`, `catalyst-backend-testing`) are referenced conditionally in
  `SKILL.md`; while they do not exist, cross-references fall back to source code or NestJS docs.
- **No runtime code changes**. Documentation + skill only.
