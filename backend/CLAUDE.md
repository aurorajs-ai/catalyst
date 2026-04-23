## Skills (Auto-invoke based on context)

| Context                                                                                                                                                                            | Read this file                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Project structure, folder organization, "where to put X"                                                                                                                           | `.claude/skills/catalyst-project-structure/SKILL.md` |
| Composing a handler (create/update/find/delete/custom domain op) in `@app/*/application/*/`                                                                                        | `.claude/skills/catalyst-handler-composer/SKILL.md`  |
| Wiring `@ApplySchema` / `@Format` / `@Sanitize`; composing a `QueryStatement`; using `Operator`; field type semantics                                                              | `.claude/skills/catalyst-field-schema/SKILL.md`      |
| Writing or reasoning about a guard / interceptor / pipe / filter / custom decorator; `@Auth` composite; `dPermissions.all`; dual-context                                           | `.claude/skills/catalyst-nestjs-primitives/SKILL.md` |
| Writing unit or e2e tests; `TestingModule` setup; faking `HandlerMeta`; mocking `EventEmitter2` for `@EmitEvent`; supertest REST+GraphQL; seed pattern for `@Auth`-protected tests | `.claude/skills/catalyst-backend-testing/SKILL.md`   |
| Module coherence audit, /review-module on backend paths                                                                                                                            | `.claude/skills/catalyst-review-module/SKILL.md`     |

<!-- SKILLS-INDEX-START -->

[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read
SKILL.md first,then related
files.|skills/catalyst-backend-testing:{SKILL.md}|skills/catalyst-field-schema:{SKILL.md,references/field-schema-and-decorators.md,references/query-statement.md}|skills/catalyst-handler-composer:{SKILL.md,references/cli-first-workflow.md,references/additional-apis-workflow.md,references/create-handler.md,references/update-handler.md,references/read-handler.md,references/delete-handler.md}|skills/catalyst-nestjs-primitives:{SKILL.md,references/minimum-templates.md}|skills/catalyst-project-structure:{SKILL.md}|skills/catalyst-review-module:{SKILL.md}

<!-- SKILLS-INDEX-END -->
