# Tasks: complete-m2m-dialog-mode-emission

Runner CLI: `pnpm exec mocha "test/**/*.test.ts"` (acotable por fichero). Tras editar `src/templates/**` o `src/generator/**`, `pnpm build` para que `dist/` refleje los cambios antes de un smoke con `./bin/dev.js` (los tests de render leen `.eta` desde `src/`, no necesitan build). TDD (red → green): test que falla primero en cada grupo con lógica. Este change NO toca `aurora-core-back` (la atomicidad transaccional es follow-up fuera de alcance, ver design D4).

## 1. Schema-first: widget por YAML + fail-fast GSME en dialog (D1)

- [ ] 1.1 TEST primero (fail-fast, D1.2): render/generación de un aggregate `front.detailMode: 'dialog'` con una property m2m `widget.type: 'grid-select-multiple-elements'` → afirma que LANZA un error cuyo mensaje nombra `<bc>/<module>.<property>` y menciona `front.detailMode: 'view'` y los dos remedios (usar uno de los 3 widgets de selección m2m, o cambiar `detailMode`); y que NO escribe ficheros. RED contra el `console.warn` actual.
- [ ] 1.2 `front.handler.ts` (~305-316): sustituir el bloque `console.warn` de GSME-en-dialog por `throw new Error('[... ERROR] ...')` accionable, siguiendo el precedente `[SPEC-15 ERROR]` (~561-573). GREEN.
- [ ] 1.3 TEST de confirmación (3 widgets m2m en dialog, D1.1): render de `*-form.component.ts` + `*-list.component.ts` para un aggregate `detailMode: dialog` con m2m `multiple-select` (`nullable:false`) y un segundo caso con `async-multiple-search-select` → afirma: FormControl `<singular>Ids`, input `<rel>Options`, el partial correcto, validadores `required` + `minLength(path, 1)`; para async, que el list instancia `useAsyncSearchList` y `dialog-frame` reenvía `[<rel>Options]`/`[<rel>Loading]`/`(<rel>Search)`/`(<rel>LoadMore)`. Estos tests deben pasar SIN tocar plantillas (fijan el contrato ya existente). Si alguno falla, hay un gate que rompe el widget en dialog → arreglarlo entra en alcance (no abrir gate para GSME; solo asegurar que los 3 selects no se excluyan por detailMode).
- [ ] 1.4 Test de no-regresión: el MISMO aggregate GSME en `view` mode NO lanza y sigue emitiendo el manager GSME (`<section hlmCard>` en la detail shell); el form-body lo salta.

## 2. Columna de listado m2m (D2)

- [ ] 2.1 TEST primero: render de `columns.ts` para un aggregate con una m2m `processes` (singularName `process`, displayField destino `name`). Afirma la columna con `id: 'processes.name'`, `relation: { association: 'processes' }`, `accessorFn` que une los `name` con `', '` con null-guard de array y elemento, `header` explícito, `searchable`/`filterable`/`exportable: true`, y SIN `sortable`. RED (hoy las m2m se excluyen).
- [ ] 2.2 `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`: añadir la rama para `property.relationship?.type === 'many-to-many'`. Resolver `<displayField>` con `it.crossSchema.getTargetDisplayField(property.relationship.modulePath)`, `<rel>` = `toCamelCase(property.name)`, tamaño vía la heurística de columnas existente. Referencia de forma: worktree consumidor `frontend/src/app/domains/admin/apps/production-planning/equipment/equipment.columns.ts` (región AI customizations). GREEN.
- [ ] 2.3 Test de no-regresión: las columnas FK many-to-one / one-to-one y las escalares no cambian; un aggregate sin m2m no gana columnas nuevas.

## 3. Seed de permisos del pivote (D3)

- [ ] 3.1 TEST primero: unit de `addPivotReferences` (`src/generator/handlers/back.handler.ts`) con un `CodeWriter` espiado — afirma que se llama a `addSeedPermissions()` para el pivote, análogo a `addReferences` (línea 601). RED.
- [ ] 3.2 `back.handler.ts::addPivotReferences` (~646): añadir `codeWriter.addSeedPermissions();` sobre el `CodeWriter` del pivote ya construido. GREEN.

## 4. Rethrow en los hooks del repository padre (D3)

- [ ] 4.1 TEST primero: render del repository template para un aggregate con m2m — afirma que AMBOS bloques `catch` (create hook y update hook) contienen `throw` tras el `console.error`. RED.
- [ ] 4.2 `src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.repository.ts.eta` (~120-124 y ~170-174): añadir `throw error;` tras el `console.error(...)` en ambos `catch`. GREEN.
- [ ] 4.3 Test de no-regresión: un aggregate sin m2m no emite hooks (los bloques siguen gateados por `manyToManyProperties.length > 0`).

## 5. Data-access frontend del pivote solo en view mode (D5)

- [ ] 5.1 TEST primero: `generateModulePivotFiles` con `front.detailMode: 'dialog'` afirma que NO escribe ficheros del pivote; con `view` afirma que SÍ (no-regresión). RED.
- [ ] 5.2 `front.handler.ts::generateModulePivotFiles` (~338-389): no-op temprano cuando `schema.front?.detailMode === 'dialog'`. GREEN.

## 6. Documentación (D6)

- [ ] 6.1 Corregir la sección "Frontend module emission" de `CLAUDE.md` como present-state invariants (sin narrativa de migración): (a) la fila de dispatch (~207) que marca `grid-select-multiple-elements` como "(disabled — see below)"; (b) el bullet (~241) que dice "disabled at codegen pending the `pivot-and-displayfield-emission-strategy` proposal" y "form templates hard-code `hasGridSelectMultipleField = false`" (ambos falsos — el símbolo no existe y GSME sí se emite). Nuevo estado: GSME emite un manager `<section hlmCard>` en la detail shell en `view` mode; declararlo con `detailMode: dialog` es un ERROR de generación (fail fast). Los 3 widgets de selección m2m (`multiple-select`/`multiple-search-select`/`async-multiple-search-select`) funcionan en ambos detailMode según el YAML.

## 7. Verificación y gates

- [ ] 7.1 Suite CLI completa verde; `pnpm lint` sin nuevos errores.
- [ ] 7.2 `openspec validate --strict complete-m2m-dialog-mode-emission` → valid.
- [ ] 7.3 `pnpm build` y smoke con `./bin/dev.js generate` de un módulo m2m `detailMode: dialog` (p. ej. equipment): verificar que el form del diálogo tiene el multi-select, el listado tiene la columna m2m, el pivote no emite ficheros frontend, el módulo pivote siembra permisos, y los hooks del repository rethrow.
- [ ] 7.4 Gate de verificación en contexto fresco (`/code-review` — tier Medium): revisar el diff con foco en la calidad de los tests (¿fallarían si se rompe la lógica?) y en que el mensaje de error del fail-fast (D1.2) sea accionable y los tests de confirmación de los 3 widgets (D1.1) no sean tautológicos.
- [ ] 7.5 Anotar en el archive-memo (al archivar): la nueva columna m2m es un cambio de output aditivo que los módulos `view` recogen al regenerar; el flujo batch bespoke `update-equipments-processes` del consumidor y la regeneración de equipment son follow-ups del monorepo (no de este change); la atomicidad transaccional (D4) queda como follow-up de core-back.
