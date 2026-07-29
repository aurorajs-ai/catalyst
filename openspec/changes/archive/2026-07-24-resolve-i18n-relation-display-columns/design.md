## Context

Grounded contra el código real del CLI (leído para este diseño) y el consumidor `aurora-catalyst`:

- **Template de columnas** — `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`. Ya resuelve el display de columnas PROPIAS embedded-i18n (`:54-107`): por cada campo `isI18n` bajo estrategia no-`table` emite un closure `resolve<Field>(row)` que lee el mapa `row.<field>I18n` y aplica la cadena de fallback `translator.getActiveLang()` → `environment.lang.base` → `row.translatedLocales?.[0]` → `''`, con `id: '<field>I18nSearchText'`. Las tres ramas de RELACIÓN (`:108-131` FK m2o/BelongsTo, `:132-157` HasOne, `:158-188` m2m) NO tienen esa consciencia: emiten `accessorFn: (row) => row.<rel>?.<field>` sobre el escalar lógico y `id: '<rel>.<field>'`, ambos derivados de `it.crossSchema.getTargetDisplayField(modulePath)`, que descarta `isI18n`/`i18nStrategy`.
- **Resolver cross-schema** — `src/generator/domain/cross-schema-resolver.ts`. `getTargetDisplayField(modulePath)` carga el schema destino y devuelve `getDisplayFieldFirstIdentifier(targetSchema)` (solo el string). No expone si ese identificador es un campo embedded-i18n.
- **Helper de dominio i18n** — `src/generator/domain/i18n-embedded.ts`. `isEmbeddedI18n(hasI18n, i18nStrategy)`, `buildI18nEmbeddedColumns(field)` → `{ i18nName: '<base>I18n', searchTextName: '<base>I18nSearchText', ... }`. Expuesto como `it.i18nEmbedded`.
- **Template GraphQL** — `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`. La subselección de relación (bucles `:24-26` m2m con `targetSchemaM2m`, `:75-77` m2o/HasOne con `targetSchema`) ya emite `<field>I18n` vía `it.i18nEmbedded.getI18nSelectionName(...)` decidiendo por el `i18nStrategy` del TARGET. Pero la emisión de `translatedLocales` (`:82-87`) está gateada por `it.filters.hasI18nProperties(it.schema.aggregateProperties)` — el schema HOST — así que la fila trae el `translatedLocales` propio pero NO el del target de una relación.
- **Consumidor** — `aurora-catalyst/frontend/src/@aurora/` contiene helpers hand-authored NO emitidos por el CLI (`lib/use-aggregate-shell.ts`, `pipes/to-options.pipe.ts`, `validators/`). El columns template ya importa símbolos de `@aurora` (`type DataTableColumnDef`, `BooleanCell`, `EnumCell`) vía `path: '@aurora'` (barrel).

Input de este diseño: las decisiones cerradas con el usuario (D1-D4 abajo) y el archive-memo de `emit-embedded-i18n-locale-validation` (follow-up D7: "display i18n en columnas de relación").

## Goals / Non-Goals

**Goals:**

- Que las tres ramas de relación del columns template resuelvan el display por locale (paridad con las columnas propias) cuando el aggregate destino tiene un `displayField` embedded-i18n.
- Que el `id` de esas columnas apunte a la columna física real del destino (`<rel>.<field>I18nSearchText`), reparando sort/filter/search.
- Unificar la resolución de columnas propias y de relación en UN solo helper de runtime compartido (`resolveI18nValue`), eliminando los closures por campo.
- Completar el dato de fila que la cadena de fallback necesita: exponer el `translatedLocales` del target en la subselección de relación GraphQL.
- Preservar byte-idéntico el output cuando el destino NO es embedded-i18n (table-strategy o sin i18n).

**Non-Goals:**

- Estrategia `table` — el escalar del destino ES su contrato de lectura, resuelto server-side vía `Content-Language`; sus columnas de relación no cambian.
- Columnas de array-of-enum y otras ramas escalares no relacionadas con i18n.
- Cualquier cambio en la capa de wire de query del consumidor: los builders del Query DSL ya resuelven el dot-path `<rel>.<field>I18nSearchText`.
- Migración manual de YAMLs del consumidor y de otros aggregates i18n.

## Decisions

### D1. Fallback completo en relaciones (paridad con columnas propias) — CERRADA con el usuario

La resolución de display de una columna de relación embedded-i18n usa la MISMA cadena de fallback que las columnas propias: `activeLang` → `environment.lang.base` → `translatedLocales[0]` del TARGET → `''`. Esto implica exponer el `translatedLocales` del target en la subselección GraphQL (ver D5): la emisión de `translatedLocales` en `graphql.ts.eta` (`:82-87`), hoy gateada solo por el schema HOST, se extiende a la subselección de relación cuando el target tiene campos embedded-i18n. Sin ese dato, el tercer eslabón de la cadena quedaría siempre `undefined` en la fila.

### D2. Helper de runtime compartido en `@aurora`, hand-authored, no emitido — CERRADA con el usuario

En vez de seguir emitiendo closures por campo, se centraliza la resolución en una función hand-authored `resolveI18nValue(...)` que vive en el `@aurora` del CONSUMIDOR (análogo a `use-aggregate-shell.ts`: hand-authored, NO emitido por el CLI). El codegen emite LLAMADAS a ese helper, tanto en las columnas de relación (nuevo) como en las columnas propias (refactor de `:54-107`) — no deben convivir dos patrones. El fichero del consumidor NO es parte de este repo: el change lo declara como dependencia cross-repo vía briefing, igual que use-aggregate-shell.

- **Firma decidida por el implementador de este proposal** (el prompt la dejó abierta): `resolveI18nValue(map: Record<string, string> | null | undefined, activeLang: string, translatedLocales?: string[] | null): string`. El helper aplica internamente la cadena `map[activeLang] ?? map[environment.lang.base] ?? (translatedLocales?.[0] ? map[translatedLocales[0]] : undefined) ?? ''`. Se pasa `activeLang` como argumento (el caller tiene el `translator`, el helper se mantiene testeable sin inyectar TranslocoService); el helper importa `environment` de su propio proyecto (puede, vive en `@aurora` del consumidor) para el segundo eslabón. Esto mantiene el helper puro respecto al idioma activo y evita acoplarlo a Transloco.
- **Ubicación e import decididos por el implementador**: el fichero vive en `aurora-catalyst/frontend/src/@aurora/lib/resolve-i18n-value.ts` (junto a `use-aggregate-shell.ts`) y se re-exporta por el barrel de `@aurora`, de modo que el columns template lo importe con `path: '@aurora'` — el MISMO path que ya usa para `DataTableColumnDef`/`BooleanCell`/`EnumCell`. Se añade `'resolveI18nValue'` al `auroraItems` del import manager cuando hay columnas (propias o de relación) embedded-i18n. Justificación del path: el template ya centraliza sus imports de librería en el barrel `@aurora`; añadir un segundo path (`@aurora/lib/...`) para un helper análogo fragmentaría el import manager sin ganancia.

- **Llamada emitida** (columna propia): `accessorFn: (row) => resolveI18nValue(row.<field>I18n as Record<string, string> | undefined, translator?.getActiveLang() ?? environment.lang.base, row.translatedLocales)`.
- **Llamada emitida** (columna de relación FK/HasOne): `accessorFn: (row) => resolveI18nValue(row.<rel>?.<field>I18n as Record<string, string> | undefined, translator?.getActiveLang() ?? environment.lang.base, row.<rel>?.translatedLocales)`.
- **Llamada emitida** (columna m2m): `accessorFn: (row) => (row.<rel> ?? []).map((<singular>) => resolveI18nValue(<singular>?.<field>I18n, translator?.getActiveLang() ?? environment.lang.base, <singular>?.translatedLocales)).filter(Boolean).join(', ')`.

### D3. Capa query sin cambios de wire — CERRADA con el usuario

El `id` de la columna de relación embedded-i18n pasa a `'<rel>.<field>I18nSearchText'` (camelCase, p. ej. `section.labelI18nSearchText`). Basta con eso: los builders del Query DSL del consumidor (`buildSearchWhere`/`buildFilterWhere`/`buildSortOrder`) resuelven el dot-path a nested where / order contra la columna física del destino. La FK m2o mantiene `sortable: true` (ahora apuntando a searchText, consistente con las columnas propias que ya son sortable sobre searchText); la m2m mantiene la regla existente de NO `sortable` (el backend rechaza ordenar por una relación to-many).

### D4. Punto de apalancamiento: `getTargetDisplayFieldInfo` en `cross-schema-resolver.ts` — CERRADA con el usuario

Nuevo helper de dominio que resuelve, en UNA sola carga de schema destino, toda la información que las tres ramas necesitan. Firma decidida por el implementador:

```ts
export interface TargetDisplayFieldInfo {
  name: string;              // primer identificador del displayField del target
  isEmbeddedI18n: boolean;   // true si `name` es un campo isI18n y el target NO es table-strategy
  i18nName?: string;         // '<base>I18n' cuando isEmbeddedI18n
  searchTextName?: string;   // '<base>I18nSearchText' cuando isEmbeddedI18n
}
export function getTargetDisplayFieldInfo(targetModulePath: string, cwd?: string): TargetDisplayFieldInfo;
```

Implementación: carga el schema destino (misma vía que `getTargetDisplayField`), calcula `name = getDisplayFieldFirstIdentifier(targetSchema)`, localiza la propiedad llamada `name` en `targetSchema.aggregateProperties`, y decide `isEmbeddedI18n = isEmbeddedI18n(Boolean(prop?.isI18n), targetSchema.i18nStrategy)`. Cuando es embedded, `i18nName`/`searchTextName` salen de `buildI18nEmbeddedColumns(name)`. Es un helper unit-testeable (pura sobre un schema cargado; se puede exponer también una variante que reciba el schema en mano, como el patrón `findFkProperty` del mismo módulo). Se expone vía `it.crossSchema` — NO hace falta tocar `template-engine.ts`. `getTargetDisplayField` se mantiene intacto para los consumidores que solo quieren el identificador escalar (search-select pipe args, delete-toast).

### D5. La subselección de relación GraphQL emite `translatedLocales` del target — decisión de implementación derivada de D1

Para que la cadena de fallback tenga su tercer eslabón (`row.<rel>?.translatedLocales`), el `.graphql.ts.eta` debe incluir `translatedLocales` DENTRO del bloque de subselección de la relación cuando el target tiene campos embedded-i18n. Hoy la única emisión de `translatedLocales` está gateada por el schema HOST (`:82-87`). Se añade la emisión condicional en los dos sitios de subselección (m2m `:24-26`, m2o/HasOne `:75-77`), gateada por `it.i18nEmbedded.isEmbeddedI18n(hasI18nProperties(targetSchema.aggregateProperties), targetSchema.i18nStrategy)` sobre el `targetSchema`/`targetSchemaM2m` YA cargado en ese bloque (sin segunda carga). Byte-idéntico cuando el target no es embedded-i18n.

### D6. Contrato del helper de runtime entregado como briefing cross-repo

Igual que `use-aggregate-shell`/`toOptions` son hand-authored en el consumidor y el CLI solo emite su consumo, `resolveI18nValue` se entrega como `briefings/aurora-catalyst.md`: firma exacta, cadena de fallback, ubicación (`@aurora/lib/resolve-i18n-value.ts`), re-export por el barrel `@aurora`, y la nota de que el CLI emite LLAMADAS (no el fichero). Orden de trabajo: el helper del consumidor debe existir antes de aceptar los `.origin` de `columns.ts` que lo invocan (si no, `columns.ts` no compila por símbolo inexistente). El template del CLI no depende del helper para RENDERIZAR (emite el string de la llamada); la dependencia es de COMPILACIÓN en el consumidor.

### D7. Bug latente hoy, contrato preventivo

Ningún consumidor actual dispara el bug (`group` usa displayField `{code}` escalar; `country` es table-strategy). Este change es trabajo de contrato preventivo — cierra el follow-up D7 del archive-memo de `emit-embedded-i18n-locale-validation`. La verificación end-to-end se hace con el fixture del CLI `iam/widget-with-i18n-relations` (FK m2o → `section` embedded-i18n, m2m → `section`, FK m2o → `section-table` table-strategy como control negativo), NO tocando YAMLs reales del consumidor.

## Risks / Trade-offs

- [Dependencia cross-repo del helper hand-authored] → Mitigado por el briefing (D6) y el patrón ya establecido de `use-aggregate-shell`. El CLI renderiza sin el helper; el consumidor lo crea antes de aceptar los `.origin`.
- [Refactor de la emisión de columnas propias (`:54-107`) al helper compartido cambia su `.origin` en el consumidor aunque el bug sea de relaciones] → Aceptado y deliberado (decisión D2 del usuario: no deben convivir dos patrones). El diff de columnas propias es mecánico (closure → llamada). Los `.origin` se revisan y aceptan.
- [`getTargetDisplayFieldInfo` hace una carga de schema por columna de relación] → Igual coste que el `getTargetDisplayField` actual (una carga por rama); `loadSchema` ya se invoca hoy en cada rama. No se introduce coste nuevo; se sustituye una llamada por otra que devuelve más información en la misma carga.
- [El columns template importa `environment` solo cuando hay columnas embedded-i18n] → El gate `hasEmbeddedI18nColumns` (propias) se amplía para cubrir también columnas de relación con target embedded-i18n, de modo que `environment` se importe cuando cualquiera de las dos exista.

## Migration Plan

1. **CLI (este change)**: TDD sobre `cross-schema-resolver.ts` (`getTargetDisplayFieldInfo`) → TDD sobre `columns.ts.eta` (tres ramas de relación + refactor de columnas propias al helper) → TDD sobre `graphql.ts.eta` (`translatedLocales` del target en subselección) → suite completa verde → `pnpm build`.
2. **Consumidor (`aurora-catalyst`, cross-repo)**: crear `@aurora/lib/resolve-i18n-value.ts` según `briefings/aurora-catalyst.md` y re-exportarlo por el barrel `@aurora`; regenerar un módulo con FK/m2m a un target embedded-i18n; aceptar los `.origin` de `columns.ts`; verificar compilación (`ng build` / `pnpm --filter aurora-front build`).

**Rollback**: la emisión embedded en columnas de relación está gateada por `getTargetDisplayFieldInfo(...).isEmbeddedI18n`; si el target no es embedded, el output es byte-idéntico al actual. Revertir = restaurar los `accessorFn`/`id` escalares en las tres ramas y el gate de `translatedLocales` al schema host.

## Open Questions

- Ninguna abierta. Firma del helper (`resolveI18nValue`), ubicación/import (`@aurora/lib` + barrel `@aurora`) y firma de `getTargetDisplayFieldInfo` quedan fijadas arriba (D2, D4) como decisiones de implementación; el briefing del consumidor las recoge textualmente.
