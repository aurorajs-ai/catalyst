## Context

El packager (`scripts/packager/monorepo.mjs`) emite la plantilla monorepo a
`packages/cli/src/templates/monorepo/`, que es el árbol que `catalyst new` copia al crear una app. Su
pipeline es: limpiar → `copyMonorepo()` (allow-list de globs) → `createDirectories()` →
`normalizeGeneratedTimestamps()` → `cleanPreCommitHook()` → `editPackageJson()` (delete-list de
scripts) → `editPnpmWorkspace()` → `copyToCLI()`.

Dos de esos pasos existen **solo** para compensar que el runtime del harness no se copia:
`cleanPreCommitHook()` arranca del `.husky/pre-commit` el bloque `run_catalog 'harness-rules'` y el de
barrel-lint, y `editPackageJson()` borra `hr:generate`, `hr:validate`, `hr:check`,
`hr:lint-barrels` y `test:catalog`. Sus comentarios lo dicen literalmente ("`copyMonorepo()` never
copies `scripts/harness-rules/**`"). Son compensaciones correctas para el estado actual; este change
elimina la causa, así que las compensaciones sobran.

Lo que **no** se compensó es la tercera superficie: los cuatro hooks emitidos que importan del
runtime ausente. Nadie lo compensó porque nadie lo vio — no había guarda que mirase los imports.

El repositorio ya tiene el principio anti-deriva correcto codificado en
`monorepo-script-paths.test.mjs`: en vez de mantener listas a mano, **resuelve contra el árbol de la
plantilla** cada ruta que un activo emitido referencia. Cubre dos superficies (comandos de script del
`package.json` emitido; referencias `pnpm <script>` en `.husky/**` y `.claude/settings.json`). Este
change cierra el hueco añadiendo la tercera, no inventando un mecanismo nuevo.

## Goals / Non-Goals

**Goals:**

- Que los cuatro hooks emitidos ejecuten en una app scaffoldeada en vez de fallar al importar.
- Que el catálogo HR y su índice lleguen al consumidor, para que los hooks gobiernen algo y el
  `docs/harness-rules/INDEX.md` ya emitido deje de enlazar a ficheros ausentes.
- Que `hr:*` y el `.husky/pre-commit` íntegro sean ejecutables en el consumidor.
- Que la clase de defecto no pueda repetirse: una guarda derivada del árbol, no una lista a mano.

**Non-Goals:**

- **No** se toca el catálogo HR de este repositorio: los `.md` se copian, no se editan.
- **No** se documenta el harness para el usuario final. Es el change siguiente, y este es su
  precondición.
- **No** se arregla `blueprint/business-rules-index.json` en la plantilla (hoy viaja con 97 reglas de
  este repo apuntando a ficheros que no se copian). Es la misma clase de artefacto que miente, pero
  es otro dominio (reglas de negocio, específicas de cada app) y otro change.
- **No** se añade el job de CI que ensambla y construye un scaffold: eso es
  `verify-scaffolded-app-builds`, independiente de este.
- **No** se toca el runtime de `backend/` ni `frontend/`.

## Decisions

### D1 — El catálogo HR viaja verbatim, con su índice ya generado

Se copian los 9 ficheros `blueprint/harness-rules/*.md` y `blueprint/harness-rules-index.json` tal cual,
sin transformación.

*Alternativa considerada:* copiar solo los `.md` y dejar que el consumidor genere el índice
(`pnpm hr:generate`) en su primer commit o en un `postinstall`. Rechazada por dos razones. La primera
es de secuencia: `inject-prompt-context.ts` lee el índice en el **primer** prompt de la primera
sesión, mucho antes de cualquier commit; sin índice el harness llega inerte y el consumidor no sabe
por qué. La segunda es del drift check (`cli-template-drift-check.yml`), que compara directorios
completos vía `git status --porcelain`: un índice generado en destino no es comparable con un espejo
commiteado.

Las 10 reglas son constraints del framework (barrels, bridges, ports, generated-code, module-graph,
modules, protocol-flows, dev-modes, types-acl), no invariantes de negocio de ningún cliente. Que sus
ejemplos citen `o-auth` o `iam` es correcto: son los módulos de referencia que el propio CLI instala
vía `catalyst add`.

### D2 — La normalización del `generatedAt` extiende la función que ya existe

`normalizeGeneratedTimestamps()` ya normaliza un JSON (`blueprint/business-rules-index.json`) y dos
`INDEX.md` en un bucle. Se le añade el segundo JSON, no una función nueva: la razón de ser es
idéntica y ya está documentada en su comentario de cabecera (el drift check compara directorios, no
líneas, así que filtrar el timestamp fuera del diff no es una opción — hay que normalizarlo al
copiar).

*Alternativa considerada:* excluir el índice HR del drift check. Rechazada por lo mismo que ya se
rechazó para el de business-rules: el check no filtra por línea.

### D3 — `cleanPreCommitHook()` se elimina por completo

Con el runtime y el catálogo presentes, los dos bloques que esa función arrancaba son ejecutables en
el consumidor: el `run_catalog 'harness-rules'` (que llama a `hr:generate`/`hr:validate`, ambos
restaurados) y el de barrel-lint (`hr:lint-barrels`, restaurado). Una función cuya única razón de ser
era compensar la ausencia deja de tener razón de ser; se borra junto a su llamada en la pipeline, en
vez de dejarla vacía o parcial.

El bloque de barrel-lint merece una comprobación explícita porque es el más agresivo: no está gateado
tras una ruta `blueprint/`, corre sobre cualquier `.ts` staged bajo `backend/src/` o
`frontend/src/app/domains/admin/apps/`. En un scaffold ambos árboles existen, y las semánticas de
salida de `hr:lint-barrels` solo son bloqueantes para HR-BARRELS-002 (los ficheros generados se
reportan aparte y nunca fallan la corrida, per `barrels-lint-guard`). Aun así, la tarea de
verificación lo ejercita en un scaffold real antes de dar el change por bueno.

### D4 — La tercera superficie se añade como `describe` en el test que ya sostiene la invariante

La guarda nueva escanea los activos de código **emitidos**, extrae sus especificadores de módulo
relativos y los resuelve contra el árbol de la plantilla. Va como tercer `describe` en
`monorepo-script-paths.test.mjs`, donde ya viven los otros dos: la invariante es una sola —"todo
activo emitido resuelve dentro de la plantilla"— y partirla en dos ficheros la haría más fácil de
ignorar.

Cuatro propiedades son load-bearing, y **cada una fue un agujero de la primera versión de esta guarda,
detectado en la revisión adversarial del propio change** (`/code-review`, contexto fresco):

1. **Superficie**: `.claude/**` **y** `scripts/**`, no solo los hooks. El defecto no es "los hooks
   importan mal", es "un activo emitido importa algo que el allow-list no copió", y golpeó a
   `scripts/business-rules/**` igual que a `.claude/hooks/**`.
2. **Filtro**: se conserva **todo** especificador relativo, no solo los que contienen el literal
   `scripts/`. `'../_catalog-runtime'` no contiene `scripts/`: un filtro por substring declaraba
   seguro precisamente el import que estaba roto.
3. **Formas de import**: `from '…'`, `import '…'` de efecto lateral, `import('…')` dinámico y en
   posición de tipo, `require('…')`. La forma en posición de tipo existe hoy en
   `scripts/business-rules/types.ts`. Y se **eliminan los comentarios antes** de extraer: el match
   entre `import` y `from` es lazy, así que un comentario con `from '…'` dentro de un import
   multilínea capturaba el especificador del comentario y perdía el real.
4. **No-vacuidad**: los casos se registran DESDE la extracción, así que un extractor que deja de
   casar no falla — desaparece, y la suite canta "todo verde" sin haber verificado nada. Medido:
   neutralizar el extractor dejaba el fichero en 0 aserciones y la suite en verde. Se asserta que la
   extracción total no es vacía y que lo es en dos ficheros ancla (un hook y una CLI copiada).

La resolución debe aceptar los estilos que el árbol emitido usa de verdad —verbatim, `.js` → `.ts`,
extensionless, y directorio vía `/index.*`— y aterrizar siempre en un **fichero**: un directorio sin
index satisfaría `existsSync` resolviendo a nada. Un falso positivo aquí es tan dañino como un falso
negativo, porque una guarda que da la alarma sin motivo acaba borrada.

Los `**/*.test.*` quedan **excluidos** del escaneo, y no por comodidad: sus fixtures incrustan código
sintético como literales de cadena (`lint-barrels.test.ts` asserta sobre `import { A } from './a'`),
indistinguible de un import real para cualquier escáner textual. No pierden cobertura, porque los
scripts `test:hooks`/`test:catalog` emitidos **los ejecutan**, y un módulo que no carga tumba la suite
— verificación estrictamente más fuerte que resolver sus especificadores estáticamente. Esta exclusión
solo es legítima gracias a D9.

*Alternativa considerada:* ampliar el regex de `extractReferencedPaths()` para que también mire los
`.ts`. Rechazada: mezcla dos dominios con reglas de resolución distintas (tokens de comando shell vs
especificadores de módulo ESM con mapeo de extensión), y el resultado sería una función que hace dos
cosas mal en vez de dos funciones que hacen una bien.

*Alternativa considerada:* renombrar el fichero a `monorepo-emitted-references.test.mjs`, más honesto
ahora que cubre imports y no solo "script paths". Rechazada por churn: el comentario de cabecera ya
enuncia la invariante completa, y el renombrado solo mueve historial.

### D5 — Los tests del runtime viajan con el runtime

`build-index.determinism.test.ts` y `lint-barrels.test.ts` entran en la copia, y `test:catalog`
sobrevive a la delete-list. Precedente directo: la plantilla ya lleva `.claude/hooks/**/*.test.ts` y
`.claude/scripts/**/*.test.ts` con sus scripts `test:hooks` y `test:skills-index`. Coherencia de
fondo: el runtime copiado pasa a ser código **del consumidor**, que puede modificarlo; enviarle el
código sin su red de seguridad sería enviarle media herramienta — el mismo error que este change
arregla, una capa más abajo.

### D6 — `fast-glob` se declara; `fs-extra` y `ts-morph` siguen borrándose

`editPackageJson()` deja de borrar `fast-glob`. Verificado que las dependencias externas del árbol
copiado son exactamente cuatro —`ajv`, `ajv-formats`, `fast-glob`, `gray-matter`— y que las otras dos
borradas (`fs-extra`, `ts-morph`) solo las usa el packager, que no viaja.

Esto además arregla un fallo latente ajeno a este change: `scripts/business-rules/**` ya viaja y ya
importa `fast-glob`; hoy resuelve por casualidad, vía `shamefully-hoist=true` más una dependencia
transitiva de otro paquete. Depender de eso es depender de que nadie cambie un árbol de dependencias
que no controlamos.

Y era el menor de los dos problemas de esas CLIs: también importan `'../_catalog-runtime'`, que no se
copiaba, así que `br:generate`/`br:validate` estaban directamente muertos en el consumidor. Este change
lo arregla como efecto colateral de copiar el runtime, y la guarda de D4 es lo que impide que vuelva a
pasar inadvertido.

### D7 — Estrategia de test y runner

Runner: `pnpm test:packager` (`node --test "scripts/packager/**/*.test.mjs"`) para las guardas y los
tests invertidos; `pnpm test:catalog`, `pnpm test:hooks` y `pnpm hr:validate` como regresión de que
este repo sigue sano.

Secuencia TDD (red → green): los dos casos de `monorepo-mirror-artifacts.test.mjs` que hoy **afirman
el comportamiento roto** ("carries no reference to the harness-rules scripts a scaffolded app does
not ship") se invierten primero y se ven fallar; el cambio del packager los pone en verde. Igual con
la guarda de la tercera superficie: se escribe contra la plantilla actual, donde debe fallar
señalando los cuatro hooks, antes de tocar el allow-list.

Regla de oro para apply: `packages/cli/src/templates/monorepo/**` es **artefacto generado**. No se
edita a mano ni se parchea para poner un test en verde; se regenera con el packager y el resultado se
commitea. Si un test del espejo falla, lo que hay que arreglar es el packager.

### D8 — Harness rules

Ninguna regla activa gobierna las rutas tocadas (los 9 patrones `byPath` apuntan a `backend/src/**` y
`frontend/src/**`), así que no hay COMPLY/VIOLATE que declarar por path. Se anota, por trazabilidad,
que el enfoque es el que `HR-MODES-001` prescribe: arreglar el generador en Framework mode en lugar
de replicar workarounds aguas abajo.

### D9 — Todo test que se envía tiene quien lo ejecute

`test:catalog` pasa a cubrir los dos subárboles copiados
(`scripts/{_catalog-runtime,harness-rules}/**/*.test.ts`). Hasta ahora globaba solo
`_catalog-runtime`, así que los **68 casos** de `lint-barrels.test.ts` no los corría nadie: ni este
repositorio (el job `tooling-tests.yml` invoca `test:catalog`, que no los veía) ni el consumidor. La
suite pasa de 2 a 70 casos.

Enviar un fichero de test sin runner es el mismo defecto que este change arregla, un nivel más abajo:
un activo que parece red de seguridad y está inerte. Y es la precondición de la exclusión de
`**/*.test.*` en D4 — excluirlos del escaneo estático solo vale si algo los ejecuta.

*Alternativa considerada:* un script `test:harness-rules` separado. Rechazada: multiplicaría los pasos
de CI y las claves del `package.json` emitido para la misma capacidad ("los tests de los catálogos"),
cuando ampliar un glob basta.

## Risks / Trade-offs

- **El bloque de barrel-lint aborta commits legítimos en el consumidor** (no está gateado tras una
  ruta `blueprint/`, corre sobre cualquier `.ts` staged) → verificación empírica en un scaffold real
  antes de cerrar el change; sus semánticas de salida solo son bloqueantes para HR-BARRELS-002 y los
  ficheros generados se reportan sin fallar.
- **El diff del espejo regenerado (≈30 ficheros nuevos) enmascara un cambio real del packager** →
  revisar los dos diffs por separado; el espejo es determinista, así que cualquiera puede reproducirlo
  regenerando y comparando.
- **Falso positivo de la guarda nueva por el mapeo de extensión `.js` → `.ts`** → caso de test
  dedicado para ese mapeo, de modo que el comportamiento quede fijado y no se "simplifique".
- **El índice HR copiado se desincroniza de los `.md` copiados** → el drift check garantiza que el
  espejo es lo que el packager emite, y el `run_catalog` del pre-commit (ahora íntegro) lo regenera en
  el consumidor en cuanto toque una regla.
- **Las apps ya scaffoldeadas no se arreglan retroactivamente**: reciben el arreglo en la próxima
  publicación del CLI, y las existentes necesitan copiar los dos directorios a mano. Coste aceptado;
  la alternativa (una migración) no existe para plantillas.

## Migration Plan

Sin migración de datos ni de runtime. Los pasos son: invertir los tests, cambiar el packager,
regenerar el espejo (`node scripts/packager/monorepo.mjs`), verificar que el árbol emitido contiene
los cuatro directorios y que las tres suites siguen verdes. Rollback: revertir el commit y regenerar
el espejo desde el packager anterior — el espejo es reproducible por definición.

## Open Questions

- ¿Conviene que la guarda de la tercera superficie cubra también los `docs/**` emitidos (donde el
  `INDEX.md` enlaza a `../../blueprint/harness-rules/*.md`)? Con este change esos enlaces resuelven, así
  que la guarda no encontraría nada hoy; queda anotado como posible cuarta superficie si el patrón
  vuelve a aparecer, en vez de añadir maquinaria sin caso de uso presente.
