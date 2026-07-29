# Design: complete-m2m-dialog-mode-emission

## Context

Una m2m con pivote debe funcionar desde el schema sin parches. Grounding verificado con file:line contra el worktree del CLI y el del consumidor:

- **GSME + dialog = warn + skip (a sustituir por fail-fast)**: `front.handler.ts` (~305-316) emite `console.warn` y NO renderiza GSME cuando `detailMode: dialog`. El detail shell (donde GSME vive como manager) no se emite en dialog (`*-detail.component.ts` excluido en ~291-295). Precedente de fail-fast en el mismo fichero: `[SPEC-15 ERROR]` (~561-573) hace `throw new Error(...)` con mensaje accionable cuando un embed no cumple sus precondiciones.
- **Los 3 widgets m2m de formulario YA funcionan en dialog (verificado, schema-first)**: ningún gate los excluye por `detailMode`. La exclusión de `GRID_SELECT_MULTIPLE_ELEMENTS` (y `grid-elements-manager`) está en tres plantillas, pero SIEMPRE es GSME-específica, nunca toca los 3 selects:
  - `form-body.eta`: `isRenderableField` (42-44) devuelve `false` solo para GSME/grid-elements-manager; `dispatchField` (129-144) despacha `multiple-select`/`multiple-search-select`/`async-multiple-search-select` a sus partials. `isDialog` (16) solo afecta a tabs (19).
  - `*-form.component.ts.eta`: `relationalFields` (85-89) = `RELATIONAL_TYPES.has(widget) && widget !== GSME` (los 3 selects están en `RELATIONAL_TYPES`); `emittedFields` gate (337-343) `m2mGateOpen = !isM2m || (widget && widget !== GSME)` (los 3 selects pasan). `isDialog` (24) solo afecta a tabs (26).
  - `*-list.component.ts.eta`: `RELATIONAL_TYPES` (35-43) incluye los 3 selects, excluye GSME; `m2mRelationEntries` (85-87) incluye m2m con `widget !== GSME`. `dialogNeedsRelational = isDialog && hasRelational` (68) dispara el cableado del form embebido.
  - `dialog-frame.eta`: `dcRelMeta` cablea `[<rel>Options]` (todos) y, para async, `[<rel>Loading]`/`(<rel>Search)`/`(<rel>LoadMore)`.
  - **Prueba viva**: `equipment.processes` del consumidor declara `widget.type: multiple-select` + `detailMode: dialog`; su `equipment-form.component.ts` (`@aurora-catalyst-generated`) renderiza `hlm-select-multiple` con `[formField]="signalForm.processIds"`, `required(processIds)` + `minLength(processIds, 1)` y `processOptions` input — exactamente la forma del codegen. Confirma que el flujo funciona sin parches para el widget.
- **Contrato de escritura m2m ya existente**: `getPropertyName(property)` (property-mappers.ts:24-30) devuelve `<singularName>Ids` para m2m. El modelo del form proyecta `init.<rel>` (objetos) a `<rel>Ids` con `flatMap((item) => item?.id ? [item.id] : [])` (form.component.ts.eta:369-370). Validadores m2m `nullable:false`: `required` + `minLength(path, 1)` (Signal Forms).
- **Shell del diálogo ya cablea async**: `*-list.component.ts.eta` instancia `useAsyncSearchList<Target>` por relación async (459-465) y expone `<rel>.options()/loading()/onSearch()/onLoadMore()`; `dialog-frame.eta` los pasa al form. Se dispara desde `relMeta`, que incluye los 3 selects (y excluye solo GSME).
- **Columna m2m ausente**: `columns.ts.eta` itera con `isAllowProperty(..., { allowManyToManyRelationShip: false })` (41) — las m2m nunca producen columna. La referencia manual (worktree consumidor `equipment.columns.ts`, región AI customizations) muestra la forma deseada: `accessorFn` que hace `(row.processes ?? []).map(p => p?.name).filter(Boolean).join(', ')`, `id: 'processes.name'`, `relation: { association: 'processes' }`, `header` explícito, `searchable/filterable/exportable: true`, sin `sortable`.
- **Seed pivote ausente**: `back.handler.ts::addReferences` llama `codeWriter.addSeedPermissions()` (601); `addPivotReferences` (606-651) NO.
- **Hooks silenciosos**: repository template (95-176) — ambos hooks m2m capturan el error y solo `console.error` (122-124 y 170-174); no rethrow.
- **core-back transacciones**: `drizzle-base.repository.ts::getConnection` (85-86) resuelve `repositoryOptions.transaction ?? this.db` — el primitivo de threading EXISTE. Pero `drizzle-catalyst.repository.ts::create` (290-325) y `updateById` (371-416) ejecutan `executeInsert`/`executeUpdate` y LUEGO el hook, SIN envolver ambos en `db.transaction`. Por defecto (sin `.transaction` en options) el padre commitea antes del hook.

## Goals / Non-Goals

**Goals:**

- Que el widget m2m del formulario lo decida el YAML (schema-first): los 3 widgets de selección funcionan en ambos detailMode; GSME + dialog falla rápido con un error accionable en vez de un drop silencioso.
- Que el listado muestre cada relación m2m como columna buscable/filtrable/exportable.
- Que el pivote siembre sus permisos y que un fallo de escritura de pivote deje de ser éxito silencioso.
- Que en dialog no se emita dead code de data-access del pivote.
- Que el `CLAUDE.md` describa el estado presente de GSME sin afirmaciones falsas.

**Non-Goals:**

- Atomicidad transaccional padre + hook (follow-up, D4).
- Retirar el flujo batch bespoke del consumidor (tarea del monorepo, no del CLI).
- Cambiar el patrón GSME en `view` mode (sigue siendo manager).
- Portar el manager GSME a dialog mode (necesita detail shell que dialog no emite; la decisión es fail-fast, no portarlo).
- Subselección anidada m2m (sin cambio de CLI — verificado).

## Decisions

### D1. Schema-first: el widget lo decide el YAML; GSME + dialog = fail-fast (no sustitución silenciosa)

**Decisión (cerrada con el usuario):** el widget del formulario m2m lo elige exclusivamente el YAML. Dos partes:

1. **Los 3 widgets de selección m2m (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) funcionan en AMBOS `detailMode` tal cual se declaren.** Verificado por análisis de gates y confirmado por la prueba viva del consumidor (ver Context): ningún gate los excluye por `detailMode`; el contrato de escritura `<singularName>Ids` ya existe y el shell del diálogo ya cablea las opciones (y el async). **Por tanto esta parte es CONFIRMACIÓN en el spec, no requiere tocar plantillas.** Si durante la implementación se encontrara un gate que rompiera alguno de los 3 en dialog, arreglarlo entraría en alcance — pero el análisis dice que no lo hay.

2. **GSME + `detailMode: 'dialog'` pasa de `warn + skip` a ERROR de generación (fail fast).** GSME es un manager que solo se renderiza como `<section hlmCard>` en la detail shell, y dialog no emite detail shell. En vez de omitir en silencio un widget que el YAML declara, el generador aborta con un `throw new Error` accionable ANTES de escribir ficheros. Mensaje: nombra `<bc>/<module>.<property>`, indica que `grid-select-multiple-elements` requiere `front.detailMode: 'view'`, y lista los dos remedios (usar uno de los 3 widgets de selección m2m, o cambiar `detailMode` a `view`). Se mira el precedente `[SPEC-15 ERROR]` de `front.handler.ts` (~561-573).

**Rationale (schema-first):** sustituir en silencio la intención declarada en el YAML — sea omitiéndola (hoy) o reescribiéndola a otro widget — rompe el principio de que el YAML es la fuente de verdad. El desarrollador declaró GSME; si no es válido en ese contexto, el sistema debe DECIRLO (error accionable), no adivinar por él. Fallar rápido en generación es barato y no deja UI rota ni silencios.

**Alternativa descartada (normalización silenciosa dialog+GSME → async-multiple-search-select).** Considerada en el shaping inicial: reescribir el widget efectivo de GSME a `async-multiple-search-select` en el pase frontend, en un único punto, para que todas las plantillas lo vieran como async. Rechazada por el usuario: aunque es limpia a nivel de plantillas (evita gates en lockstep), **sustituye la intención declarada en el YAML sin que el desarrollador lo sepa** — viola schema-first. Un GSME declarado se convertiría en otro widget a espaldas del autor. La transparencia (error) gana a la conveniencia (sustitución). Nota: como los 3 widgets de selección YA funcionan en dialog sin normalización, el problema de los "gates en lockstep" que motivaba la normalización ni siquiera se presenta — no hay que abrir gate alguno.

### D2. Columna de listado m2m (aditiva, en `view` y `dialog`)

`columns.ts.eta` gana una rama para `property.relationship?.type === 'many-to-many'` (independiente del widget y del detailMode). Emite:

```ts
{
  accessorFn: (row) => (row.<rel> ?? []).map((x) => x?.<displayField>).filter(Boolean).join(', '),
  id: '<rel>.<displayField>',
  size: <heurística>, minSize: <heurística>,
  relation: { association: '<rel>' },
  label: () => translator?.translate('<bc>.<mod>.<RelPascal>') ?? '<RelPascal>',
  header: () => translator?.translate('<bc>.<mod>.<RelPascal>') ?? '<RelPascal>',
  searchable: true, filterable: true, exportable: true,
  cell: (info) => `${info.getValue<string>() ?? ''}`,
}
```

`sortable` se OMITE (el backend rechaza ordenar por relaciones to-many). `header` explícito es OBLIGATORIO porque `applySortHeaders` solo sintetiza cabecera para columnas `sortable` — sin `header`, la columna quedaría sin título. `<displayField>` es el primer identificador del displayField del aggregate destino (`it.crossSchema.getTargetDisplayField(modulePath)`), el mismo resolutor que usa la rama FK. La `association` es el nombre de la relación (`toCamelCase(property.name)`), no el `<singular>Ids`.

### D3. Fixes quirúrgicos backend: seed del pivote + rethrow de hooks

- **Seed**: `addPivotReferences` añade `codeWriter.addSeedPermissions()` (mismo `CodeWriter` del pivote ya construido en ~623-632), replicando lo que `addReferences` hace en la línea 601. Sin esto, el módulo pivote se genera sin permisos CRUD sembrados.
- **Rethrow**: los dos bloques `catch` del repository template (D2, ~120-124 y ~170-174) pasan de `console.error(...)` a `console.error(...); throw error;`. Una escritura de pivote fallida deja de devolver éxito silencioso — la mutación create/update falla y el error sube por el pipeline. Sin transacción (D4) el padre sigue commiteado, pero el llamante SE ENTERA del fallo (estado estrictamente mejor que hoy).

### D4. Atomicidad transaccional: primitivo existe, wiring es cambio de core-back — FUERA DE ALCANCE

core-back EXPONE el primitivo de transacción: `getConnection(repositoryOptions)` (drizzle-base.repository.ts:85-86) devuelve `repositoryOptions.transaction ?? this.db`, y los hooks generados ya usan `this.getConnection(createOptions)`. Es decir, SI el par escritura-padre + hook corriera dentro de un `db.transaction(async (tx) => { ...; options.transaction = tx })`, el hook escribiría en la misma transacción y un fallo revertiría todo.

PERO ese envoltorio NO existe: `create` (290-325) y `updateById` (371-416) de la base repository de core-back ejecutan `executeInsert`/`executeUpdate` y LUEGO el hook, sin abrir transacción. Añadir el envoltorio es un cambio en la base repository de core-back que afecta a create/update de TODOS los aggregates (blast radius amplio, y core-back no tiene openspec). Por eso la atomicidad queda como **follow-up explícito fuera de alcance**. El rethrow de D3 (en alcance) ya elimina el éxito silencioso; la atomicidad es una mejora ortogonal que se aborda cuando se decida tocar la base repository de core-back.

**No es bloqueante**: D3 (rethrow) no depende de D4. El resto del scope (dialog form, columna, seed, pivote data-access, docs) es puramente CLI y tampoco depende de D4.

### D5. Data-access frontend del pivote solo en `view` mode

`generateModulePivotFiles` (front.handler.ts:338-389) hace no-op cuando `schema.front?.detailMode === 'dialog'`. Justificación: los ficheros del pivote (list-config/detail-config/graphql/resolvers) SOLO los consume el manager GSME, que solo se renderiza en `view` mode. En dialog, la m2m se edita con `async-multiple-search-select` sobre el aggregate DESTINO (no sobre el pivote), así que esos ficheros son dead code. En `view` mode se sigue emitiendo como hoy.

### D6. Documentación como present-state invariants

El `CLAUDE.md` del CLI (sección "Frontend module emission") se corrige para reflejar el estado presente, sin narrativa de migración (convención del propio CLAUDE.md: "present-state invariants... No SPEC-N tags, no Migration note"). Los dos puntos falsos a corregir: (1) "grid-select-multiple-elements — disabled at codegen" y "form templates hard-code `hasGridSelectMultipleField = false`" (falso desde `grid-multi-render-as-shell-section`); (2) la fila de la tabla de dispatch que marca GSME como "(disabled — see below)". Nuevo estado a documentar: GSME emite un manager `<section hlmCard>` en la detail shell en `view` mode; declararlo con `detailMode: dialog` es un ERROR de generación (fail fast). Los 3 widgets de selección m2m funcionan en ambos detailMode según el YAML (schema-first).

### D7. Estrategia de tests (TDD)

Runner CLI: `pnpm exec mocha "test/**/*.test.ts"` (acotable por fichero). Tras editar `src/templates/**` o `src/generator/**`, `pnpm build` antes de un smoke con `./bin/dev.js` (los tests de render leen `.eta` de `src/`, no necesitan build). Runner core-back: N/A (este change NO toca core-back — D4 es follow-up). TDD (red → green) en cada grupo con lógica:

- **Fail-fast GSME+dialog (D1.2)**: el codegen de un aggregate `detailMode: dialog` con una property GSME LANZA un error cuyo mensaje nombra `<bc>/<module>.<property>` y lista los dos remedios; no escribe ficheros. No-regresión: el MISMO aggregate en `view` mode NO lanza y emite el manager GSME.
- **3 widgets m2m en dialog (D1.1, confirmación)**: render del `*-form.component.ts` + `*-list.component.ts` para un aggregate `detailMode: dialog` con m2m `multiple-select` (y otro caso con `async-multiple-search-select`) → afirma FormControl `<singular>Ids`, input `<rel>Options`, el partial correcto, validadores `required` + `minLength(path, 1)` si `nullable:false`; para async, que el list instancia `useAsyncSearchList` y dialog-frame reenvía los bindings. (Estos tests fijan el contrato ya existente para que un futuro cambio no lo rompa en dialog.)
- **Columna m2m (D2)**: render de `columns.ts` para un aggregate con m2m → afirma la columna con `accessorFn` join, `id: '<rel>.<displayField>'`, `relation.association`, `header` presente, sin `sortable`, con `searchable/filterable/exportable: true`.
- **Seed pivote (D3)**: unit de `addPivotReferences` → afirma que llama a `addSeedPermissions` (spy/mock del `CodeWriter`), como `addReferences`.
- **Rethrow hooks (D3)**: render del repository → afirma que ambos bloques `catch` contienen `throw` tras el `console.error`.
- **Pivote dialog no-op (D5)**: `generateModulePivotFiles` con `detailMode: dialog` → afirma que no escribe ficheros del pivote; con `view` → afirma que sí (no-regresión).

## Risks / Trade-offs

- [El fail-fast podría romper la regeneración de un módulo dialog que hoy declara GSME y "funcionaba" (silenciosamente sin UI)] → Es el comportamiento deseado: hoy ese módulo NO tiene UI para la m2m (drop silencioso), así que estaba roto de facto. El error lo hace explícito con remedios. El único módulo así conocido es `equipment` del consumidor, que ya declara `multiple-select` (no GSME), así que no se ve afectado.
- [Los 3 widgets m2m podrían tener un gate oculto que los rompa en dialog] → Verificado por análisis de gates (Context) y prueba viva (equipment con multiple-select en dialog). Los tests de confirmación (D7) fijan el contrato; si apareciera un gate roto, arreglarlo entra en alcance (D1.1).
- [Sin atomicidad (D4), un fallo de pivote deja el padre creado] → El rethrow lo hace visible (falla la mutación); la reconciliación transaccional es follow-up documentado. Estado estrictamente mejor que el éxito silencioso de hoy.
- [Nueva columna m2m cambia el output de módulos `view` ya generados] → Cambio aditivo (una columna nueva); se recoge orgánicamente al regenerar, no requiere barrido forzado. Documentar en archive-memo al archivar.
- [core-back sin openspec] → D4 queda fuera; el resto del change es 100% CLI. La entrada `transaction` en options es inerte hasta que se aborde el follow-up (fail-safe: hoy no se usa).

## Migration Plan

1. Sustituir el `warn + skip` de GSME+dialog por un `throw` accionable (D1.2) + tests de confirmación de los 3 widgets m2m en dialog (D1.1).
2. Columna m2m en `columns.ts.eta` (D2) + test render columns.
3. Seed del pivote en `addPivotReferences` (D3) + unit.
4. Rethrow en los hooks del repository template (D3) + test render.
5. `generateModulePivotFiles` no-op en dialog (D5) + test.
6. Corregir el `CLAUDE.md` (D6).
7. Build CLI (`pnpm build`) y smoke de un módulo m2m dialog (regeneración en el consumidor diferida como follow-up del monorepo).

**Rollback**: todo es generativo/CLI — revertir plantillas/handlers/docs y regenerar. La entrada `transaction` no se introduce (D4 fuera de alcance), así que no hay estado runtime que revertir.

## Open Questions

- Ninguna bloqueante. El emplazamiento exacto del `throw` (dentro del bloque `detailMode === DIALOG` ya existente en `front.handler.ts`, donde hoy vive el `console.warn` de GSME) es directo; se decide al implementar D1.2.
