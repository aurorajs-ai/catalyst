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
- **7.4** Follow-up `align-pivot-uniquekey-snake-case`: alinear `uniqueKey:` de `@BelongsToMany` (línea 176 del template del modelo) de `'Uq01<PascalCase>'` a `'uq01_<snake>'` tras verificación empírica del nombre que Sequelize genera para el constraint en Postgres.

## Inventario de YAMLs auditados

Auditoría de `relationship.key` ejecutada durante el design sobre `/Users/carlos/Projects/aurora/aurora-catalyst/cliter` (5 valores únicos, todos camelCase trivial):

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
- Snapshot regression test: `test/codegen/backend/snake-case-naming.test.ts` (17 assertions, fixture en `test/codegen/backend/__fixtures__/cliter/iam/snake-case-sample.aurora.yaml`).
- Convención documentada en el scaffold: `src/templates/backend/application/CLAUDE.md` → sección "Database naming convention".
- CHANGELOG `[Unreleased]` entry: `CHANGELOG.md` → **BREAKING CHANGE — DB identifier naming**.
