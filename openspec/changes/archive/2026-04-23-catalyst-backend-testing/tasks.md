## 1. Prepare skill directory

- [x] 1.1 Create the directory `backend/.claude/skills/catalyst-backend-testing/` (no `references/`
      subdirectory — the skill ships as one file)

## 2. Author SKILL.md

- [x] 2.1 Re-read the two existing test files to confirm starter status:
      `backend/src/app.controller.spec.ts`, `backend/test/app.e2e-spec.ts`. Confirm Jest config in
      `backend/package.json` (`testRegex`, `testEnvironment`) and the e2e config at
      `backend/test/jest-e2e.json`
- [x] 2.2 Re-read the decorator sources that inform the gotcha section:
      `backend/node_modules/@aurorajs.dev/core-back/dist/modules/type-handlers/decorators/apply-schema.decorator.js`,
      `format.decorator.js`, `sanitize.decorator.js`. Lock the wrapping pattern
- [x] 2.3 Re-read the seeds to lock their export shapes: `backend/src/@app/iam/iam.seed.ts` for
      `permissions[]`, `boundedContexts[]`, `roles[]`
- [x] 2.4 Re-read the anchor handlers from `catalyst-handler-composer`:
      `backend/src/@app/iam/tag/application/create/iam-create-tag.handler.ts`,
      `backend/src/@app/iam/tag/application/find/iam-find-tag-by-id.handler.ts`
- [x] 2.5 Write `backend/.claude/skills/catalyst-backend-testing/SKILL.md` YAML frontmatter:
      `name: catalyst-backend-testing`, `description` with trigger phrases (unit test, e2e test,
      TestingModule, HandlerMeta, supertest, dPermissions.all, dual-context guard), `license: MIT`,
      `metadata.author: aurora`, `metadata.version: '1.0'`
- [x] 2.6 Write the **⚠ Starting point disclaimer** at the top of the body: no production tests
      exist; this skill establishes conventions; every example is SYNTHESIZED; reconcile when the
      first real test lands
- [x] 2.7 Write the **Step 0 — Testing conventions gate** section with the 4-branch decision tree
      (similar \*.spec.ts? CLI scaffold? this skill's template? establish new convention?)
- [x] 2.8 Write the **Decorator-fires-in-TestingModule** section. Cite the
      `apply-schema.decorator.js` source inline. Enumerate the three concrete consequences (sanitize
      on payload, @EmitEvent needs mock, @Format masks return)
- [x] 2.9 Write the **Unit test — write handler** template anchored on `IamCreateTagHandler`.
      Include `// SYNTHESIZED` comment. Include mocked EventEmitter2, services, faked HandlerMeta,
      assertions on service mock + event emitter + returned entity. Add a NOTE about the
      password-sanitize caveat for entities that have `type: 'password'`
- [x] 2.10 Write the **Unit test — read handler** template anchored on `IamFindTagByIdHandler`.
      Include `// SYNTHESIZED` comment. Cover the happy path (service returns entity) and the
      NotFoundException path (service returns null)
- [x] 2.11 Write the **Unit test — guard (dual-context)** short section. Cross-reference
      `catalyst-nestjs-primitives`. Include a synthesized fake `ExecutionContext` snippet for both
      `http` and `graphql` context types
- [x] 2.12 Write the **E2E — supertest** section with two short snippets: REST
      (`supertest(app.getHttpServer()).post('/iam/tag').send(payload)`) and GraphQL (supertest POST
      to `/graphql` with `{ query, variables }` body). Both note the `dPermissions.all` requirement
- [x] 2.13 Write the **Seeds as testing utilities** section. Reference the real seed files. Include
      one snippet showing how to load seeded permissions + construct an authenticated account
- [x] 2.14 Write the **Anti-patterns** section enumerating the six smells (`handler.execute()`,
      testing upstream decorator internals, missing EventEmitter2, plaintext password assertion,
      `result.password` assertion on reads, hardcoded dPermissions bypassing seeds)
- [x] 2.15 Write the **Cross-references** section with unconditional pointers to
      `catalyst-handler-composer`, `catalyst-field-schema`, `catalyst-nestjs-primitives`, and
      `catalyst-project-structure`

## 3. Update catalyst-handler-composer cross-references

- [x] 3.1 Edit the Cross-references section of
      `backend/.claude/skills/catalyst-handler-composer/SKILL.md`: locate the
      `catalyst-backend-testing` bullet currently labeled `_(planned — not yet on disk)_` with the
      "unit testing handlers with TestingModule, mocking services/repositories, e2e with supertest.
      Until it exists, read an existing \*.spec.ts under backend/src/@app/" fallback paragraph.
      Replace with a direct unconditional pointer to the new skill
- [x] 3.2 Grep the file for any residual "planned", "not yet on disk", "when it lands", or "until it
      exists" phrasing tied to `catalyst-backend-testing`; fix any hit

## 4. Update catalyst-field-schema cross-references

- [x] 4.1 Edit the Cross-references section of
      `backend/.claude/skills/catalyst-field-schema/SKILL.md`: locate the `catalyst-backend-testing`
      bullet currently labeled `_(planned — not yet on disk)_` with its fallback paragraph. Replace
      with a direct unconditional pointer to the new skill
- [x] 4.2 Grep the file for any residual conditional phrasing tied to `catalyst-backend-testing`;
      fix any hit

## 5. Update catalyst-nestjs-primitives cross-references

- [x] 5.1 Edit the Cross-references section of
      `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`: locate the
      `catalyst-backend-testing` bullet currently labeled `_(planned — not yet on disk)_` with the
      "testing guards and interceptors with TestingModule, mocking the execution context" fallback
      paragraph. Replace with a direct unconditional pointer to the new skill
- [x] 5.2 Grep the file for any residual conditional phrasing tied to `catalyst-backend-testing`;
      fix any hit

## 6. Register in backend/CLAUDE.md

- [x] 6.1 Edit the "Skills (Auto-invoke based on context)" table to add a row: Context = "Writing
      unit or e2e tests; TestingModule setup; faking HandlerMeta; mocking EventEmitter2 for
      @EmitEvent; dual-context guard tests; supertest REST+GraphQL; dPermissions.all seed pattern";
      Read This File = `.claude/skills/catalyst-backend-testing/SKILL.md`
- [x] 6.2 Edit the Project Skills Index one-liner to include
      `skills/catalyst-backend-testing:{SKILL.md}` (no references subdirectory) in alphabetical
      order alongside the other backend skills

## 7. Update REGISTRY.md

- [x] 7.1 Edit `.claude/skills/REGISTRY.md` to add a new row under the existing **Application
      Layer** subcategory of the backend scope, with skill name, a one-line trigger matching the
      CLAUDE.md Context column, and the file path. No new subcategory

## 8. Prettier + verification

- [x] 8.1 Run Prettier on every modified or newly-created file: the new SKILL.md, the three updated
      handler-composer / field-schema / nestjs-primitives SKILL.md files, `backend/CLAUDE.md`,
      `.claude/skills/REGISTRY.md`, and the openspec change artifacts
- [x] 8.2 Grep the new skill for residual CQRS vocabulary (`CommandHandler`, `QueryHandler`,
      `commandBus`, `aggregate.commit`, `AI-generated code`); confirm none appears outside
      explicitly-marked anti-pattern sections
- [x] 8.3 Grep all three handler-composer / field-schema / nestjs-primitives SKILL.md files for any
      remaining "when catalyst-backend-testing exists", "planned — not yet on disk", "until it
      lands", or equivalent conditional-fallback phrasing tied to this skill; confirm clean. ZERO
      conditional cross-refs must remain in the backend skill set
- [x] 8.4 Grep the new skill for the `// SYNTHESIZED` marker on every code example; confirm each
      template and snippet opens with it so the AI cannot mistake them for canonical
- [x] 8.5 Grep the three modified handler-composer / field-schema / nestjs-primitives SKILL.md files
      for `.claude/skills/` references; confirm every referenced path resolves to an existing file
      on disk
- [x] 8.6 Run `openspec validate catalyst-backend-testing --strict` and confirm the change reports
      as valid. If a "must contain SHALL or MUST" error fires, inspect the flagged requirement's
      first line via `openspec change show catalyst-backend-testing --json --deltas-only` and reword
      per the parser quirk documented in project memory (SHALL/MUST must be word 2-4 on line 1)
