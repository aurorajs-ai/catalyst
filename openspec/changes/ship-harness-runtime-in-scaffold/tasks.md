## 1. Rojo: invertir los tests que afirman el comportamiento roto

Runner de todo el grupo: `pnpm test:packager`. No tocar `scripts/packager/monorepo.mjs` todavía —
estas tareas deben verse FALLAR antes de implementar (D7 del design).

- [ ] 1.1 En `scripts/packager/monorepo-mirror-artifacts.test.mjs`, invertir el caso "carries no reference to the harness-rules scripts a scaffolded app does not ship": pasa a exigir que el `.husky/pre-commit` emitido SÍ contenga `run_catalog 'harness-rules'` con sus argumentos `hr:generate`/`hr:validate`. Actualizar el nombre del caso y el comentario que justifica el porqué.
- [ ] 1.2 En el mismo fichero, añadir el caso que exige el bloque de barrel-lint (`hr:lint-barrels` sobre los `.ts` staged) en el pre-commit emitido, y conservar intacto el caso del bloque de business-rules.
- [ ] 1.3 En el mismo fichero, extender el caso de normalización de timestamps para cubrir `cliter/harness-rules-index.json` (sentinel `1970-01-01T00:00:00.000Z`), junto al de business-rules que ya existe.
- [ ] 1.4 Añadir los casos de presencia sobre el árbol emitido: `scripts/_catalog-runtime/` (12 ficheros + `build-index.determinism.test.ts`), `scripts/harness-rules/` (6 ficheros + `lint-barrels.test.ts`), los nueve `cliter/harness-rules/*.md`, y el índice HR con sus diez reglas en `byId` y su `byPath` intacto.
- [ ] 1.5 Añadir el caso que exige `fast-glob` en las `devDependencies` emitidas y, en el mismo bloque, que `fs-extra` y `ts-morph` sigan ausentes.
- [ ] 1.6 Añadir el caso que exige los cinco scripts `hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels` y `test:catalog` en el `package.json` emitido.
- [ ] 1.7 Correr `pnpm test:packager` y CONFIRMAR que los casos nuevos e invertidos fallan por la razón esperada (no por un error de sintaxis del propio test). Anotar el conteo de fallos.

## 2. Rojo: la guarda estructural de la tercera superficie

- [ ] 2.1 En `scripts/packager/monorepo-script-paths.test.mjs`, añadir un tercer `describe` que recorra los `.claude/**/*.ts` EMITIDOS, extraiga de cada uno los especificadores de import/export relativos que apunten a `scripts/`, y los resuelva contra el árbol de la plantilla. Actualizar el comentario de cabecera del fichero para que enuncie las tres superficies (D4 del design).
- [ ] 2.2 Implementar la resolución probando el especificador tal cual Y con `.js` reescrito a `.ts`, con un caso de test dedicado a ese mapeo (`lint-barrels.js` → `lint-barrels.ts`) para que el comportamiento quede fijado y no se "simplifique" después.
- [ ] 2.3 Correr `pnpm test:packager` y CONFIRMAR que la guarda falla nombrando los cuatro hooks (`inject-rules-context.ts`, `architecture-checkpoint.ts`, `harness-rules-content-guard.ts`, `lint-barrels.ts`) y sus especificadores ausentes.

## 3. Verde: cambiar el packager

- [ ] 3.1 En `copyMonorepo()` (`scripts/packager/monorepo.mjs`), añadir al allow-list `scripts/_catalog-runtime/**`, `scripts/harness-rules/**`, `cliter/harness-rules/**` y `cliter/harness-rules-index.json`, manteniendo el orden alfabético de las entradas existentes.
- [ ] 3.2 En `normalizeGeneratedTimestamps()`, normalizar el `generatedAt` de `cliter/harness-rules-index.json` extendiendo el tratamiento del JSON que ya existe (no una función nueva) y actualizar el comentario de cabecera y el mensaje de consola.
- [ ] 3.3 En `editPackageJson()`, retirar de la delete-list `hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels` y `test:catalog`, y dejar de borrar `fast-glob` de `devDependencies`. Actualizar los comentarios que enumeran el porqué de cada borrado para que sigan describiendo el estado presente.
- [ ] 3.4 Eliminar `cleanPreCommitHook()` por completo, junto a su llamada en la pipeline de ejecución.
- [ ] 3.5 Correr `pnpm test:packager` y confirmar verde en las suites de los grupos 1 y 2.

## 4. Regenerar el espejo

`packages/cli/src/templates/monorepo/**` es artefacto generado: se regenera, NUNCA se edita a mano
para poner un test en verde (D7 del design).

- [ ] 4.1 Regenerar el espejo con `node scripts/packager/monorepo.mjs` y revisar el diff en dos pasadas separadas: primero el del packager, después el del espejo.
- [ ] 4.2 Verificar determinismo: correr el packager dos veces seguidas y confirmar que `git status --porcelain` queda limpio tras la segunda (es lo que el drift check comprueba en CI).
- [ ] 4.3 Confirmar que en el árbol emitido resuelven los enlaces `../../cliter/harness-rules/*.md` de `docs/harness-rules/INDEX.md`.

## 5. Verificación en un scaffold real

- [ ] 5.1 Ensamblar un scaffold desechable desde la plantilla emitida (fuera del repo, en el scratchpad) e instalar dependencias.
- [ ] 5.2 Ejecutar los cuatro hooks con `tsx` en ese scaffold y confirmar que ninguno falla con módulo no encontrado; confirmar además que `inject-rules-context.ts` NO emite el aviso de índice ausente.
- [ ] 5.3 Ejecutar `pnpm hr:validate`, `pnpm hr:generate` y `pnpm test:catalog` en el scaffold y confirmar que pasan; comprobar que `hr:generate` no altera el índice copiado más allá del `generatedAt`.
- [ ] 5.4 Ejercitar el bloque de barrel-lint del pre-commit en el scaffold con un `.ts` staged bajo `backend/src/` y confirmar que NO aborta un commit legítimo (riesgo declarado en el design). Si aborta, PARAR y escalar antes de continuar.

## 6. Regresión de este repositorio

- [ ] 6.1 Correr `pnpm test:packager`, `pnpm test:catalog` y `pnpm test:hooks`, y confirmar que las tres siguen verdes.
- [ ] 6.2 Correr `pnpm hr:validate` y `pnpm br:validate` para confirmar que ninguno de los dos catálogos de este repo se ha tocado.
- [ ] 6.3 Confirmar con `git status` que no hay cambios en `cliter/harness-rules/*.md` ni en `cliter/harness-rules-index.json` del repositorio de origen: este change los copia, no los edita.

## 7. Cierre

- [ ] 7.1 Verificación en CONTEXTO FRESCO, NO por quien implementó: `/code-review` sobre el diff del change (tier Medium). Juzgar también la CALIDAD de los tests: para cada caso nuevo, ¿fallaría si se rompiese la lógica que cubre? Un test que pasa igual con el packager roto es un hallazgo a corregir.
- [ ] 7.2 Corregir los hallazgos confirmados de la review y volver a correr las tres suites.
- [ ] 7.3 PR a `main` siguiendo `superpowers:finishing-a-development-branch`, con el diff del packager y el del espejo descritos por separado en el cuerpo.
- [ ] 7.4 `/opsx:archive` del change una vez mergeado.
