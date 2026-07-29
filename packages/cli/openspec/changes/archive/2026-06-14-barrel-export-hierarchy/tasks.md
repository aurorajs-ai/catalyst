# Tasks: barrel-export-hierarchy

## 1. Red tests (template-level, patrón `test/codegen/frontend/*`) — TDD ACTIVO

Test runner: `pnpm exec mocha --forbid-only "test/codegen/frontend/barrel-export-hierarchy.test.ts"` (o ampliar el fichero existente `cross-module-barrel-imports.test.ts`). Escribir el test EN ROJO, verlo fallar, LUEGO la plantilla. No escribir plantilla antes de un test que falle.

- [x] 1.1 Test EN ROJO `features/index.ts.eta`: renderiza con fixture en modo `view` (p.ej. `iam/permission`) y asserta — `export { default as <Mod>ListComponent } from './<mod>-list.component';`, `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`, y `export *` de los componentes named que existan (form, list-actions-cell). NUNCA `export * from './<mod>-list.component'` (no reenvía el default)
- [x] 1.2 Test EN ROJO `features/index.ts.eta` en modo `dialog` (p.ej. `iam/tag`): asserta que se exporta el list AS NAMED pero NO el detail (no se emite en dialog → no debe colgar TS2307)
- [x] 1.3 Test EN ROJO `data-access/index.ts.eta` (NUEVO): asserta `export * from './<mod>.graphql'`, `'./<mod>.list-config'`, `'./<mod>.detail-config'`, `'./<mod>.resolvers'`
- [x] 1.4 Test EN ROJO `__module_name__/index.ts.eta` (barrel de módulo): asserta que COMPONE — `export * from './data-access';`, `export * from './features';`, `export * from './<mod>.columns';` — y que NO contiene rutas profundas a `./data-access/<mod>.graphql` etc.
- [x] 1.5 Test EN ROJO `__module_name__-detail.component.ts.eta` (fixture `iam/tenant` → `iam/tag`, widget `grid-elements-manager`): asserta import NAMED `import { TagListComponent } from '../../tag/features'` — NO default (`import TagListComponent from`)
- [x] 1.6 Actualizar las aserciones del test EXISTENTE `cross-module-barrel-imports.test.ts` que codifican el contrato roto previo (`export * from './<mod>-list.component'` en el features barrel). La aserción del import named-desde-`/features` se mantiene; la del contenido del barrel pasa a la forma `export { default as ... }`

## 2. Green (plantillas)

- [x] 2.1 CREAR `src/templates/codegen/frontend/module/__module_name__/data-access/index.ts.eta` (leaf barrel: `export *` de graphql/list-config/detail-config/resolvers); tests 1.3 en verde. Disciplina de whitespace `eta-templating` (sin líneas en blanco espurias)
- [x] 2.2 REESCRIBIR `features/index.ts.eta`: `export { default as <Mod>ListComponent }`, `export { default as <Mod>DetailComponent }` (gateado a `detailMode !== 'dialog'`), `export *` de los componentes named existentes; tests 1.1 y 1.2 en verde
- [x] 2.3 REESCRIBIR `__module_name__/index.ts.eta`: componer `./data-access` + `./features` + `./<mod>.columns`; test 1.4 en verde
- [x] 2.4 EDITAR `features/__module_name__-detail.component.ts.eta` (~línea 310): quitar `defaultImport: true` del push del embed (named import); ~línea 301-303: actualizar el comentario (el list se importa como re-export NAMED del features barrel, no como default). NO tocar las secciones de form-bindings (territorio de `migrate-codegen-to-signal-forms`). Tests 1.5 y 1.6 en verde

## 3. Planner (pivots) + suite completa

- [x] 3.1 EDITAR `src/generator/domain/pivot.ts::getPivotFrontendExcludedFiles`: añadir `data-access/index.ts` (un barrel que reexporta `./<mod>.resolvers`, que los pivots NO emiten, colgaría TS2307 — misma razón por la que el `index.ts` de módulo ya está excluido). Test que asserta `data-access/index.ts` en la lista de exclusión de pivots. El resto de la emisión es automática vía el directory-scan de `generateContents` — sin registro en `front.handler.ts`
- [x] 3.2 Test de regresión cross-módulo: un módulo que embebe un sibling (`iam/tenant` → `iam/tag`) compone barrels y resuelve el import named (1.5 cubre el render; verificar también que el features barrel del target `iam/tag` expone `TagListComponent`)
- [x] 3.3 `pnpm test` completo en verde (incluye lint vía posttest); cero regresiones en las suites de codegen existentes (one-to-one, required-marker, register-front-navigation, scalar-array-options, relational-widget-without-relationship)

## 4. Cierre

- [ ] 4.1 (Opcional, recomendado) `pnpm build` + smoke del dev-runner sobre un módulo que embebe sibling, para confirmar que `tsc` ya no reporta "Module '.../features/index' has no default export"
- [ ] 4.2 `/code-review` (cambio Medium) en contexto fresco sobre el diff; juzgar CALIDAD del test: ¿fallaría cada test si la emisión volviera al default-import / `export *` roto? Corregir hallazgos confirmados
- [ ] 4.3 Sincronizar el spec `frontend-module-generator/spec.md` con las tres requirements MODIFIED (aplicar el delta de `specs/frontend-module-generator/spec.md`)
- [ ] 4.4 Preparar `archive-memo.md` (convención del repo): efecto en consumidores — el próximo regen reescribe los tres barrels por módulo y arregla el embed import; los lazy de rutas y el estilo `export default` de list/detail no cambian; el BC barrel (`iam/index.ts`) queda como está (non-goal)
