## Why

Cuando el `front.displayField` de un aggregate DESTINO de una relación es un campo embedded-i18n (`isI18n: true`, `i18nStrategy` sin fijar o `'embedded'`), el template `__module_name__.columns.ts.eta` emite columnas ROTAS en las tres ramas de relación — FK many-to-one/BelongsTo (`:108-131`), HasOne (`:132-157`) y many-to-many (`:158-188`):

1. **Wire/accessor**: las tres ramas emiten `accessorFn: (row) => row.<rel>?.<field>` sobre el nombre lógico escalar (p. ej. `section.label`), pero el wire GraphQL entrega el mapa `<field>I18n` (post-commit `6fc0c092`), no el escalar. La resolución del displayField va vía `it.crossSchema.getTargetDisplayField(...)` (`cross-schema-resolver.ts:86-99`), que carga el schema destino y devuelve SOLO el string del primer identificador, descartando `isI18n`/`i18nStrategy`. La celda renderiza vacío.
2. **Render**: sin resolución por locale del mapa jsonb del destino.
3. **Query**: `id: '<rel>.<field>'` apunta a una columna inexistente en backend; sort (la FK emite `sortable: true`) y search rotos. Debería apuntar a `<rel>.<field>I18nSearchText`, la columna física real del destino.

El mecanismo para columnas i18n PROPIAS del host ya existe en el mismo template (`:54-107`, live-bug fix contra el consumidor real): helper `resolve<Field>(row)` con cadena de fallback activeLang → `environment.lang.base` → `row.translatedLocales?.[0]` → `''`, e `id` apuntando a `<field>I18nSearchText`. Las relaciones nunca recibieron ese mismo tratamiento.

Hoy el bug es LATENTE (ningún consumidor lo dispara: `group` usa displayField `{code}`, `country` es table-strategy) — es trabajo de contrato preventivo que cierra el follow-up flagueado en el archive-memo de `emit-embedded-i18n-locale-validation` (D7, "display i18n en columnas de relación").

## What Changes

- **Nuevo helper de dominio `getTargetDisplayFieldInfo(modulePath)`** en `cross-schema-resolver.ts` → `{ name, isEmbeddedI18n, i18nName?, searchTextName? }` en UNA sola carga de schema destino, reusable por las tres ramas del template. `getTargetDisplayField` se mantiene sin cambios para los consumidores que solo necesitan el identificador escalar.
- **Las tres ramas de relación del columns template resuelven el display por locale cuando el destino es embedded-i18n**: `accessorFn` que resuelve el mapa `<rel>?.<field>I18n` con la misma cadena de fallback que las columnas propias, e `id` apuntando a `<rel>.<field>I18nSearchText`. FK m2o mantiene `sortable: true` (ahora sobre searchText, consistente con las columnas propias); m2m mantiene la regla de NO sortable. Cuando el destino NO es embedded-i18n (table-strategy o sin i18n) el output es byte-idéntico al actual.
- **Helper de runtime compartido `resolveI18nValue(...)`** hand-authored en `@aurora` del consumidor (análogo a `use-aggregate-shell.ts`, NO emitido por el CLI). El codegen emite LLAMADAS a ese helper en lugar de closures por campo, y la emisión de columnas PROPIAS existente (`:54-107`) se refactoriza para usar el mismo helper — no conviven dos patrones. Se entrega como briefing cross-repo, igual que use-aggregate-shell.
- **La subselección de relación GraphQL emite `translatedLocales` del target** (`__module_name__.graphql.ts.eta`) cuando el aggregate destino tiene campos embedded-i18n — hoy `translatedLocales` solo se emite gateado por el schema HOST (`:82-87`). Sin ese dato el último eslabón de la cadena de fallback (`translatedLocales[0]` del target) no está disponible en la fila.

Sin cambios en el YAML ni en la capa de wire de query: los builders del Query DSL del consumidor ya resuelven el dot-path `<rel>.<field>I18nSearchText` a nested where / order contra la columna física.

## Capabilities

### New Capabilities

<!-- Ninguna capability nueva: las columnas de relación y la subselección GraphQL ya son parte de frontend-module-generator; la resolución embedded es parte de data-i18n-embedded-codegen. -->

### Modified Capabilities

- `frontend-module-generator`: las tres columnas de relación (`FK column auto-include`, `One-to-one column emission`, `Many-to-many relationship list column`) pasan a resolver el display por locale cuando el destino es embedded-i18n (accessorFn sobre el mapa vía helper compartido, `id` sobre `<field>I18nSearchText`); se AÑADE el helper de dominio `getTargetDisplayFieldInfo` y el contrato del helper de runtime compartido `resolveI18nValue` que unifica la resolución de columnas propias y de relación (el codegen emite llamadas, no closures).
- `data-i18n-embedded-codegen`: se AÑADE el requisito de que la subselección de relación en el `.graphql.ts` frontend exponga el `translatedLocales` del aggregate destino cuando este tiene campos embedded-i18n, para completar la cadena de fallback de resolución de display.

## Impact

- **Templates (CLI, este repo)**: `frontend/module/__module_name__/__module_name__.columns.ts.eta` (tres ramas de relación + refactor de la emisión de columnas propias al helper compartido); `frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta` (subselección de relación emite `translatedLocales` del target).
- **Dominio (CLI)**: `src/generator/domain/cross-schema-resolver.ts` (nuevo `getTargetDisplayFieldInfo`, expuesto vía `it.crossSchema`). No requiere tocar `template-engine.ts` — todo lo necesario (`it.crossSchema`, `it.i18nEmbedded`, `it.mappers.requireSchemaFromPropertyRelationship`, `it.filters.getDisplayFieldFirstIdentifier`) ya está inyectado.
- **Tests (CLI)**: nuevos tests render-and-assert (Mocha+Chai) sobre `columns.ts.eta` con relaciones a target embedded-i18n (fixture `iam/widget-with-i18n-relations` ya existe: FK m2o → `section` embedded-i18n, m2m → `section`, FK m2o → `section-table` como control negativo table-strategy). El gap está confirmado: `i18n-embedded-columns.test.ts` cubre columns solo con schemas inline SIN relaciones, y `i18n-relation-target-embedded.test.ts` cubre `graphql.ts`, no columns. Un test adicional cubre el nuevo `translatedLocales` del target en la subselección.
- **Consumidor (`aurora-catalyst`)**: dependencia cross-repo del helper hand-authored `resolveI18nValue` en `@aurora` (briefing), a crear antes de aceptar los `.origin`. Los `.origin` de `columns.ts` de módulos con FK/m2m a un target embedded-i18n migran al patrón por helper; regens posteriores diff-free. El catalyst linkado corre desde `dist/` — `pnpm build` del CLI antes de probar en el consumidor.
- **Fuera de alcance**: estrategia `table` (su escalar ES el contrato de lectura, resuelto server-side vía `Content-Language` — invariante byte-idéntico); columnas de array-of-enum; cualquier cambio en la capa de wire de query del consumidor; migración manual de YAMLs del consumidor.
