## 1. Prepare skill directory

- [x] 1.1 Create the directory `backend/.claude/skills/catalyst-field-schema/references/`

## 2. Author references/field-schema-and-decorators.md

- [x] 2.1 Re-read the real on-disk field-schemas used as anchors:
      `backend/src/@app/iam/tag/domain/iam-tag.field-schema.ts` (minimal),
      `backend/src/@app/iam/account/domain/iam-account.field-schema.ts` (enum/array/jsonb),
      `backend/src/@app/iam/user/domain/iam-user.field-schema.ts` (password + mixed)
- [x] 2.2 Re-read the type-handler source files in
      `backend/node_modules/@aurorajs.dev/core-back/dist/modules/type-handlers/` to lock the
      per-type semantics (id, varchar, text, char, password, enum, boolean, timestamp, date, array,
      jsonb, json, bigint, smallint, int, decimal)
- [x] 2.3 Re-read the three decorator declarations (`apply-schema.decorator.d.ts`,
      `format.decorator.d.ts`, `sanitize.decorator.d.ts`) to capture signatures and `payloadIndex`
      option precisely
- [x] 2.4 Write `references/field-schema-and-decorators.md` with sections: "When it applies",
      "`FieldSchema` interface", "Type handlers catalog" (16 types with validate/sanitize/format
      behaviors), "Password spotlight" (anchored in `iam/user`), "The three decorators decision
      tree" (@ApplySchema vs @Sanitize alone vs @Format alone), "`payloadIndex` option", "`Obj.diff`
      helper"
- [x] 2.5 Inline the anchored examples: minimal tag schema, mixed-types account schema (with
      enum+array+jsonb), password field from user schema
- [x] 2.6 Document the archetype-specific anti-patterns: hand-edit of field-schema.ts, duplicating
      validation inside main(), calling formatRecord/sanitizeRecord directly

## 3. Author references/query-statement.md

- [x] 3.1 Re-read `backend/node_modules/@aurorajs.dev/core-common/dist/index.d.ts` to lock the full
      `QueryStatement` shape and the `Operator` enum (40+ values) precisely
- [x] 3.2 Re-read the real `formatRecord` runtime at
      `backend/node_modules/@aurorajs.dev/core-back/dist/modules/type-handlers/functions/format-record.functions.js`
      to confirm non-recursion into includes
- [x] 3.3 Sample `library/book` controllers/resolvers to anchor `QueryStatement` parameter
      signatures (`@Body('query') queryStatement?: QueryStatement`,
      `@Body('constraint') constraint?: QueryStatement`)
- [x] 3.4 Write `references/query-statement.md` with sections: "When it applies", "`QueryStatement`
      shape" (where, include, order, limit, offset, attributes, group, lock), "`Operator` enum
      catalog" (grouped: comparison, inclusion, text, ranges, logical, PG-specific, array),
      "`include` pattern for relations"
- [x] 3.5 Write the **Security gap** section: describe `formatRecord` non-recursion behavior with
      the concrete `account.user.password` leak example; prescribe workarounds (manual formatRecord
      call on related records OR avoid include for entities with masked fields); cross-reference
      SPEC-07 in `aurora-catalyst-cli/ROADMAP.md`
- [x] 3.6 Write the anti-patterns section: string literal operators (`'[iLike]'`) →
      `Operator.iLike`; assuming include formats → it doesn't, see SPEC-07; leaking `constraint` to
      the client
- [x] 3.7 Label all Operator usage examples as synthesized (no real backend usage anchor today)

## 4. Author SKILL.md

- [x] 4.1 Write `backend/.claude/skills/catalyst-field-schema/SKILL.md` YAML frontmatter
      (`name: catalyst-field-schema`, `description` with explicit trigger phrases — "FieldSchema",
      "@ApplySchema", "@Format", "@Sanitize", "QueryStatement", "Operator", "field-schema.ts" —
      `license: MIT`, `metadata.author: aurora`, `metadata.version: '1.0'`)
- [x] 4.2 Write **Step 0 — CLI-First Gate** section (inherited pattern from handler-composer v2.0):
      three branches (add/change field via YAML+regenerate; change type semantics via upstream
      core-back change; hand-edit = STOP). Direct reader to
      `catalyst-handler-composer/references/cli-first-workflow.md` for the full `catalyst load`
      command
- [x] 4.3 Write **When to Use** section: explicit triggers (wiring @ApplySchema/@Format/@Sanitize,
      composing a QueryStatement, reaching for Operator, understanding a field type's semantics)
- [x] 4.4 Write **Pre-flight Checklist** table routing each task pattern to the correct reference
      (@ApplySchema/@Format/@Sanitize → field-schema-and-decorators.md;
      QueryStatement/Operator/include → query-statement.md; hand-edit field-schema.ts → BLOCK via
      Step 0)
- [x] 4.5 Write **Decorator decision tree** (compact, in SKILL.md): write+return → @ApplySchema;
      write-only → @Sanitize; read-only → @Format; non-zero-index payload →
      `{ schema, payloadIndex: N }` option
- [x] 4.6 Write **Anti-patterns** section enumerating the six smells (hand-edit field-schema;
      string-literal operators; assuming include formats; duplicating validation in handler; Value
      Objects; direct formatRecord/sanitizeRecord calls) with catalyst alternatives
- [x] 4.7 Write **Naming Conventions** (file naming `<pkg>-<module>.field-schema.ts`, exported const
      `<Pkg><Module>FieldSchema`, reference to catalyst-project-structure for placement)
- [x] 4.8 Write **Cross-references** section with unconditional pointers to
      `catalyst-handler-composer` (where decorators land), `catalyst-project-structure` (where files
      live), and conditional pointers to `catalyst-nestjs-primitives` + `catalyst-backend-testing`
      (planned, fallback to source until they land)

## 5. Update catalyst-handler-composer cross-references

- [x] 5.1 Edit `backend/.claude/skills/catalyst-handler-composer/SKILL.md` Cross-references section:
      replace the conditional fallback paragraph for `catalyst-field-schema` (currently "when it
      exists, otherwise read the domain file `<path>`") with a direct unconditional pointer
- [x] 5.2 Edit `backend/.claude/skills/catalyst-handler-composer/references/create-handler.md`: drop
      the "Details of `FieldSchema` belong to a future `catalyst-field-schema` skill; until it
      exists, read …" fallback paragraph; replace with a direct cross-ref to
      `catalyst-field-schema/references/field-schema-and-decorators.md`
- [x] 5.3 Edit `backend/.claude/skills/catalyst-handler-composer/references/update-handler.md`: drop
      the "future skill" fallback on `Obj.diff`; replace with a direct cross-ref to
      `catalyst-field-schema/references/field-schema-and-decorators.md` (`Obj.diff` section)
- [x] 5.4 Edit `backend/.claude/skills/catalyst-handler-composer/references/read-handler.md`:
      replace the Cross-reference paragraph at the bottom about `QueryStatement` / `Operator` /
      `include` with a direct cross-ref to `catalyst-field-schema/references/query-statement.md`
- [x] 5.5 Grep all handler-composer files for residual "when … exists" or "planned — not yet on
      disk" phrases relating to `catalyst-field-schema`; fix any hit

## 6. Register in backend/CLAUDE.md

- [x] 6.1 Edit `backend/CLAUDE.md` "Skills (Auto-invoke based on context)" table: add a row with
      Context = "Wiring `@ApplySchema` / `@Format` / `@Sanitize`; composing a `QueryStatement`;
      using `Operator`; understanding a field type's semantics"; Read This File =
      `.claude/skills/catalyst-field-schema/SKILL.md`
- [x] 6.2 Edit the Project Skills Index one-liner at the bottom of `backend/CLAUDE.md` to include
      `skills/catalyst-field-schema:{SKILL.md,references/field-schema-and-decorators.md,references/query-statement.md}`

## 7. Regenerate REGISTRY.md

- [x] 7.1 Invoke the `catalyst-update-skill-registry` skill to regenerate
      `.claude/skills/REGISTRY.md`
- [x] 7.2 Confirm the new entry for `catalyst-field-schema` appears under the existing **Application
      Layer** subcategory of the backend scope (no new subcategory); confirm the total SKILL.md
      count on disk matches the entry count

## 8. Prettier + verification

- [x] 8.1 Run Prettier on every modified or newly-created file in this change (SKILL.md, both
      references, 4 handler-composer files, backend/CLAUDE.md, .claude/skills/REGISTRY.md, openspec
      change artifacts)
- [x] 8.2 Grep the new skill (`SKILL.md` + both references) for residual CQRS vocabulary; confirm
      none appears outside explicitly-marked anti-pattern sections (inherited guardrail from
      handler-composer v2.0)
- [x] 8.3 Grep the new skill + handler-composer files for any remaining "when catalyst-field-schema
      exists" or equivalent conditional-fallback phrasing; confirm clean
- [x] 8.4 Open each reference file from a cold read and confirm `SKILL.md`'s Pre-flight Checklist
      routes correctly (no orphan references, no broken file paths)
- [x] 8.5 Run `openspec validate catalyst-field-schema --strict` and confirm the change reports as
      valid
