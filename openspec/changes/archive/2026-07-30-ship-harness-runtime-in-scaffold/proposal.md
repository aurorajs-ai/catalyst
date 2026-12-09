## Why

Toda app creada con `catalyst new` arranca con el harness a medias: el packager copia los hooks, la
skill, los comandos y la documentación de harness-rules, pero **no copia el runtime del que
dependen**. `copyMonorepo()` (`scripts/packager/monorepo.mjs:19-43`) solo lleva
`scripts/business-rules/**`; `scripts/_catalog-runtime/**` y `scripts/harness-rules/**` nunca viajan.

El resultado no es una carencia silenciosa, es un crash: los cuatro hooks registrados en el
`.claude/settings.json` emitido importan de esos directorios ausentes y `tsx` falla con *module not
found* en cada invocación.

| Hook emitido | Evento | Importa (ausente en la plantilla) |
| --- | --- | --- |
| `inject-prompt-context.ts` | UserPromptSubmit | `scripts/_catalog-runtime/index.ts` |
| `architecture-checkpoint.ts` | PreToolUse Write | `scripts/_catalog-runtime/index.ts` |
| `harness-rules-content-guard.ts` | PreToolUse Write\|Edit | `scripts/_catalog-runtime/index.ts` |
| `lint-barrels.ts` | PostToolUse | `scripts/harness-rules/lint-barrels.js` |

La capacidad `harness-rules-catalog` ya especifica una degradación *limpia* cuando falta el índice
(requirement "Missing-index signal": aviso no bloqueante, exit code intacto). El scaffold se rompe un
nivel por debajo de esa red: no llega a evaluar si el índice existe porque el import ya falló.

Y el daño no se limitaba al harness. Los `scripts/business-rules/*.ts` **sí** se copiaban, y también
importan del runtime ausente (`'../_catalog-runtime'`, `'../_catalog-runtime/parse'`, …), así que
`br:generate`, `br:validate` y el bloque `run_catalog 'business-rules'` del pre-commit estaban muertos
igualmente en toda app scaffoldeada — mientras el comentario de `cleanPreCommitHook()` afirmaba
exactamente lo contrario ("that block keeps working in a scaffolded app"). Lo detectó la revisión
adversarial de este change, no el análisis inicial: un `grep` de imports que filtra las rutas
relativas no ve precisamente el import que importa.

Y la documentación acompaña al agujero: la plantilla sí lleva
`docs/harness-rules/{README,_schema,INDEX.md}` —con un INDEX que lista 10 reglas y enlaza a
`../../blueprint/harness-rules/*.md` que no se copian—, la skill `harness-rules-guard` y el comando
`/harness-rules:audit`. Documentar el harness hoy sería documentar un producto con un agujero; de ahí
que este change vaya **antes** que su documentación.

La causa raíz es la misma clase de defecto que motivó `verify-scaffolded-app-builds`: el espejo está
fresco (el drift check pasa en verde) pero no es correcto. Aquí además hay una asimetría que explica
cómo pasó desapercibido — `docs/**` es un glob a manta, así que el INDEX humano viaja solo; los
`blueprint/` van uno a uno en el allow-list, así que el índice máquina no viaja.

## What Changes

- **El runtime del harness viaja con la plantilla**: `scripts/_catalog-runtime/**` y
  `scripts/harness-rules/**` entran en el allow-list de `copyMonorepo()`, con sus tests
  (`build-index.determinism.test.ts`, `lint-barrels.test.ts`) — coherente con `.claude/hooks/**` y
  `.claude/scripts/**`, cuyos tests ya viajan con sus scripts `test:hooks` / `test:skills-index`.
- **El catálogo HR completo viaja con la plantilla**: los 9 ficheros `blueprint/harness-rules/*.md` (10
  reglas activas) más `blueprint/harness-rules-index.json`. Son constraints del framework Aurora
  (bridges, barrels, ports, generated-code, module-graph, dev-modes, ACL, flows, modules), no reglas
  de negocio de nadie: sin ellas los hooks arrancan pero no gobiernan nada, y el INDEX ya emitido
  deja de mentir.
- **`generatedAt` del índice HR normalizado** al sentinel fijo en `normalizeGeneratedTimestamps()`,
  igual que ya se hace con el de business-rules. Es wall-clock, y el drift check compara directorios
  completos: sin normalizar, este change se marcaría a sí mismo como derivado en el primer
  `hr:generate` ajeno que aterrizara.
- **Los scripts del harness dejan de borrarse**: `hr:generate`, `hr:validate`, `hr:check`,
  `hr:lint-barrels` y `test:catalog` salen de la delete-list de `editPackageJson()`.
- **El `.husky/pre-commit` deja de mutilarse**: `cleanPreCommitHook()` desaparece. Con el runtime y
  el catálogo presentes, el bloque `run_catalog 'harness-rules'` y el de barrel-lint son ejecutables,
  que es exactamente lo que aquella función compensaba.
- **`fast-glob` se declara de verdad** en las `devDependencies` de la plantilla. Hoy se borra, y
  `scripts/business-rules/**` —que SÍ viaja— ya lo necesita: resuelve por casualidad vía
  `shamefully-hoist=true` y una dependencia transitiva. Con el runtime dentro, la casualidad deja de
  ser aceptable.
- **Guarda de regresión estructural para la tercera superficie**: hoy
  `monorepo-script-paths.test.mjs` resuelve contra la plantilla las rutas referenciadas por (a) los
  comandos de script del `package.json` emitido y (b) las referencias `pnpm <script>` de `.husky/**`
  y `.claude/settings.json`. Se añade (c) **los imports de módulo relativos de todo activo de código
  emitido** — `.claude/**` y `scripts/**`, cualquier especificador relativo, no solo los que
  contienen el literal `scripts/`. Esa amplitud no es celo: el import que rompía las CLIs de
  business-rules (`'../_catalog-runtime'`) no contiene `scripts/` y vive fuera de `.claude/`, así que
  una guarda más estrecha lo habría certificado como seguro. Como las otras dos, se deriva del árbol,
  no de una lista a mano.
- **Un runner para los tests que se envían**: `test:catalog` pasa a cubrir los dos subárboles
  copiados. Enviar `lint-barrels.test.ts` (68 casos) sin runner es el mismo defecto que este change
  arregla, un nivel más abajo: un activo que parece una red de seguridad y está inerte.
- **Se invierten los tests que afirman el comportamiento roto**: los dos casos de
  `monorepo-mirror-artifacts.test.mjs` que hoy exigen que el pre-commit emitido *no* mencione los
  scripts de harness-rules pasan a exigir lo contrario, más la normalización del índice HR.

## Capabilities

### New Capabilities

- `scaffold-harness-runtime`: la plantilla monorepo que distribuye el CLI ships un harness
  **funcional** — runtime compartido, catálogo HR con su índice, scripts `hr:*`, pre-commit íntegro y
  dependencias declaradas — y una guarda estructural que impide que cualquier activo emitido
  (comando de script, referencia `pnpm`, o import de módulo) apunte a un fichero que la plantilla no
  contiene.

### Modified Capabilities

Ninguna. Los requirements de `harness-rules-catalog` describen el catálogo **de este repositorio** y
siguen siendo ciertos tal cual: ninguno afirma nada sobre lo que la plantilla del CLI distribuye. Lo
que este change añade es una capacidad distinta con otro dueño (el packager), no una modificación de
aquel contrato. `cli-workspace-package` no se toca: su spec base todavía no está en
`openspec/specs/` (vive como delta de `consolidate-cli-into-monorepo`, sin archivar).

## Business rules affected

None. Procedimiento de detección ejecutado: ninguna de las 158 entradas `byPath` de
`blueprint/business-rules-index.json` cubre las rutas de este change (`scripts/**`, `packages/cli/**`,
`.husky/**`, `package.json`, `blueprint/harness-rules/**`); sus prefijos son `backend/src`,
`frontend/src`, `backend/test`, `frontend/public` y `blueprint/<bc>`. El change es tooling de
distribución: no toca ningún agregado ni bounded context.

## Harness rules applicable

None. Ninguno de los 9 patrones `byPath` del catálogo activo cubre las rutas tocadas — todos apuntan
a `backend/src/**` o `frontend/src/**`. (Nota auditable, sin efecto de gobierno: el cruce por
`byKeyword` sí trae `HR-MODES-001` por "framework mode", y este change es precisamente el camino que
esa regla prescribe — arreglar el generador en Framework mode en vez de replicar workarounds
defensivos aguas abajo.)

## Impact

- **Código**: `scripts/packager/monorepo.mjs` (allow-list, delete-list, normalización, retirada de
  `cleanPreCommitHook()`), `scripts/packager/monorepo-script-paths.test.mjs` (tercera superficie),
  `scripts/packager/monorepo-mirror-artifacts.test.mjs` (tests invertidos).
- **Espejo regenerado**: `packages/cli/src/templates/monorepo/**` crece con `scripts/_catalog-runtime/`
  (13 ficheros), `scripts/harness-rules/` (7), `blueprint/harness-rules/` (9) y el índice HR. Diff
  grande, pero enteramente generado por el packager.
- **Apps scaffoldeadas**: pasan de cuatro hooks que crashean a un harness operativo, con las 10
  reglas del framework activas desde el primer commit. Su `pnpm install` gana `fast-glob` declarado.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`, lógica de negocio de ningún BC, ni el
  catálogo HR de este repositorio (los ficheros se copian, no se editan).
- **Relación con changes abiertos**: independiente de `verify-scaffolded-app-builds` (CI que
  construye el scaffold) y de `consolidate-cli-into-monorepo` (sin archivar). Ninguno bloquea a
  este; el job de CI del primero, cuando aterrice, ejercitaría además este arreglo de extremo a
  extremo.

## Open Questions

- ¿Debe el scaffold heredar las 10 reglas como `state: active`, o llegar con ellas activas pero con
  un aviso de que el equipo consumidor puede derogarlas? Se asume lo primero (copia verbatim, sin
  transformación) por coherencia con el drift check, que compara directorios byte a byte.
