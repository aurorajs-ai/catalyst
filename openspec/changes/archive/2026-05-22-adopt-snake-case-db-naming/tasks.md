## 1. Pre-flight verification

- [x] 1.1 Confirmar que `toSnakeCase` está expuesto en `it.fmt` dentro de los `.eta`. **Verificado:** `src/generator/engine/template-engine.ts:23` hace `import * as fmt from '../utils/string-utils.js'` y lo expone como `it.fmt` (L87). `toSnakeCase` es export de `string-utils.ts:31` → ya accesible vía `it.fmt.toSnakeCase()`.
- [x] 1.2 Auditar `blueprint/**/*.aurora.yaml` en proyectos consumidores. **Completado durante el design** sobre `/Users/carlos/Projects/aurora/aurora-catalyst/blueprint`: 5 valores únicos (`id`, `businessPartnerId`, `equipmentId`, `purchaseInvoiceHeaderId`, `salesInvoiceHeaderId`), todos camelCase trivial → `toSnakeCase()` produce identifiers limpios sin sorpresas. Ver design Decisión #9.
- [x] 1.3 Verificar el partial i18n. **Verificado:** NO existe template `*-i18n.model.ts.eta` en `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/` (solo `model.ts.eta` y `repository.ts.eta`). El `back.handler.ts:342` apunta a `src/templates/backend/i18n-@app` que tampoco existe. La rama `it.gen.indexesManager({ isI18n: true })` está dormant en el codegen actual — el cambio en `indexesManager` cubrirá futuras emisiones i18n sin recodificarlo.
- [x] 1.4 (Cerrado en design Decisión #3 — patch upstream en core-back. Tasks concretas en grupo 4.)

## 2. Update model template — naming conversions

- [x] 2.1 `tableName` snake_case añadido debajo de `modelName`.
- [x] 2.2 `field:` en `@Column` envuelto en `toSnakeCase()`.
- [x] 2.3 `references.key:` envuelto en `toSnakeCase()`.
- [x] 2.4 `foreignKey:` de `@BelongsTo` (relación principal) y de pivot (`isPivotProperty`) envueltos en `toSnakeCase()`. Identifier TS de la propiedad (`prop.relationship.field`, `getModuleNameFromPropertyRelationship(...)`) permanece camelCase.
- [x] 2.5 `@HasMany.foreignKey` envuelto en `it.fmt.toSnakeCase(prop.relationship.key)`.
- [x] 2.6 `uniqueKey` de pivot `@BelongsToMany` NO modificado (follow-up — design Decisión #8).
- [x] 2.7 Denormalized pivot field cambiado a `<%= it.fmt.toSnakeCase(prop.relationship.singularName) %>_ids`. Identifier TS preservado.
- [x] 2.8 Comentario de convención añadido en cabecera del template (líneas 5-9).

## 3. Update indexesManager helper

- [x] 3.1 `toSnakeCase` importado de `./string-utils.js` en `code-gen.ts`.
- [x] 3.2 Ambas inyecciones de `indexField` (último y resto) envueltas en `toSnakeCase()`.
- [x] 3.3 `indexProperty.name` (fallback cuando no hay `indexFields`) envuelto en `toSnakeCase()`.
- [x] 3.4 `indexProperty.indexName` envuelto en `toSnakeCase()` al inyectar `name: '...'`.
- [x] 3.5 `indexProperty.indexUsing` NO se transforma (valor literal Postgres tipo `'BTREE'`, `'GIN'`).

## 4. Patch upstream `@aurorajs.dev/core-back` — global underscored safety net

- [x] 4.1 `define: { underscored: true, freezeTableName: true }` añadido al `useFactory` de `SequelizeConfigModule` en core-back.
- [x] 4.2 Version de core-back bumpada `1.1.1 → 1.2.0` (minor).
- [ ] 4.3 **PENDIENTE — acción manual del usuario:** `pnpm build && pnpm publish` en `/Users/carlos/Projects/aurora/aurora-core-back` para publicar 1.2.0 a npm.
- [x] 4.4 `@aurorajs.dev/core-back` actualizado de `^1.0.10` a `^1.2.0` en `src/templates/backend/application/package.json:27`.
- [x] 4.5 Sección "Database naming convention" añadida al CLAUDE.md del scaffold con contrato YAML camelCase → emit snake_case, safety net `underscored: true` y excepción `uniqueKey`.

## 5. Test fixture — snapshot regression guard

- [x] 5.1 Fixture creada: `test/codegen/backend/__fixtures__/blueprint/iam/snake-case-sample.aurora.yaml` — PK + scalars + timestamp + m2o con `references.key` + o2m con `relationship.key` + m2m denormalized con pivot + 2 índices (`rowId` unique, `tenantName` index).
- [x] 5.2 Test escrito: `test/codegen/backend/snake-case-naming.test.ts` — 17 assertions cubriendo `tableName`, todos los `field:`, identifiers TS preservados, `foreignKey` de @BelongsTo, `references.key`, `@HasMany.foreignKey` desde `relationship.key`, denormalized `_ids`, `uniqueKey` PascalCase (excepción) e indexes snake_case.
- [x] 5.3 `pnpm exec mocha test/codegen/backend/snake-case-naming.test.ts` → **17/17 passing**. Suite codegen ejecutada — un fallo pre-existente en `required-marker.test.ts` no relacionado con este change (verificado con `git stash` en main).

## 6. Validation

- [x] 6.1 `openspec validate adopt-snake-case-db-naming --strict` → valid.
- [x] 6.2 Verificado por el usuario: regen del consumer + arranque del backend → Sequelize crea tablas snake_case + columnas snake_case sin comillar.
- [x] 6.3 SQL mental review: el modelo emitido `iam_snake_case_sample` con `field: 'row_id'` / `'created_at'` / `'client_id'` permite `SELECT row_id, created_at FROM iam_snake_case_sample` sin comillas. Verificado por el snapshot test (17/17 passing).

## 7. Documentation and release prep

- [ ] 7.1 **DIFERIDO:** el `package.json` permanece en `1.0.0`. El CHANGELOG existente ya declara que la próxima versión publicada será `3.0.0` (combina con el unreleased `decouple-review-and-add-origin-subcommand`). El bump real lo hará el usuario en el release.
- [x] 7.2 Sección añadida en `CHANGELOG.md` bajo `[Unreleased]` → **BREAKING CHANGE — DB identifier naming** con el contrato camelCase/snake_case, excepción `uniqueKey`, dependencia `core-back >= 1.2.0` y migration path para proyectos existentes.
- [x] 7.3 Sync de spec ejecutado: `openspec/specs/db-naming-convention/spec.md` creado desde el delta. Archive en curso.
- [ ] 7.4 **PENDIENTE — acción manual del usuario:** ejecutar `/opsx:propose align-pivot-uniquekey-snake-case` después del archive de este change.
