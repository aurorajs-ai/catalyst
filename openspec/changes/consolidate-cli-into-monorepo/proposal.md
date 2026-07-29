## Why

`aurora-catalyst-cli` es hoy un repo hermano, y la relación con este monorepo está invertida:
`scripts/packager/` **escribe dentro del otro repo** (12 rutas con `../aurora-catalyst-cli/...`
cableadas), generando ahí un espejo filtrado de `backend/`, `frontend/` y la raíz — 2.327 ficheros,
12,2 MB. Ese espejo es lo que una app scaffoldeada recibe al ejecutar `catalyst new` / `catalyst add`.

Dos consecuencias medidas:

- **La deriva es invisible.** El espejo se regeneró por última vez el **2026-07-14**; desde entonces
  han aterrizado las consolidaciones de `core-back` (28-jul) y `core-front` (29-jul). Esa deriva
  llegó a cambiar el significado de un hallazgo: en la fase 2, una fuga de scripts a la plantilla se
  clasificó como "latente, no shipped" — no por mérito del packager, sino porque la plantilla llevaba
  dos semanas sin regenerarse.

  **Causa real, descubierta al arrancar el apply de este change**: no era que nadie recordara
  ejecutar el packager — es que **no podía ejecutarse**. Sus clean-steps enumeraban qué eliminar
  derivándolo del nombre de directorio de cada BC, y un BC con módulo anidado
  (`gap-finder/workbench`) rompía esa convención, dejando referencias vivas que hacían saltar la
  guarda de regresión del propio packager. Abortaba en todas las ejecuciones. Se corrigió en un PR
  aparte contra `main` (`5fce5ad3`..`9875db6a`), rediseñando los clean-steps para apoyarse en la
  señal `apps/` de los imports en vez de enumerar nombres. Ese PR también destapó que, al volver a
  funcionar, el packager publicaría por primera vez un spec acoplado a `gap-finder` que habría dejado
  toda app generada con tests en rojo.
- **No hay atomicidad entre convención y generador.** Las plantillas `.eta` de
  `src/templates/codegen/` (944 KB escritos a mano — el código fuente real del CLI) codifican las
  convenciones que viven en `backend/` y `frontend/`. Cambiar una convención y la plantilla que la
  emite son hoy dos PRs en dos historias que nadie puede revisar juntas. Ocurrió literalmente en la
  fase 2: el fix de la plantilla acabó en el commit `d2bc621d` de otro repo, y los revisores tuvieron
  que ir a buscarlo fuera para poder juzgarlo.

**Esta fase NO comparte la justificación de las fases 1 y 2**, y conviene dejarlo escrito: aquéllas
resolvían un defecto medible —dos copias físicas de `@nestjs/common`, de `@angular/core`— con
síntomas observables (DI de NestJS rota, `instanceof` fallando). Aquí no existe tal problema: **nada
en el monorepo importa el CLI**, lo ejecuta una persona. El criterio "una sola copia física" no
aplica. El valor de esta fase es la atomicidad y el fin de la escritura entre repos.

## What Changes

- Mover `aurora-catalyst-cli` a `packages/cli/` vía `git subtree add` (sin `--squash`).
- Repuntar los 12 destinos del packager de `../aurora-catalyst-cli/src/templates/...` a
  `packages/cli/src/templates/...` — deja de cruzar la frontera entre repos.
- **Las plantillas siguen commiteadas** (decisión tomada en el explore; ver `design.md` D1), con un
  **check de deriva en CI** modelado sobre el patrón ya existente de `schema-drift-check.yml`: si el
  espejo está desactualizado respecto a `backend/`/`frontend/`, el PR falla.
- **BREAKING (flujo de publicación)**: mover el build a `prepack`. Hoy `make publish` →
  `scripts/deployments/publish.sh` **no construye nunca** — publica lo que haya en `dist/`. Es un bug
  latente ya existente, que el resto de este change agrava si no se corrige.
- **BREAKING (namespace de tags)**: el `publish.sh` del CLI taggea `v$VERSION`, que es el namespace
  de la línea de versión del PRODUCTO en este monorepo (`bump-version.ts`). Mismo choque que ya
  ocurrió con `core-back` en la fase 1. Pasa a `catalyst-cli-vX.Y.Z`.
- Fusionar el `openspec/` del CLI en el de la raíz: 0 changes activos, 59 archivados, 13 specs, y
  **cero colisiones de nombre** con las 161 specs de aquí (verificado con `comm -12`). Un solo
  planning home.
- Eliminar del paquete: `.claude/` (8 skills, 4 `openspec-*` duplicadas por nombre, y un
  `settings.json` con hook `SessionStart` y permisos sin auditar), `Makefile`, `.mcp.json` (declara
  servidores Angular/Spartan que no aplican a un paquete sin frontend propio), `pnpm-workspace.yaml`,
  `pnpm-lock.yaml`. Dejar de trackear `tsconfig.tsbuildinfo` (hoy está en git por descuido).
- **NO añadir un script `prepare`.** El CLI hoy no lo tiene, y por tanto no sufre el problema que
  `core-back` y `core-front` sí arrastran (el `prepare` de un subpaquete corre en CADA `pnpm install`
  del monorepo). No replicarlo "por consistencia".
- Reescribir las asunciones de repo externo: la skill `catalyst-cli` declara *"CLI source of truth:
  `aurora-catalyst-cli/`"*, `catalyst-langs` dice *"that's `aurora-catalyst-cli`'s job"*, y
  `CLAUDE.md` prohíbe en modo Solución proponer cambios al CLI por ser externo. Son 340+ referencias
  en skills, `CLAUDE.md` y documentación.
- Job de CI para la suite del CLI (mocha, 2.153 tests, ~32 s), filtrado por `packages/cli/**`.

## Capabilities

### New Capabilities
- `cli-workspace-package`: `aurora-catalyst-cli` como paquete del workspace, con el packager
  escribiendo a un destino interno, la deriva de plantillas vigilada por CI, y una cadena de
  publicación que no puede publicar un `dist/` sin construir.

### Modified Capabilities
- `core-back-workspace-package`: la guarda de copia única gana una CUARTA clasificación,
  `TYPE-ONLY`, para un peer que ambos lados resuelven a ficheros distintos pero que el paquete
  nunca referencia en runtime. Descubierto al traer el CLI: sus dependencias (oclif → `debug` →
  `supports-color`) bifurcaron el hash de peers de `@nestjs-modules/mailer`, que `core-back` declara
  como peer pero solo usa en posición de TIPO — el `.js` compilado no lo menciona, únicamente el
  `.d.ts`. La clasificación `DUPLICATED` era correcta pero su consecuencia (identidades de clase
  distintas rompen la DI) no aplica a un tipo, que se borra al compilar. La distinción se deriva
  MECÁNICAMENTE del `dist` del paquete, no de una lista de excepciones mantenida a mano.

El requirement de ambas specs sobre la plantilla del CLI ("the CLI-scaffolded template never
receives monorepo wiring") sigue siendo cierto sin cambios: el packager sigue filtrando lo mismo,
solo cambia dónde escribe.

## Business rules affected

None.

## Harness rules applicable

None. Ninguna regla activa del índice gobierna las rutas que este change toca (`packages/cli/**`,
`scripts/packager/**`, `.claude/skills/**`, `CLAUDE.md`, `openspec/**`): todos los patrones `byPath`
del catálogo apuntan a `backend/src/**` o `frontend/src/**`.

## Impact

- **Código**: `packages/cli/` (nuevo, vía subtree), `scripts/packager/**` (12 rutas de destino),
  `.github/workflows/` (job de tests del CLI + check de deriva), `packages/cli/package.json`
  (`prepack`), `scripts/deployments/publish.sh` del CLI (namespace de tags).
- **Documentación y skills**: `.claude/skills/catalyst-cli/SKILL.md`,
  `.claude/skills/catalyst-langs/SKILL.md`, `CLAUDE.md` (regla de modo Solución), y el registro de
  skills si cambia el inventario.
- **Peso del repo**: +20 MB trackeados (12,2 MB de espejo generado + 944 KB de plantillas `.eta`
  escritas a mano + fuente del CLI).
- **Herramientas**: mocha entra como TERCER runner de tests (junto a jest y `node --test`). ESM puro
  conviviendo con el resto. `@aurorajs.dev/catalyst-cli` pasa a ser el TERCER paquete publicable.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`; lógica de negocio de ningún BC; las
  consolidaciones de las fases 1 y 2.
