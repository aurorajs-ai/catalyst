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
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/catalyst-backend-testing:{SKILL.md}|skills/catalyst-field-schema:{SKILL.md,field-schema-and-decorators.md,query-statement.md}|skills/catalyst-handler-composer:{SKILL.md,additional-apis-workflow.md,cli-first-workflow.md,create-handler.md,delete-handler.md,read-handler.md,update-handler.md}|skills/catalyst-nestjs-primitives:{SKILL.md,minimum-templates.md}|skills/catalyst-project-structure:{SKILL.md}|skills/catalyst-review-module:{SKILL.md}
<!-- SKILLS-INDEX-END -->

## Database naming convention

Postgres lowerizes identifiers no comillados (`SELECT rowId FROM IamTag` → fails) — por eso todo el SQL emitido por la app usa **snake_case** físico, mientras el código TypeScript permanece **camelCase** lógico.

**Contrato:**

- YAML schemas (`cliter/<bc>/<mod>.aurora.yaml`) declaran TODO en camelCase (`key: 'businessPartnerId'`, `singularName: 'application'`). Los autores de YAMLs NO escriben snake_case.
- El codegen del CLI traduce a snake_case en el `.eta` al emitir strings físicos: `tableName`, `field:`, `foreignKey:`, `references.key:`, índices `fields:` / `name:`, denormalized pivot `<singular>_ids`.
- Los identifiers TypeScript (propiedades del modelo, métodos, tipos) permanecen camelCase / PascalCase.

**Safety net global:** `@aurorajs.dev/core-back >= 1.2.0` configura `SequelizeModule.forRoot({ define: { underscored: true, freezeTableName: true } })`. Modelos hand-authored pueden omitir `field:` y Sequelize aplicará snake_case automáticamente. Modelos generados llevan `field:` explícito (idéntico al snake_case que `underscored` produciría — solo es defensa en profundidad).

**Excepción documentada:** `uniqueKey:` de pivots `@BelongsToMany` permanece PascalCase (`'Uq01IamAccountRole'`) — es un **label interno** de sequelize-typescript que agrupa columnas del mismo UNIQUE compuesto. NO se traduce a un identifier físico en Postgres: el constraint real lo nombra Postgres con su convención estándar `<table>_<col1>_<col2>_key` (verificado con `pg_constraint` en runtime). No hay nada que alinear.
