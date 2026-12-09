## Context

Aurora Catalyst CLI genera el back de cada proyecto a partir de schemas YAML. El template del modelo Sequelize (`__bounded_context_name__-sequelize-__module_name__.model.ts.eta`) es el seam que materializa cada aggregate como una clase decorada con `@Table` + `@Column` + relaciones (`@BelongsTo`, `@HasMany`, `@BelongsToMany`, `@ForeignKey`). El template también compone índices vía el helper `it.gen.indexesManager()` definido en `src/generator/utils/code-gen.ts`.

**Estado actual verificado en el template:**

- L86: `modelName: '<%= toPascalCase(bc) %><%= toPascalCase(mod) %>'` → emite `IamTag` (PascalCase). No hay `tableName`, por lo que Sequelize usa `modelName` como nombre físico.
- L110, 132, 139, 169, 192: `<%= toCamelCase(getPropertyName(prop)) %>` se usa tanto para el string `field:` (físico) como para el identifier TypeScript de la propiedad (lógico).
- L125: `key: '<%= getReferenceKeyProperty(prop) %>'` emite el nombre físico de la columna referenciada sin transformación de case (`getReferenceKeyProperty` puede devolver `id`, `rowId`, etc.).
- L147, 155: `foreignKey: '<%= toCamelCase(getPropertyName(prop)) %>'` para `@BelongsTo` y pivot — son strings físicos de FK en DB.
- L163: `foreignKey: '<%= prop.relationship.key %>'` para `@HasMany` — usa el `key` literal del YAML sin transformación.
- L176: `uniqueKey: 'Uq01<%= toPascalCase(prop.relationship.pivot.aggregateName) %>'` — nombre lógico de Sequelize, no físico.
- L185: `field: '<%= toCamelCase(prop.relationship.singularName) %>Ids'` — campo denormalizado del pivot, FÍSICO.
- L149: `<%= toCamelCase(prop.relationship.field) %>` — identifier TypeScript del lado `belongsTo` (lógico, NO físico).

**Estado actual verificado en `indexesManager` (`src/generator/utils/code-gen.ts:167-205`):**

- L185, 189, 192: emite `${indexField}` e `${indexProperty.name}` sin transformación de case. Estos son strings físicos del array `fields:` en `@Table.indexes`.

**Estado actual verificado en el scaffold:**

- `src/templates/backend/application/src/@aurora/core.module.ts:14,26` importa `SequelizeConfigModule` desde `@aurorajs.dev/core-back`. La CLI NO controla el `forRoot` de Sequelize — vive en core-back.

**Helper existente:** `toSnakeCase` ya está implementado en `src/generator/utils/string-utils.ts:31` y debería estar expuesto en `it.fmt` (a confirmar durante el apply).

**Postgres folding:** identifiers no comillados se lowerizan automáticamente. Cualquier identifier mixed-case obliga a comillar TODO el SQL del ecosistema (psql, pg_dump, vistas, triggers, replicación lógica, FDWs).

## Goals / Non-Goals

**Goals:**

- Que el SQL emitido por Sequelize (a partir de los modelos generados) use identifiers snake_case sin necesidad de comillas dobles: `SELECT row_id, created_at FROM iam_tag`.
- Mantener la API TypeScript intacta: `IamTagModel.rowId`, `account.createdAt`, `tag.applications[]`. Los identifiers del lado lógico permanecen camelCase / PascalCase.
- Aislar el cambio en el codegen — los 3-4 archivos del CLI son la única superficie modificada; el código generado se actualiza por regeneración (no migración manual de código).
- Convención por defecto en el scaffold (`underscored: true`) como safety net para columnas en las que el codegen omita `field:` explícito o para modelos hand-authored futuros.

**Non-Goals:**

- Migración de bases de datos existentes (`ALTER TABLE ... RENAME`). Riesgo y blast radius de producción incompatibles con este change — se gestiona en un proposal separado, posterior al regen.
- Auditoría de repos custom hand-written que usen identifiers literales en queries raw (`sequelize.query(...)`). Inventariar con `rg '"[a-z][a-zA-Z]+":' backend/src --type ts` antes de mergear cada proyecto consumidor.
- Renombrar identifiers TypeScript (propiedades de modelo, métodos, tipos, value objects). Los APIs `IamTagModel.rowId` siguen idénticos para no romper handlers, repos, value objects y mappers de toda la app.
- Cambiar las constantes lógicas `TIMESTAMP_FIELDS` (`src/generator/domain/config.ts:19`). Son nombres de PROPIEDAD TS, no de columna — la transformación a snake_case ocurre en el template.
- Modificar el decorador `@Auditable()` upstream — solo registra hooks, no declara columnas.

## Decisions

### 0. El YAML es la única fuente de verdad y permanece SIEMPRE en camelCase

**Decisión fundacional:** los schemas `*.aurora.yaml` declaran TODO en camelCase — propiedades (`name`, `rowId`, `createdAt`), claves de relación (`key`, `field`, `singularName`), nombres de aggregate (`aggregateName: IamTenant`, PascalCase para clases pero camelCase para identifiers de propiedad). El YAML NUNCA contiene snake_case. Esto es coherente con la convención que ya existe para `properties[].name` (camelCase en YAML → string `field:` snake_case en el modelo emitido).

**Contrato:** la traducción a snake_case es responsabilidad EXCLUSIVA del codegen — `.eta` o helpers de generación. El YAML, el dominio (`src/generator/domain/`) y los DTOs internos del CLI manejan únicamente identifiers lógicos camelCase. Los autores de YAMLs no necesitan saber cómo se llama una columna en Postgres.

**Implicación para esta regla aplicada a `relationship.key`:** los YAMLs siguen declarando `key: 'businessPartnerId'`. El template, al emitirlo como `foreignKey:` o `references.key:` físico, envuelve el valor en `toSnakeCase()`. No se modifica ningún YAML.

**Alternativa considerada:** exigir snake_case en YAMLs (`key: 'business_partner_id'`). **Rechazada** porque (a) rompe la coherencia con `properties[].name` que ya es camelCase, (b) fuerza a los autores de YAMLs a pensar en el nombre físico de DB, (c) duplica esfuerzo cognitivo (escribir lo mismo dos veces en formatos distintos según el contexto), (d) requeriría migrar todos los YAMLs existentes.

### 1. Snake_case se aplica en EL TEMPLATE, no en el dominio

**Decisión:** todas las transformaciones `toSnakeCase()` se aplican dentro del `.eta` (lado de presentación) o en helpers de codegen (`indexesManager`). El dominio (`src/generator/domain/`) sigue manejando nombres lógicos camelCase, en línea con la Decisión #0.

**Alternativa considerada:** introducir un helper `getPhysicalColumnName(prop)` en `src/generator/domain/` que devuelva ya el nombre físico. **Rechazada** porque mezcla dos espacios de nombres (lógico/físico) en la misma API de dominio. Es más limpio mantener el dominio en camelCase y aplicar la transformación visible en el template.

### 2. Doble emisión: `modelName` (PascalCase) + `tableName` (snake_case)

**Decisión:** mantener `modelName: 'IamTag'` (útil para logs de Sequelize, errores legibles, devtools) y añadir `tableName: 'iam_tag'` (nombre físico en DB). Ambos coexisten en el decorador `@Table`.

**Alternativa considerada:** solo `tableName`. **Rechazada** porque Sequelize usa `modelName` para identificar el modelo en logs y mensajes de error; mantenerlo en PascalCase es más legible en stack traces.

### 3. `underscored: true` global como safety net — patch upstream en `@aurorajs.dev/core-back`

**Decisión:** configurar `define: { underscored: true, freezeTableName: true }` directamente en el `useFactory` de `SequelizeConfigModule` upstream (`/Users/carlos/Projects/aurora/aurora-core-back/src/infrastructure/persistence/sequelize/sequelize-config.module.ts`). Esto garantiza que, si algún `field:` se omite por error en futuras revisiones del template o en modelos hand-authored, Sequelize aplique automáticamente snake_case en lugar de filtrar PascalCase al SQL.

**Estado actual del upstream verificado:** `SequelizeConfigModule` no declara `define:` (líneas 15-27 del fichero). La adición es un single-line append al objeto de configuración devuelto por `useFactory`.

**Cambio concreto en upstream:**

```diff
   return {
     dialect: configService.get<Dialect>('DATABASE_DIALECT'),
     ...
     autoLoadModels: true,
     models: [],
+    define: {
+      underscored: true,
+      freezeTableName: true,
+    },
   };
```

**Alternativa considerada — wrapper local en el scaffold.** Crear un módulo en `src/templates/backend/application/src/@aurora/modules/sequelize/` que extienda `SequelizeConfigModule` aplicando los opts globales. **Rechazada** porque (a) la configuración de Sequelize conceptualmente vive en `SequelizeConfigModule`, (b) el wrap pollutearia el scaffold con un workaround de un único `define`, (c) todos los consumidores de core-back se benefician del patch upstream sin coordinación adicional.

**Implicación de versionado:** core-back también requiere bump de versión (minor, no breaking — `define` con `underscored: true` solo afecta a modelos sin `field:` explícito; modelos generados por el CLI siguen funcionando idénticamente porque el `field:` explícito gana sobre el global).

**Cleanup opcional follow-up:** con `freezeTableName: true` global, el `freezeTableName: true` por modelo en el template (`@Table({ freezeTableName: true, ... })`) queda redundante. NO se elimina en este change para mantener el template auto-contenido y robusto frente a fallback de la config global.

### 4. `uniqueKey: 'Uq01...'` permanece en PascalCase

**Decisión:** la línea 176 (`uniqueKey: 'Uq01<%= toPascalCase(pivot.aggregate) %>'`) NO se modifica. Sequelize usa `uniqueKey` como nombre lógico interno del constraint — no se traduce 1-a-1 a un identifier físico de DB (Sequelize sí genera el nombre del UNIQUE constraint en DB, pero a partir de ese label más la convención interna).

**Alternativa considerada:** cambiar a `uq01_<snake>` por consistencia. **Diferida.** Sin verificación previa del nombre final que Sequelize genera en Postgres para el constraint, el cambio puede romper migrations y queries que referencian el nombre del constraint. Esta decisión es separable de la regla general y puede tratarse en un follow-up si emerge inconsistencia.

### 5. `prop.relationship.field` (L149) permanece en camelCase

**Decisión crítica:** `<%= toCamelCase(prop.relationship.field) %>` en L149 NO cambia. Es el identifier TypeScript del lado `belongsTo` (la propiedad del modelo que devuelve la entidad relacionada, p. ej. `account.role`). Es lógico, no físico.

**Riesgo:** confundir físico con lógico durante la implementación. Mitigación: los tests de snapshot deben verificar que el lado izquierdo de cada `:` permanece camelCase / PascalCase.

### 6. `prop.relationship.key` (L163) SHALL pasar por `toSnakeCase()`

**Decisión:** envolver `prop.relationship.key` (L163, `@HasMany`) con `toSnakeCase()`. Es el `foreignKey` físico de la tabla hija. Edge case: valores válidos del YAML (`id`, `rowId`) → `toSnakeCase('id') = 'id'`, `toSnakeCase('rowId') = 'row_id'`. Confirmar que no hay YAMLs en proyectos consumidores con valores exóticos antes de regenerar.

### 7. Test fixture obligatorio

**Decisión:** añadir un test fixture que genere un módulo dummy (con primary key, m2o, o2m, m2m con pivot, índices) y compare el output contra snapshot. El snapshot debe capturar:

- `tableName` en snake_case.
- Todos los `field:` en snake_case.
- Lado TypeScript intacto.
- Indexes con fields snake_case.
- Constraints / FKs físicas en snake_case.

Esto previene regresiones futuras donde alguien añada un `field:` nuevo en el template y olvide la transformación.

## Risks / Trade-offs

- **[Riesgo: BD existentes incompatibles]** Cualquier proyecto consumidor con BD productiva en PascalCase queda incompatible tras regen. → Mitigación: la migración SQL se trata en un change separado y dependiente. Documentar en el archive-memo que regenerar requiere migration coordinada.

- **[Riesgo: confundir físico/lógico al editar el template]** Aplicar `toSnakeCase()` por error a un identifier TypeScript rompe la API del modelo. → Mitigación: comentar la regla en el template (con la convención de "lado izquierdo de `:` = lógico"), y reforzar con test snapshot.

- **[Riesgo: `prop.relationship.key` con valores exóticos]** Si algún YAML declara `key: 'some Weird Key'`, `toSnakeCase` puede generar identifiers inesperados. → Mitigación: añadir `rg "key:" blueprint/**/*.aurora.yaml` como check pre-merge para inventariar; documentar en archive-memo.

- **[Riesgo: cambio en el nombre del `unique constraint` de pivots]** La línea 176 queda PascalCase. Si Sequelize genera el nombre del constraint físico a partir de `uniqueKey`, hay potencial inconsistencia entre el nombre del constraint y la convención. → Mitigación: documentar como follow-up; verificar con un dummy pivot regenerado.

- **[Riesgo: `underscored: true` produce columnas inesperadas en modelos hand-authored]** Si un dev escribe un modelo manualmente sin `field:`, Sequelize ahora convierte automáticamente sus columnas a snake_case. → Mitigación: es el comportamiento deseado (safety net). Documentar en el CLAUDE.md del scaffold para que los devs sepan que pueden omitir `field:` si quieren snake_case automático.

- **[Trade-off: bump major del CLI]** Breaking change para todos los proyectos. → Aceptado: el código generado es regenerable; la fricción permanente con Postgres folding es mayor coste.

## Migration Plan

1. **PR 1 (este change — CLI):** template + helper `indexesManager` + scaffold safety net + test fixture snapshot. Bumpear **major** del CLI.
2. **PR 2 (post-merge, change separado):** generar migration SQL (`ALTER TABLE ... RENAME` masivo) para los proyectos consumidores que ya tengan BD productiva. Cada proyecto coordina su despliegue con ventana de mantenimiento.
3. **Comunicación:** changelog mayor del CLI con sección "Breaking: DB identifier naming". Lista explícita de los proyectos que requieren migration coordinada.

**Rollback strategy:** si el cambio genera regresiones críticas, revert del PR del CLI restaura el comportamiento PascalCase / camelCase. Los proyectos que ya hayan regenerado y migrado SQL deben mantener la nueva convención (la migration SQL no se rollbackea trivialmente).

## Open Questions

(Todas cerradas — ver Decisiones #8 y #9.)

## Decisiones cerradas tras review

### 8. `uniqueKey` de pivots — alinear a snake_case como follow-up SEPARADO

**Decisión:** este change MANTIENE `uniqueKey: 'Uq01<PascalCase>'` sin tocar (Decisión #4). Se abrirá un change separado posterior para alinearlo a `uq01_<snake_case>` una vez verificado el nombre que Sequelize genera para el UNIQUE constraint en Postgres con un pivot regenerado.

**Por qué follow-up y no aquí:**

- Requiere verificación empírica con un pivot regenerado contra Postgres real para confirmar cómo Sequelize traduce `uniqueKey` al nombre físico del constraint.
- Aislar el cambio facilita el rollback si emergen incompatibilidades con migrations existentes que referencien el nombre del constraint.
- El alcance de este change ya es alto (template + helper + scaffold + core-back). Añadir una decisión que requiere validación adicional contra producción rompe la cohesión.

### 9. Auditoría de `relationship.key` en `/Users/carlos/Projects/aurora/aurora-catalyst/blueprint` — completada

**Propósito de la auditoría:** dado que la Decisión #0 fija que los YAMLs permanecen camelCase y la traducción ocurre en el template, esta auditoría NO pretendía evaluar si el formato del YAML debía cambiar. Solo verifica que el corpus camelCase existente es lo suficientemente limpio para que `toSnakeCase()` produzca identifiers físicos predecibles. Caracteres exóticos (acrónimos dobles tipo `XMLHttpRequest`, separadores no estándar, mayúsculas embebidas raras) podrían generar identifiers físicos inesperados en el SQL emitido — el audit confirma que no hay tales casos.

**Inventario completo (5 valores únicos, todos triviales):**

| Valor declarado (YAML, camelCase) | `toSnakeCase()` (emitido por el template) | Notas |
|---|---|---|
| `id` | `id` | Idempotente (single word, ya lowercase) |
| `businessPartnerId` | `business_partner_id` | camelCase puro → conversión limpia |
| `equipmentId` | `equipment_id` | camelCase puro → conversión limpia |
| `purchaseInvoiceHeaderId` | `purchase_invoice_header_id` | camelCase puro → conversión limpia |
| `salesInvoiceHeaderId` | `sales_invoice_header_id` | camelCase puro → conversión limpia |

**Conclusión:** los YAMLs NO se modifican. La transformación template-side es segura sobre todo el corpus existente. El riesgo señalado en **Risks / Trade-offs** ("`prop.relationship.key` con valores exóticos") queda mitigado para este corpus.

## Coordination

Este change toca DOS repos:

- `aurora-catalyst-cli` (este repo) — template del modelo, helper `indexesManager`, snapshot test, bump major.
- `@aurorajs.dev/core-back` (`/Users/carlos/Projects/aurora/aurora-core-back`) — `define: { underscored: true, freezeTableName: true }` en `SequelizeConfigModule`, bump minor.

**Orden de merge:** el patch de core-back puede mergearse y publicarse independientemente (no rompe nada). El CLI debe esperar a que la nueva versión de core-back esté publicada para bumpear el peer dependency.

**Test cross-repo:** antes de publicar el CLI, regenerar un proyecto de prueba apuntando al nuevo core-back (vía `pnpm link` local) y verificar que la app arranca y persiste un aggregate sin errores de naming.
