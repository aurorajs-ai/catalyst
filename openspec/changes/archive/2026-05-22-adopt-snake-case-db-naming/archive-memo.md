# adopt-snake-case-db-naming — archive memo

Archived: 2026-05-22.

## Outcome

El codegen Sequelize emite ahora identifiers físicos en snake_case (tablas, columnas, FKs, índices, denormalized pivot `<singular>_ids`) mientras el lado TypeScript permanece camelCase / PascalCase. Verificado end-to-end por el usuario: regen del consumer (`/Users/carlos/Projects/aurora/aurora-catalyst`) + arranque del backend → Postgres recibe `CREATE TABLE iam_tag (row_id ..., created_at ...)` sin comillas.

## Regen warning para proyectos consumidores

Regenerar cualquier módulo backend con este CLI produce un modelo Sequelize con identifiers físicos snake_case. Si el proyecto consumidor ya tiene base de datos en producción con tablas PascalCase + columnas camelCase, **el regen rompe compatibilidad con esa BD**. Antes de regenerar en producción:

1. Coordinar ventana de mantenimiento.
2. Aplicar migration SQL (`ALTER TABLE ... RENAME` masivo) — fuera del scope de este change. Pendiente en un proposal separado.
3. Verificar que `synchronize: false` en producción (las migrations se aplican manualmente, no por Sequelize).

En dev con `synchronize: true` y BD limpia, el flujo es transparente: drop schema → regen → arrancar.

## Dependencia upstream

Requiere `@aurorajs.dev/core-back >= 1.2.0` — bump aplicado en este change. La nueva versión añade `define: { underscored: true, freezeTableName: true }` al `SequelizeModule.forRoot`, como safety net global para modelos hand-authored que omitan `field:`. Modelos generados (que siempre emiten `field:` explícito) no se ven afectados — la opción explícita gana sobre el global.

## Tareas diferidas (manual)

- **4.3** Publish de `@aurorajs.dev/core-back@1.2.0` a npm. El consumer ya consume vía `file:../../aurora-core-back` con `pnpm install`, por lo que la publicación a npm puede esperar al release coordinado.
- **7.1** Bump del CLI al release real. El `package.json` permanece en `1.0.0`. El CHANGELOG existente ya declara que la próxima publicación será `3.0.0` (combina con `decouple-review-and-add-origin-subcommand`). El usuario hará el bump al release.

## Correction (post-archive) — `uniqueKey` follow-up cancelado

La **Decisión #8** del `design.md` original planteaba un follow-up `align-pivot-uniquekey-snake-case` para alinear `uniqueKey: 'Uq01<PascalCase>'` a snake_case. **Esa decisión se basaba en una asunción errónea: que `uniqueKey` se materializaba como nombre de constraint físico en Postgres.** Tras regen + arranque del consumer con `synchronize: true`, la inspección directa de Postgres (`pg_constraint` + `pg_indexes`) revela:

- El UNIQUE constraint físico del pivot `iam_role_account` se llama `iam_role_account_role_id_account_id_key` — convención estándar de Postgres `<table>_<col1>_<col2>_key`, ya en snake_case sin intervención del codegen.
- Cero coincidencias en `pg_constraint` o `pg_indexes` para los strings `Uq01...` ni `uq01_...` en TODA la BD.

**Conclusión:** `uniqueKey:` en `@BelongsToMany` (sequelize-typescript) es un **label interno** que Sequelize usa exclusivamente para **agrupar columnas del mismo UNIQUE compuesto** (decirle a Sequelize "estas dos columnas forman parte del mismo constraint, no dos separados"). NO se traduce a un identifier físico en Postgres. La preocupación por Postgres folding no aplica.

**Estado:** el follow-up se cancela. La requirement "uniqueKey of belongsToMany pivot remains PascalCase" en `openspec/specs/db-naming-convention/spec.md` permanece válida — pero la razón cambia: NO es "follow-up pendiente", sino "label interno de Sequelize, no identifier físico — no hay nada que alinear". Spec canonical actualizado tras esta corrección.

## Inventario de YAMLs auditados

Auditoría de `relationship.key` ejecutada durante el design sobre `/Users/carlos/Projects/aurora/aurora-catalyst/blueprint` (5 valores únicos, todos camelCase trivial):

| Valor (camelCase YAML) | `toSnakeCase()` emitido |
|---|---|
| `id` | `id` |
| `businessPartnerId` | `business_partner_id` |
| `equipmentId` | `equipment_id` |
| `purchaseInvoiceHeaderId` | `purchase_invoice_header_id` |
| `salesInvoiceHeaderId` | `sales_invoice_header_id` |

Ningún valor exótico. El corpus camelCase es seguro bajo la transformación template-side.

## Pointers

- Capability: `openspec/specs/db-naming-convention/spec.md` (creado desde el delta de este change).
- Snapshot regression test: `test/codegen/backend/snake-case-naming.test.ts` (17 assertions, fixture en `test/codegen/backend/__fixtures__/blueprint/iam/snake-case-sample.aurora.yaml`).
- Convención documentada en el scaffold: `src/templates/backend/application/CLAUDE.md` → sección "Database naming convention".
- CHANGELOG `[Unreleased]` entry: `CHANGELOG.md` → **BREAKING CHANGE — DB identifier naming**.
