## Why

El codegen actual emite identificadores PascalCase para tablas (`IamTag`) y camelCase para columnas (`rowId`, `createdAt`) en los modelos Sequelize. Postgres aplica *case-folding* (lowerización) a cualquier identifier sin comillar, por lo que estos nombres obligan a comillar TODO el SQL del ecosistema (psql, pg_dump, vistas, triggers, replicación lógica, EXPLAIN, FDWs, dashboards de DBA). El resultado es una capa de fricción permanente con el motor — incompatible con la convención idiomática de Postgres y con cualquier herramienta que asuma identifiers no comillados.

La solución es ortogonal: que la base de datos vea `iam_tag`, `row_id`, `created_at` (snake_case), mientras TypeScript y el modelo Aurora siguen viendo `IamTagModel.rowId` (camelCase). Sequelize soporta este mapping nativamente vía `field:` por columna y `underscored: true` global. El cambio es de **codegen** — el código generado es regenerable por construcción, lo que minimiza el blast radius en el CLI (3-4 archivos).

## What Changes

- **BREAKING** El template del modelo Sequelize (`__bounded_context_name__-sequelize-__module_name__.model.ts.eta`) SHALL emitir `tableName` en snake_case (`iam_tag`) y mantener `modelName` en PascalCase para logs. Cada `@Column({ field: ... })` SHALL emitir el nombre físico en snake_case (`row_id`, `created_at`).
- **BREAKING** Las relaciones `belongsTo` / `belongsToMany` SHALL emitir `foreignKey` y `references.key` en snake_case (lado físico de DB). El identifier TypeScript del lado `belongsTo` (p. ej. `targetKey`) permanece en camelCase.
- **BREAKING** El pivot field para m2m (línea 185 del template) SHALL emitir `<singular>_ids` en lugar de `<singular>Ids`.
- **BREAKING** El helper `indexesManager` (`src/generator/utils/code-gen.ts`) SHALL aplicar `toSnakeCase()` a `indexProperty.name` y a cada elemento de `indexProperty.indexFields` antes de inyectarlos en el string del decorador `@Table.indexes` (afecta modelo principal y modelo i18n).
- El scaffold de aplicación (`src/templates/backend/application/src/@aurora/`) SHALL configurar `SequelizeModule.forRoot({ define: { underscored: true, freezeTableName: true } })` como safety net para columnas omitidas accidentalmente.
- Los identifiers TypeScript (lado izquierdo del `:` en los decoradores, nombres de propiedad de modelo, métodos y tipos) NO cambian — siguen en camelCase / PascalCase según corresponda.
- `TIMESTAMP_FIELDS` en `src/generator/domain/config.ts:19` NO cambia — son nombres lógicos de propiedad TS, la transformación a snake_case ocurre en el template.

## Capabilities

### New Capabilities

- `db-naming-convention`: Define la regla cross-cutting de naming entre código (camelCase / PascalCase en TS) y base de datos (snake_case en Postgres) para todo el código emitido por el codegen — modelo principal, modelo i18n, índices y configuración global de Sequelize. Establece cómo el codegen traduce nombres lógicos (propiedades del YAML, nombres de aggregate / bounded context, claves de relación) a identifiers físicos de DB.

### Modified Capabilities

<!-- Ninguna. Los specs existentes cubren contratos no afectados por esta regla de naming. -->

## Impact

**Código del CLI afectado** (4 archivos):

- `src/templates/codegen/backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.model.ts.eta` — emisión del modelo principal (líneas 86, 110, 125, 147, 155, 163, 176, 185 según briefing).
- `src/generator/utils/code-gen.ts:167-205` — helper `indexesManager`.
- `src/templates/backend/application/src/@aurora/` — config global de `SequelizeModule.forRoot`.
- Posiblemente partial del modelo i18n (verificar durante el design).

**Código generado afectado** (en proyectos consumidores): todos los modelos Sequelize regenerados producirán SQL con identifiers snake_case sin comillas. Esto es una breaking change para cualquier base de datos existente que ya contenga tablas en PascalCase / columnas en camelCase.

**Fuera de scope** (changes separados):

1. Migración SQL (`ALTER TABLE ... RENAME`) para entornos con datos productivos.
2. Auditoría de repos custom escritos a mano que usen identifiers literales en queries raw (`rg '"[a-z][a-zA-Z]+":'`).

**Versionado:** este cambio requiere bump de **major** del CLI — el código generado deja de ser compatible con bases de datos creadas por versiones anteriores del CLI.
