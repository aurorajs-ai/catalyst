## 1. Prepare skill directory

- [x] 1.1 Create the directory `backend/.claude/skills/catalyst-nestjs-primitives/references/`

## 2. Author SKILL.md

- [x] 2.1 Re-read the three catalyst-authored primitives on disk to lock exact shapes:
      `backend/src/@aurora/decorators/auth.decorator.ts`,
      `backend/src/@app/authorization-code/guards/authentication-jwt.guard.ts`,
      `backend/src/@app/authorization-code/guards/authorization-permissions.guard.ts`
- [x] 2.2 Re-read `backend/src/@app/iam/account/domain/iam-account.field-schema.ts` to confirm
      `dPermissions` is declared as `type: 'jsonb', nullable: false`
- [x] 2.3 Write `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md` YAML frontmatter
      (`name: catalyst-nestjs-primitives`, `description` with trigger phrases — "guard",
      "interceptor", "pipe", "filter", "custom decorator", "@Auth", "dPermissions.all", "dual
      REST/GraphQL context" — `license: MIT`, `metadata.author: aurora`, `metadata.version: '1.0'`)
- [x] 2.4 Write the **Step 0 — Reuse-first gate** section with the 4-branch decision tree (upstream
      first, `@Auth` composite, `catalyst-field-schema`, new primitive as last resort) and the
      explicit note that this is a variant of the CLI-first gate pattern adapted for hand-written
      primitives
- [x] 2.5 Write the **When to Use** section with explicit triggers
- [x] 2.6 Write the **Inventory — catalyst-authored primitives** table with 3 rows:
      `@Auth(...permissions)`, `AuthenticationJwtGuard`, `AuthorizationPermissionsGuard`. Each row
      includes type, purpose, and source file path
- [x] 2.7 Write the **Inventory — upstream primitives** table (catalog-only, 1 line per entry).
      Cover at minimum: `@Timezone`, `@Auditing`, `@CurrentAccount`, `@ContentLanguage`,
      `@TenantPolicy`, `@TenantConstraint`, `Permissions(...)`. Preface the table with a SNAPSHOT
      disclaimer
- [x] 2.8 Write the **Dual REST/GraphQL context pattern** spotlight with a code anchor from
      `AuthenticationJwtGuard`'s `getRequest()` override
- [x] 2.9 Write the **`dPermissions.all` convention** spotlight: runtime shape `{ all: string[] }`,
      jsonb storage on IamAccount, the `d` prefix meaning, how `AuthorizationPermissionsGuard`
      consumes it via `Arr.intersects`, clarification that population is an iam/account concern out
      of scope
- [x] 2.10 Write the **Anti-patterns** section with the six smells enumerated in the spec (pipe for
      field validation; interceptor for audit logging; guard for auth; custom guard without
      dual-context override; `@UseGuards` direct; re-documenting upstream)
- [x] 2.11 Write the **Naming Conventions** section (guard files `<name>.guard.ts`, pipe files
      `<name>.pipe.ts`, etc.; placement under `@aurora/decorators/` for cross-cutting composites,
      `@app/<bc>/<mod>/guards/` for module-specific guards)
- [x] 2.12 Write the **Cross-references** section with unconditional pointers to
      `catalyst-handler-composer`, `catalyst-field-schema`, `catalyst-project-structure`, and a
      conditional fallback to `catalyst-backend-testing` (planned, not yet on disk)

## 3. Author references/minimum-templates.md

- [x] 3.1 Write `references/minimum-templates.md` with a file-level preamble restating Step 0's
      reuse-first gate
- [x] 3.2 Write the **Guard template** with the mandatory `getRequest` override via
      `Api.getRequestFromExecutionContext(context)`. Anchor the shape on `AuthenticationJwtGuard`
- [x] 3.3 Write the **Interceptor template** with dual-context override if it reads the request;
      include RxJS `tap()` example
- [x] 3.4 Write the **Pipe template** with a BOLD preamble "probably not the right tool — see
      catalyst-field-schema"; generic example only as last resort
- [x] 3.5 Write the **Exception Filter template** (generic NestJS shape; no catalyst-specific
      override needed)
- [x] 3.6 Write the **Composite decorator template** using `applyDecorators(...)` anchored on the
      real `@Auth` pattern; show how to combine metadata + guards
- [x] 3.7 Write the **Custom param decorator template** using `createParamDecorator` with
      dual-context awareness (optional override depending on whether it reads request)
- [x] 3.8 Each template ends with a "back to Step 0" pointer reminding the AI that this is a
      last-resort path

## 4. Update handler-composer cross-references

- [x] 4.1 Edit `backend/.claude/skills/catalyst-handler-composer/SKILL.md` frontmatter description:
      replace "filters (those belong to catalyst-nestjs-primitives when it lands)" with "filters
      (use `catalyst-nestjs-primitives`)"
- [x] 4.2 Edit the Cross-references section of `catalyst-handler-composer/SKILL.md`: replace the
      conditional fallback paragraph for `catalyst-nestjs-primitives` (currently "_(planned — not
      yet on disk)_ — guards, interceptors, pipes, filters, custom decorators (`@Auth`, `@Timezone`,
      `@Auditing`). Until it exists, consult the source under …") with a direct unconditional
      pointer
- [x] 4.3 Grep the file for any residual "when it lands", "(planned)", or "not yet on disk" phrasing
      tied to `catalyst-nestjs-primitives`; fix any hit

## 5. Update field-schema cross-references

- [x] 5.1 Edit the Cross-references section of
      `backend/.claude/skills/catalyst-field-schema/SKILL.md`: replace the conditional fallback
      paragraph for `catalyst-nestjs-primitives` (currently "_(planned — not yet on disk)_ — guards,
      interceptors, pipes, filters, custom decorators. Until it exists, consult source …") with a
      direct unconditional pointer
- [x] 5.2 Grep the file for any residual conditional phrasing tied to `catalyst-nestjs-primitives`;
      fix any hit

## 6. Register in backend/CLAUDE.md

- [x] 6.1 Edit the "Skills (Auto-invoke based on context)" table to add a row: Context = "Writing or
      reasoning about a guard / interceptor / pipe / filter / custom decorator; `@Auth` composite;
      `dPermissions.all` convention; dual REST/GraphQL context pattern"; Read This File =
      `.claude/skills/catalyst-nestjs-primitives/SKILL.md`
- [x] 6.2 Edit the Project Skills Index one-liner to include
      `skills/catalyst-nestjs-primitives:{SKILL.md,references/minimum-templates.md}` in alphabetical
      order alongside `catalyst-field-schema` and `catalyst-handler-composer`

## 7. Update REGISTRY.md

- [x] 7.1 Edit `.claude/skills/REGISTRY.md` to add a new row under the existing **Application
      Layer** subcategory of the backend scope, with skill name, a one-line trigger matching the
      CLAUDE.md Context column, and the file path
- [x] 7.2 Confirm no new subcategory was introduced

## 8. Prettier + verification

- [x] 8.1 Run Prettier on every modified or newly-created file: `SKILL.md`,
      `references/minimum-templates.md`, the two updated handler-composer / field-schema SKILL.md
      files, `backend/CLAUDE.md`, `.claude/skills/REGISTRY.md`, and the openspec change artifacts
- [x] 8.2 Grep the new skill for residual CQRS vocabulary (`CommandHandler`, `QueryHandler`,
      `commandBus`, `aggregate.commit`, `AI-generated code`); confirm none appears outside
      explicitly-marked anti-pattern sections (inherited guardrail from handler-composer v2.0)
- [x] 8.3 Grep the new skill + both updated handler-composer / field-schema SKILL.md for any
      remaining "when catalyst-nestjs-primitives exists", "planned — not yet on disk", or equivalent
      conditional-fallback phrasing tied to this skill; confirm clean
- [x] 8.4 Open `references/minimum-templates.md` and confirm every template opens with its
      Step-0-reuse-first preamble
- [x] 8.5 Grep both handler-composer and field-schema SKILL.md files for `.claude/skills/`
      references; confirm every referenced path resolves to an existing file on disk
- [x] 8.6 Run `openspec validate catalyst-nestjs-primitives --strict` and confirm the change reports
      as valid. If a "must contain SHALL or MUST" error fires, inspect the flagged requirement's
      first line via `openspec change show catalyst-nestjs-primitives --json --deltas-only` and
      reword per the parser quirk documented in project memory
