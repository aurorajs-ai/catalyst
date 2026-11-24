## 1. Rojo: invertir los tests que afirman el comportamiento roto

Runner de todo el grupo: `pnpm test:packager`. No tocar `scripts/packager/monorepo.mjs` todavía —
estas tareas deben verse FALLAR antes de implementar (D7 del design).

- [x] 1.1 En `scripts/packager/monorepo-mirror-artifacts.test.mjs`, invertir el caso "carries no reference to the harness-rules scripts a scaffolded app does not ship": pasa a exigir que el `.husky/pre-commit` emitido SÍ contenga `run_catalog 'harness-rules'` con sus argumentos `hr:generate`/`hr:validate`. Actualizar el nombre del caso y el comentario que justifica el porqué.
- [x] 1.2 En el mismo fichero, añadir el caso que exige el bloque de barrel-lint (`hr:lint-barrels` sobre los `.ts` staged) en el pre-commit emitido, y conservar intacto el caso del bloque de business-rules.
- [x] 1.3 En el mismo fichero, extender el caso de normalización de timestamps para cubrir `blueprint/harness-rules-index.json` (sentinel `1970-01-01T00:00:00.000Z`), junto al de business-rules que ya existe.
- [x] 1.4 Añadir los casos de presencia sobre el árbol emitido. Implementado por IGUALDAD DE CONJUNTOS contra el árbol de origen (`scripts/_catalog-runtime/`, `scripts/harness-rules/`, `blueprint/harness-rules/`) más comparación verbatim del índice HR modulo `generatedAt`, en vez de enumerar nombres de fichero a mano: expresa el invariante "copiado íntegro" con precisión y no envejece al añadir un fichero al runtime. Añadidas dos aserciones de no-vacuidad, porque la igualdad de conjuntos sola pasaría con dos árboles vacíos.
- [x] 1.5 Añadir el caso que exige `fast-glob` en las `devDependencies` emitidas y, en el mismo bloque, que `fs-extra` y `ts-morph` sigan ausentes.
- [x] 1.6 Añadir el caso que exige los cinco scripts `hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels` y `test:catalog` en el `package.json` emitido.
- [x] 1.7 Correr `pnpm test:packager` y CONFIRMAR que los casos nuevos e invertidos fallan por la razón esperada (no por un error de sintaxis del propio test). Anotar el conteo de fallos. → **17 fallos nuevos, 59 pass** (los 59 preexistentes intactos).

## 2. Rojo: la guarda estructural de la tercera superficie

- [x] 2.1 En `scripts/packager/monorepo-script-paths.test.mjs`, añadir un tercer `describe` que recorra los `.claude/**/*.ts` EMITIDOS, extraiga de cada uno los especificadores de import/export relativos que apunten a `scripts/`, y los resuelva contra el árbol de la plantilla. Actualizar el comentario de cabecera del fichero para que enuncie las tres superficies (D4 del design). Incluye `dot: true` en el glob (sin él fast-glob salta `.claude/` entera y la suite pasaría sin escanear nada) y una aserción de que encuentra assets que escanear.
- [x] 2.2 Implementar la resolución probando el especificador tal cual Y con `.js` reescrito a `.ts`, con un caso de test dedicado a ese mapeo (`lint-barrels.js` → `lint-barrels.ts`) para que el comportamiento quede fijado y no se "simplifique" después. Añadido también el caso negativo (especificador que nada respalda → `null`).
- [x] 2.3 Correr `pnpm test:packager` y CONFIRMAR que la guarda falla nombrando los cuatro hooks (`inject-prompt-context.ts`, `architecture-checkpoint.ts`, `harness-rules-content-guard.ts`, `lint-barrels.ts`) y sus especificadores ausentes. → **28 fallos totales**: 17 del grupo 1 + los 10 especificadores de los 4 hooks + el caso del mapeo `.js`→`.ts`.

## 3. Verde: cambiar el packager

- [x] 3.1 En `copyMonorepo()` (`scripts/packager/monorepo.mjs`), añadir al allow-list `scripts/_catalog-runtime/**`, `scripts/harness-rules/**`, `blueprint/harness-rules/**` y `blueprint/harness-rules-index.json`, manteniendo el orden alfabético de las entradas existentes. Verificado que NO hay reglas HR bc-bound (`blueprint/<bc>/harness-rules/`) y que el índice referencia exactamente los 9 ficheros copiados: sin enlaces colgantes.
- [x] 3.2 En `normalizeGeneratedTimestamps()`, normalizar el `generatedAt` de `blueprint/harness-rules-index.json` extendiendo el tratamiento del JSON que ya existe (no una función nueva) y actualizar el comentario de cabecera y el mensaje de consola. Verificado que el round-trip `JSON.parse`/`stringify(…,2)+'\n'` del índice de origen es byte-idéntico, así que la reserialización solo cambia el timestamp.
- [x] 3.3 En `editPackageJson()`, retirar de la delete-list `hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels` y `test:catalog`, y dejar de borrar `fast-glob` de `devDependencies`. Actualizar los comentarios que enumeran el porqué de cada borrado para que sigan describiendo el estado presente.
- [x] 3.4 Eliminar `cleanPreCommitHook()` por completo, junto a su llamada en la pipeline de ejecución. Sustituida por un comentario que explica por qué el `.husky/**` viaja ahora verbatim (los comentarios de sección no se borran, se ponen al día).
- [x] 3.5 Correr `pnpm test:packager`. **Corrección de orden respecto a lo planificado**: estas suites inspeccionan el espejo COMMITEADO, así que no pueden ponerse en verde antes de la tarea 4.1 — el orden real es regenerar y después medir. Verde tras 4.1: **98/98**.
- [x] 3.6 Dos tests ajenos al plan señalaron omisiones reales, ambas corregidas: `drift-check-paths.test.mjs` exigía que el filtro `paths:` de `.github/workflows/cli-template-drift-check.yml` fuese en lockstep con el allow-list (añadidos los 4 globs nuevos; sin esto un PR que solo tocara el catálogo HR no dispararía el drift check), y `monorepo.test.mjs` mantenía los `hr:*` y `test:catalog` en `MONOREPO_ONLY_SCRIPTS`. Añadidas además dos aserciones positivas sobre `emitTemplate()` (scripts del harness y `fast-glob`), que aíslan los editores sin depender del espejo.

## 4. Regenerar el espejo

`packages/cli/src/templates/monorepo/**` es artefacto generado: se regenera, NUNCA se edita a mano
para poner un test en verde (D7 del design).

- [x] 4.1 Regenerar el espejo con `node scripts/packager/monorepo.mjs` y revisar el diff en dos pasadas separadas: primero el del packager, después el del espejo. Emitidos 152 ficheros; el espejo suma **32 entradas** (2 modificadas — `package.json` y `.husky/pre-commit` — y 30 ficheros nuevos).
- [x] 4.2 Verificar determinismo: correr el packager dos veces seguidas y confirmar que `git status --porcelain` queda limpio tras la segunda (es lo que el drift check comprueba en CI). Dos corridas producen un `git status` con hash idéntico (`7282ea35`).
- [x] 4.3 Confirmar que en el árbol emitido resuelven los enlaces `../../blueprint/harness-rules/*.md` de `docs/harness-rules/INDEX.md`. Cubierto además por un caso de test permanente. Índice emitido: `generatedAt` en el sentinel, 10 reglas en `byId`, 9 patrones en `byPath`.

## 5. Verificación en un scaffold real

- [x] 5.1 Ensamblar un scaffold desechable desde la plantilla emitida (fuera del repo, en el scratchpad) e instalar dependencias. Es un scaffold **solo-monorepo** (sin los árboles de `backend`/`frontend`, que son plantillas aparte), suficiente para lo que este change cubre.
- [x] 5.2 Ejecutar los cuatro hooks con `tsx` en ese scaffold y confirmar que ninguno falla con módulo no encontrado; confirmar además que `inject-prompt-context.ts` NO emite el aviso de índice ausente. Los cuatro salen con exit 0. **Contraprueba de que la comprobación discrimina**: al esconder `scripts/_catalog-runtime/`, el hook sale con exit 1 y `Cannot find module '../../scripts/_catalog-runtime/index.ts'` — el crash exacto que sufría toda app scaffoldeada. Y con el runtime presente inyecta 4 reglas reales (`HR-ACL-001`, `HR-BRIDGES-001`, `HR-CODEGEN-001`, `HR-PORTS-001`).
- [x] 5.3 Ejecutar `pnpm hr:validate`, `pnpm hr:generate` y `pnpm test:catalog` en el scaffold y confirmar que pasan; comprobar que `hr:generate` no altera el índice copiado más allá del `generatedAt`. `hr:validate`: 0 errores / 8 warnings; `hr:generate`: 10 reglas, índice idéntico modulo `generatedAt`; `test:catalog`: 2/2. Los 8 warnings son citas `Implementa` a rutas de módulos de referencia (`@bridges/o-auth`, `@bridges/iam`) que un scaffold no tiene instalados aún: informativos, no bloquean (en este repositorio el mismo comando da 0 warnings).
- [x] 5.4 Ejercitar el bloque de barrel-lint del pre-commit en el scaffold con un `.ts` staged bajo `backend/src/` y confirmar que NO aborta un commit legítimo (riesgo declarado en el design). **El riesgo NO se materializa** en un scaffold fiel: commit legítimo → exit 0, y una violación real de HR-BARRELS-002 (barrel de módulo `@bridges` re-exportando `./adapters`) → abortada con fichero, línea y regla. El primer intento SÍ abortó, pero por un artefacto del scaffold sintético: `loadBackendPaths` (`lint-barrels.ts:572`) lee `backend/tsconfig.json` sin guarda y mi copia no tenía `backend/`. Una app de `catalyst new` siempre lo tiene (`packages/cli/src/templates/backend/application/tsconfig.json`), verificado; repetido con ese tsconfig, pasa.
- [x] 5.5 Observación registrada, sin arreglar a propósito: ese `readFileSync` sin guarda convierte un `backend/` ausente en un stack trace crudo en vez de un skip limpio. No hay caso de uso presente en un scaffold real (backend/ siempre está), y añadir un guard defensivo sin caso de uso es justo lo que HR-MODES-001 desaconseja. Queda anotado para quien encuentre el caso de verdad.

## 6. Regresión de este repositorio

- [x] 6.1 Correr `pnpm test:packager`, `pnpm test:catalog` y `pnpm test:hooks`, y confirmar que las tres siguen verdes. → **98/98**, **2/2**, **56/56**.
- [x] 6.2 Correr `pnpm hr:validate` y `pnpm br:validate` para confirmar que ninguno de los dos catálogos de este repo se ha tocado. → 9 ficheros / 0 errores / 0 warnings y 40 ficheros / 0 errores / 0 warnings.
- [x] 6.3 Confirmar con `git status` que no hay cambios en `blueprint/harness-rules/*.md` ni en `blueprint/harness-rules-index.json` del repositorio de origen: este change los copia, no los edita. → `git status -- blueprint/` vacío.

## 7. Cierre

- [x] 7.1 Verificación en CONTEXTO FRESCO, NO por quien implementó: `/code-review` sobre el diff del change (tier Medium). Juzgar también la CALIDAD de los tests: para cada caso nuevo, ¿fallaría si se rompiese la lógica que cubre? Un test que pasa igual con el packager roto es un hallazgo a corregir. → Ejecutada por sub-agente en contexto limpio (`skill_resolution: paths-injected`, `status: completed`), con 7 experimentos de mutación. Veredicto: el cambio del packager es correcto (M1, M2, M4, M6 y M7 van a rojo como deben; determinismo confirmado), **pero la guarda nueva tenía un agujero de paso-vacuo y tres estrechamientos**. Seis hallazgos confirmados.
- [x] 7.2 Corregir los hallazgos confirmados de la review y volver a correr las tres suites. Los seis, corregidos y **re-verificados por mutación**:
  1. **Paso vacuo de la guarda** (el grave): los casos se registraban DESDE la extracción, así que neutralizar el extractor no fallaba — desaparecían los casos y la suite quedaba verde. Añadidas aserciones de no-vacuidad (total > 0 y dos ficheros ancla). Mutación M5′: antes verde, ahora **3 fallos**.
  2. **Superficie y filtro demasiado estrechos**: la guarda solo miraba `.claude/**` y solo especificadores con el literal `scripts/`. Hallazgo colateral del revisor, verificado de forma independiente: los `scripts/business-rules/*.ts` YA viajaban importando `'../_catalog-runtime'`, luego `br:generate`/`br:validate` y el bloque BR del pre-commit también estaban muertos en el consumidor — mientras el comentario de `cleanPreCommitHook()` afirmaba lo contrario. Guarda ampliada a `.claude/**` + `scripts/**` y a todo especificador relativo. Mutación M8b (import sin `scripts/` dentro de `scripts/**`, el punto ciego exacto): **rojo**.
  3. **Formas de import no cubiertas**: `import()` dinámico y en posición de tipo, `require()`, y un comentario con `from '…'` dentro de un import multilínea que robaba el match. Se eliminan comentarios antes de extraer y se cubren las cinco formas, con tests dedicados.
  4. **Falsos positivos del resolver**: no resolvía extensionless (`'../_catalog-runtime/parse'`) ni directorio vía `/index.ts`, que son la convención del árbol copiado — la guarda habría dado la alarma sobre código correcto. Añadidos esos candidatos, y ahora exige aterrizar en un FICHERO (un directorio sin index ya no cuenta).
  5. **Igualdad de conjuntos no recursiva y circular**: no comparaba subdirectorios, y al leer ambos lados del mismo origen, borrar un fichero del origen quedaba verde pese a violar la spec. Listado recursivo + anclas de los ficheros que la spec nombra. Mutación M9 (borrar `check-core.ts` del ORIGEN): **rojo por dos vías independientes** (ancla + guarda de imports).
  6. **68 tests sin runner**: `test:catalog` globaba solo `_catalog-runtime`, así que `lint-barrels.test.ts` no lo ejecutaba nadie, ni aquí ni en el scaffold — contradiciendo la razón de ser de D5. Glob ampliado a los dos subárboles: la suite pasa de 2 a **70 casos**, y `tooling-tests.yml` ya la invoca.
- [x] 7.3 Artefactos corregidos por el hallazgo 2, que era un error de HECHO y no de estilo: `proposal.md` (las CLIs de business-rules también estaban muertas), `design.md` (D4 reescrito con las cuatro propiedades load-bearing y la exclusión de tests; D6 ampliado; D9 nuevo para el runner) y la spec (requirement de la guarda reescrito con 7 escenarios + requirement nuevo "Every shipped test file has a runner that runs it").
- [x] 7.4 Suites tras las correcciones: `test:packager` **156/156**, `test:catalog` **70/70**, `test:hooks` **56/56**, `hr:validate` y `br:validate` 0 errores.
- [x] 7.5 PR a `main` siguiendo `superpowers:finishing-a-development-branch`, con el diff del packager y el del espejo descritos por separado en el cuerpo. → [avvale/aurora-catalyst#56](https://github.com/avvale/aurora-catalyst/pull/56) (43 ficheros, +6836/-67; el cuerpo indica en qué orden leer los commits y marca el espejo como artefacto generado).
- [x] 7.6 `/opsx:archive` del change una vez mergeado. → PR #56 mergeada como `a0a3b1a2` (7/7 checks verdes, incluido el CLI template drift check). Delta-spec sincronizada a `openspec/specs/scaffold-harness-runtime/` (10 requirements, 26 escenarios, cuerpos verbatim 1:1) con un `Purpose` real en vez del `TBD - update after archive` que genera el tooling: un TBD en una spec es deuda que se podrifica.

## Seguimiento (fuera de scope de este change)

No son tareas de este change; van anotadas para que no se pierdan. Deliberadamente sin checkbox: un
pendiente que nadie va a marcar haría que este change nunca llegue al 100%.

- **Cuarta superficie de la misma clase**, en los `.claude/**/*.md` y `docs/**` emitidos:
  `catalyst-cli/SKILL.md` le dice a una app scaffoldeada que corra `pnpm cli:build`/`cli:test`, que
  `editPackageJson()` borra, y `docs/business-rules/ARCHITECTURE.md` referencia un `br:audit` que no
  existe en ningún repositorio. Es contenido de documentación, no ejecutable, y merece su propio
  change.
- **`loadBackendPaths` sin guarda** (`scripts/harness-rules/lint-barrels.ts:572`): convierte un
  `backend/` ausente en un stack trace crudo en vez de un skip limpio. Sin caso de uso presente en un
  scaffold real, donde `backend/tsconfig.json` siempre existe.
- **El índice de business-rules de la plantilla** viaja con 97 reglas de este repositorio apuntando a
  ficheros que no se copian.
