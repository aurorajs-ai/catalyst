# Tasks: emit-cross-module-barrel-imports

## 1. Red tests (template-level, patrón `test/codegen/frontend/*`)

- [x] 1.1 Test EN ROJO `test/codegen/frontend/cross-module-barrel-imports.test.ts`: renderiza `__module_name__.resolvers.ts.eta` con fixtures (FK same-BC, FK cross-BC, dos FKs al mismo target) y asserta: specifier `../../<targetMod>` / `../../../<targetBc>/<targetMod>`, cero `data-access/` en specifiers cross-módulo, dedup en un solo import con dos símbolos
- [x] 1.2 Test EN ROJO (mismo fichero): renderiza `__module_name__-detail.component.ts.eta` con fixtures (grid widget con columns+list-config; one-to-many con child list) y asserta: columns/list-config vía `../../<targetMod>`, child component vía `../../<childMod>/features`
- [x] 1.3 Test EN ROJO: renderiza `index.ts.eta` (asserta export de list-config) y el NUEVO `features/index.ts.eta` (asserta export del list component y NADA más)

## 2. Green (plantillas)

- [x] 2.1 Editar `data-access/__module_name__.resolvers.ts.eta`: specifiers a barrel + dedup por barrel path; tests 1.1 en verde
- [x] 2.2 Editar `features/__module_name__-detail.component.ts.eta` (4 sitios: ~54-55, ~195-196, ~214-215, ~253-254): specifiers a barrel/features sub-barrel; tests 1.2 en verde — NO tocar las secciones de form-bindings (territorio de migrate-codegen-to-signal-forms)
- [x] 2.3 Editar `__module_name__/index.ts.eta` (añadir list-config) y crear `__module_name__/features/index.ts.eta`; tests 1.3 en verde

## 3. Planner + suite completa

- [x] 3.1 ~~Registrar `features/index.ts` en `front.handler.ts`~~ → RESUELTO SIN REGISTRO: la emisión es automática vía el directory-scan de `generateContents` (`file-manager.ts`); la presencia física del `.eta` lo emite en ambas celdas de `detailMode` (verificado por test en ambos modos y confirmado por el code-review trazando el engine). `front.handler.ts` queda sin tocar, igual que para el `index.ts.eta` hermano
- [x] 3.2 `pnpm test` completo en verde (incluye lint vía posttest); cero regresiones en las suites de codegen existentes

## 4. Cierre

- [x] 4.1 `/code-review` (cambio Medium) en contexto fresco sobre el diff; juzgar que los tests fallarían si la emisión volviera a deep-path; corregir hallazgos confirmados
- [x] 4.2 Preparar `archive-memo.md` (convención del repo): efecto en consumidores — el próximo regen reescribe barrels de módulo (converge con el barrido manual de aurora-catalyst) y añade features barrels; los lazy de rutas no cambian
