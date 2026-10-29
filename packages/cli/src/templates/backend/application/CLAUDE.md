## Runtime

- Native ESM: `"type": "module"` in `package.json`; `module`/`moduleResolution: nodenext`,
  `resolvePackageJsonExports: true`, `target: ES2023` in `tsconfig.json` / `tsconfig.build.json`.
  NestJS 12, GraphQL 14 / Apollo 14, TypeScript 6.
- Build: `nest build` (tsc under the hood — Vite is not a build tool here, only Vitest's engine).
  Entry point after a build is `dist/src/main.js` (`start:prod`); `nest-cli.json`'s asset entries
  (`i18n/**/*`, `assets/**/*`, `database/**/*`) declare `outDir: "dist"` so they land in
  `dist/src/i18n`, `dist/src/assets`, `dist/src/database`.
- Test runner: Vitest (`pnpm --filter aurora-back test`, config in `vitest.config.ts` /
  `vitest.config.e2e.ts`). See `.claude/skills/catalyst-backend-testing/SKILL.md`.
- Linter: oxlint (`pnpm back:lint`, config in `.oxlintrc.json`), carrying the cross-BC boundary
  rules (HR-BRIDGES-002) via `eslint-plugin-boundaries` loaded as an oxlint `jsPlugin`, and two
  complexity warnings (`eslint/complexity`, `sonarjs/cognitive-complexity` via
  `eslint-plugin-sonarjs`) that `judgment-day` feeds to its judges for the functions a diff touches. Prettier
  formats separately (`pnpm --filter aurora-back format`) and does not run through the linter.
- Import convention: every relative or aliased specifier is explicit — a file target ends in
  `.js`, a barrel directory target (one carrying an `index.ts`) ends in `/index.js`. A bare
  package specifier (`@nestjs/common`, `dayjs`) is untouched. `tsc` under `nodenext` rejects a
  missing suffix in an `import`/`export` statement with `TS2307`/`TS2835`. A specifier written
  as a string argument (`vi.mock('…')`, `vi.importMock('…')`, `vi.importActual('…')`) is not
  checked by the compiler and takes the same explicit form by hand. See
  `.claude/skills/catalyst-project-structure/SKILL.md` for the barrel-vs-file rule.

## Skills (Auto-invoke based on context)

| Context                                                                                                                                                                            | Read this file                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Project structure, folder organization, "where to put X"                                                                                                                           | `.claude/skills/catalyst-project-structure/SKILL.md` |
| Composing a handler (create/update/find/delete/custom domain op) in `@app/*/application/*/`                                                                                        | `.claude/skills/catalyst-handler-composer/SKILL.md`  |
| Wiring `@ApplySchema` / `@Format` / `@Sanitize`; composing a `QueryStatement`; using `Operator`; field type semantics                                                              | `.claude/skills/catalyst-field-schema/SKILL.md`      |
| Writing or reasoning about a guard / interceptor / pipe / filter / custom decorator; `@Auth` composite; `dPermissions.all`; dual-context                                           | `.claude/skills/catalyst-nestjs-primitives/SKILL.md` |
| Writing unit or e2e tests; `TestingModule` setup; faking `HandlerMeta`; mocking `EventEmitter2` for `@EmitEvent`; supertest REST+GraphQL; seed pattern for `@Auth`-protected tests | `.claude/skills/catalyst-backend-testing/SKILL.md`   |
| Module coherence audit, /review-module on backend paths                                                                                                                            | `.claude/skills/catalyst-review-module/SKILL.md`     |
| Runtime config / feature flags / secrets (key-value); installing Postgres functions/triggers (procedures); schema evolution or data migrations — the `tools` BC capabilities       | `.claude/skills/catalyst-tools/SKILL.md`             |
| Giving an entity a lifecycle / state machine (states, transitions, roles, history) or client-configurable rules (conditions, actions, `MOVE_TO_STATE`) — the `automation` BC engines; `AUTOMATION_STATE_MACHINE_*` / `AUTOMATION_RULES_ENGINE_*` ports | `.claude/skills/catalyst-automation/SKILL.md` |
| A BC needs a Local/Azure/AWS-style provider hand-wired per project; keeping a third-party SDK out of a BC's core barrels; a `@config/*.providers.ts` composition point             | `.claude/skills/catalyst-provider-composition/SKILL.md` |
| A BC needs to read/write data from ANOTHER BC (cross-BC dependency); canonical port-in-consumer/adapter-in-supplier pattern; antipattern detection on `imports: [OtherBcModule]`   | `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` |
| Uploading, storing, serving or signing a file from another BC; `STORAGE_ACCOUNT_FILE_MANAGER` / `STORAGE_ACCOUNT_SIGNED_URL`; public vs private `visibility`; a `file` JSON column | `.claude/skills/catalyst-storage-account/SKILL.md` |
| Editing `*.schema.ts` under Drizzle; running/reasoning about `drizzle-kit generate\|migrate\|push`, `db:generate`/`db:migrate`/`db:check`; schema drift or migrate-on-boot        | `.claude/skills/catalyst-schema-migrations/SKILL.md` |

<!-- catalyst-ai:skills-index -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/catalyst-automation:{SKILL.md}|skills/catalyst-backend-testing:{SKILL.md}|skills/catalyst-cross-bounded-context-ports:{SKILL.md}|skills/catalyst-field-schema:{SKILL.md,field-schema-and-decorators.md,query-statement.md}|skills/catalyst-handler-composer:{SKILL.md,additional-apis-workflow.md,cli-first-workflow.md,create-handler.md,delete-handler.md,read-handler.md,update-handler.md}|skills/catalyst-nestjs-primitives:{SKILL.md,minimum-templates.md}|skills/catalyst-project-structure:{SKILL.md}|skills/catalyst-provider-composition:{SKILL.md}|skills/catalyst-review-module:{SKILL.md}|skills/catalyst-schema-migrations:{SKILL.md}|skills/catalyst-storage-account:{SKILL.md}|skills/catalyst-tools:{SKILL.md}
<!-- /catalyst-ai:skills-index -->
