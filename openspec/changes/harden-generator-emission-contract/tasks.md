## 1. Preparación

- [ ] 1.1 Barrer `cliter/**/*.aurora.yaml` derivando el nombre de operación de cada `additionalApi`
      con la misma fórmula que `getClassNameAdditionalApi` (`PascalCase(bc) + PascalCase(action) +
      PascalCase(segmentos)`) y contrastarlo con las diez operaciones estándar de su módulo y con los
      demás `additionalApi` del mismo YAML. Anotar aquí el resultado: si aparece alguna colisión
      latente, renombrar el `additionalApi` ofensor en el mismo change ANTES de introducir el guard
      (si no, la task 2.3 dejará el repo sin poder generar).
- [ ] 1.2 Confirmar en `packages/cli` que la suite arranca en verde antes de tocar nada:
      `pnpm --dir packages/cli install` (una vez por worktree) y `pnpm --dir packages/cli test`.
      Anotar el número de tests de partida para poder detectar regresiones al final.

## 2. Guard de colisión de nombre de operación (follow-up #8)

- [ ] 2.1 **Test primero (rojo)**: en la spec de `validateOperationNameCollision`, añadir casos que
      HOY pasan y deben fallar — (a) `additionalApi` cuyo nombre derivado iguala una de las diez
      operaciones estándar del módulo, (b) dos `additionalApi` del mismo schema que derivan el mismo
      nombre — y un caso complementario que debe seguir generando (nombre no colisionante). Ver los
      dos primeros fallar por la razón correcta.
- [ ] 2.2 Extraer al conjunto de nombres estándar la MISMA derivación que usa
      `__module_name__.graphql.ts.eta` (`opPaginate`…`opDelete`) para que no puedan divergir; reutilizar
      `getClassNameAdditionalApi` para el lado `additionalApi` (no reimplementar la derivación).
- [ ] 2.3 Ampliar `validateOperationNameCollision` (`packages/cli/src/generator/handlers/front.handler.ts`)
      con ambas comprobaciones, abortando ANTES de escribir ningún fichero y nombrando `<bc>/<module>`,
      el nombre colisionante y el remedio. Verde.
- [ ] 2.4 Verificar que el guard NO intenta colisiones cross-módulo (una ejecución ve un solo schema)
      y dejarlo dicho en el JSDoc de la función, apuntando a la validación de `graphql-codegen` como
      la red que sí cubre ese caso.

## 3. `CodeWriter`: sentinel `ignored file` + log de mutaciones (follow-up #5)

- [ ] 3.1 **Test primero (rojo)**: spec de `CodeWriter` con tres fixtures sobre fichero temporal —
      (a) fichero de rutas con el marcador `// ignored file` en primera línea → tras `generateFrontRoutes`
      debe quedar BYTE-IDÉNTICO y reportarse como ignorado; (b) fichero sin marcador y sin la ruta del
      módulo → debe parchearse Y loguearse; (c) fichero ya reconciliado → cero escrituras y cero log de
      mutación. Ver (a) y (c) fallar hoy.
- [ ] 3.2 Extraer el cálculo del sentinel de `file-writer.ts` (`FILE_TAGS` + hash de fichero completo
      y de primera línea) a un helper compartido; `file-writer.ts` pasa a consumirlo — una sola
      implementación, no dos copias.
- [ ] 3.3 Aplicar el guard en el punto de apertura de fichero de los quince parcheadores en sitio de
      `packages/cli/src/generator/engine/code-writer/code-writer.ts`, de modo que un fichero ignorado
      se salte ANTES de cualquier manipulación ts-morph. Verde para el fixture (a).
- [ ] 3.4 Generalizar en `saveAndTrack` la comparación antes/después que `generateFrontRoutes` ya hace
      con `originalText`: no escribir si el contenido no cambia, y loguear `[FILE PATCHED]` (bajo
      `--verbose`) cuando sí cambia. Verde para (b) y (c).
- [ ] 3.5 Añadir al resumen de cierre de `generate` el recuento de ficheros parcheados en sitio
      (siempre visible, no solo en `--verbose`) — es la señal que faltó en el incidente del `--force`
      masivo.
- [ ] 3.6 Documentar en el JSDoc del `CodeWriter` la matriz de dos entradas de D2 (operación que no
      debe existir → `excludedOperations`; fichero compartido adoptado → `origin ignore`) para que la
      próxima lectura no vuelva a proponer la heurística de borrado deliberado.

## 4. Plantilla del listado: `Router` muerto y diálogo inerte (follow-ups #6 y #7)

- [ ] 4.1 **Test primero (rojo)**: tests de emisión sobre
      `__module_name__-list.component.ts.eta` con dos fixtures de schema — (a) `detailMode: view` +
      `updateById` excluido → NO debe importar ni inyectar `Router`; (b) `detailMode: dialog` +
      `create` y `updateById` ambos excluidos → NO debe emitir el bloque `<hlm-dialog>`, ni
      `dialogOpen`/`dialogMode`/`dialogInitial`, ni `onDialogSave()`, y debe consumir `useGraphqlList`.
      Añadir los casos COMPLEMENTARIOS (view con `updateById` permitido → sí inyecta `Router`; dialog
      con `create` permitido → sí emite el diálogo) para que los tests no puedan pasar por vacuidad.
- [ ] 4.2 Gatear el import y la inyección de `Router` por el uso real (`!isDialog && !updateByIdExcluded`),
      no por `!isDialog`.
- [ ] 4.3 Introducir el gate del diálogo (`isDialog && (!createExcluded || !updateByIdExcluded)`) y
      propagarlo en lockstep a las tres decisiones acopladas: bloque de plantilla + señales de estado,
      elección de composable (`useAggregateShell` vs `useGraphqlList`, incluidas las interpolaciones
      `this.shell.list.*`) y emisión del `*-form.component.ts`.
- [ ] 4.4 Verde. Revisar que no queda ningún import huérfano en el caso degenerado (`toast`,
      `useAggregateShell`, tipos del form) — el objetivo del change es precisamente no dejar peso muerto.

## 5. Verificación sobre el consumidor

- [ ] 5.1 `pnpm --dir packages/cli build` y regenerar con el binario de ESTE worktree
      (`node packages/cli/bin/run.js`, no el `catalyst` enlazado) un módulo representativo de cada
      caso: uno normal (control, no debe cambiar nada), uno con `updateById` excluido (p. ej. de los
      declarados en `static-graphql-documents`) y —si no existe ninguno real— uno sintético con
      `create`+`updateById` excluidos en modo `dialog`.
- [ ] 5.2 Triage de los `.origin` producidos (`catalyst origin list --json` + `diff`): documentar aquí
      módulo a módulo la decisión. Lo esperado es **aceptar** (menos código emitido); cualquier `.origin`
      que proponga OTRA cosa es una regresión de plantilla, no una mejora.
- [ ] 5.3 Verificar el opt-out end-to-end: marcar un fichero de rutas de BC con `catalyst origin ignore`,
      relanzar el `generate --force` y comprobar que queda byte-idéntico y que el resumen lo reporta.
      Revertir el marcador al terminar.
- [ ] 5.4 `pnpm --filter aurora-front build` (no `tsc --noEmit`, que es no-op en este frontend) sobre el
      consumidor regenerado.

## 6. Espejo del scaffold y cierre en el CLI

- [ ] 6.1 `node scripts/packager/publish.mjs` y comprobar con `git status` que
      `packages/cli/src/templates/{backend,frontend,monorepo}` NO cambia (este change toca
      `src/generator/**` y `src/templates/codegen/**`, que no son territorio del packager). Si cambiara,
      parar: significa que se ha tocado algo espejado sin querer.
- [ ] 6.2 `pnpm --dir packages/cli test` completo en verde, sin regresiones respecto al recuento de 1.2.
- [ ] 6.3 Entrada de `CHANGELOG.md` en `packages/cli` marcando el fallo duro nuevo del guard de
      colisión como **BREAKING** para YAMLs con colisión latente, con el remedio (renombrar el `path`
      del `additionalApi`).

## 7. Quality gates

> Gate de seguridad: **no aplica**. El diff toca el generador (plantillas y motor de emisión); no
> toca autenticación/autorización, secretos, endpoints nuevos, subidas de fichero, queries crudas ni
> manejo de tokens/sesión. La pregunta abierta sobre los tokens de `o-auth` se resuelve en un change
> de consumidor aparte, que sí llevará `/security-review`.

- [ ] 7.1 `judgment-day` (revisión dual ciega en contexto fresco, skills inyectadas por ruta) sobre el
      diff completo, ANTES del commit/PR. La revisión debe juzgar la CALIDAD de los tests por mutación:
      quitar el guard del sentinel debe romper 3.1(a); quitar el gate del `Router` debe romper 4.1(a);
      quitar el guard de colisión debe romper 2.1. Un test que pase igualmente es un hallazgo a corregir.
- [ ] 7.2 Corregir los hallazgos confirmados y re-juzgar hasta APPROVED.
