## Context

`aurora-core-front` (`@aurorajs.dev/core-front@2.0.0`) es hoy un repo hermano consumido por
`frontend/` vía `link:../../aurora-core-front/dist`. A diferencia de `core-back` — donde la raíz
del repo ERA el paquete publicable (`main`/`files` apuntando a `./dist/index.js` dentro del mismo
`package.json`) — en `core-front` la raíz es un proyecto de build (`ng-packagr`) sin
`main`/`module`/`exports` propios; el paquete publicable real es el `dist/` que genera, con su
propio `package.json` (Angular Package Format: `module`, `exports`, `typings`). Esta asimetría es
la razón de que `workspace:*` tal cual (como se usó para `core-back`) no sea trasladable sin más:
el `package.json` de un hipotético `packages/core-front/` no resolvería ningún entrypoint.

Verificado con `npm pack --dry-run` real durante el explore (corregido en Judgment Day Ronda 3, ver
nota más abajo): un `npm publish`/`npm pack` ingenuo desde la raíz del repo standalone no incluye
`dist/` (gitignored, sin `.npmignore` ni `files` que lo rescate) pero sí incluye el repo de
desarrollo casi completo (`CLAUDE.md`, `.claude/`, `Makefile`, `src/`). **Esto NO es lo que el
flujo de publish real hacía**: el `scripts/deployments/publish.sh` que este change elimina corría
`npm publish dist/` — publicaba de verdad desde el subdirectorio ya construido, y el tarball
publicado en npm (verificado extrayendo `@aurorajs.dev/core-front@1.1.0` real) es limpio: 5
ficheros, sin `src/` ni `.claude/`. La fuga nunca ocurrió en producción; era un riesgo latente en
la raíz del repo (cualquiera que corriera `npm publish` a mano sin el script se lo habría
encontrado), no un defecto ya materializado. El valor real de este change en este punto es
reemplazar un script bash a medida —que acertaba por construcción manual, no por diseño— por
`publishConfig.directory`, un mecanismo declarativo que además habilita el symlink en desarrollo
que el script nunca ofreció.

## Goals / Non-Goals

**Goals:**
- Una sola copia física de cada dependencia compartida entre `frontend/` y `core-front`
  (`@angular/core`, `@angular/common`, `@angular/compiler`), verificable por un check commiteado.
- El artefacto npm publicado conserva su forma real (`ng-packagr` → Angular Package Format) y dejar
  de incluir ficheros de desarrollo.
- Publicación de `core-front` y `core-back` con la misma herramienta y sin duplicar lógica de
  release que ya tiene un segundo caso real que generalizar.

**Non-Goals:**
- Migrar `core-front` a una librería real del workspace Angular (`projects/` + `paths` de
  tsconfig). Es el camino idiomático a largo plazo, pero es el cambio más profundo posible y la
  fase 1 ya pidió no mezclar migración obligatoria con mejora ergonómica. Queda como incremento
  futuro opcional, no en alcance.
- Arreglar que el `prepare` de un paquete publicable corra en cada `pnpm install` del monorepo
  (deuda ya aceptada conscientemente para `core-back`; `core-front` hereda la misma forma con
  `ng-packagr` en vez de `tsc`). Se documenta, no se resuelve aquí.
- Cualquier cambio de comportamiento en tiempo de ejecución de `core-front` o `frontend/`.

## Decisions

### D1 — `publishConfig.directory: "dist"` en vez de campos de entrypoint manuales en la raíz

Verificado contra la documentación oficial de pnpm (`pnpm.io/package_json`): `publishConfig.directory`
customiza la subcarpeta publicada, y con `linkDirectory` en su valor por defecto (`true`), el
paquete se symlinkea desde esa carpeta durante desarrollo local — no solo al publicar. Esto
resuelve el mismo problema que resolvió D1 de `core-back` (consumir el `dist` construido vía
`workspace:*`), sin necesitar que `packages/core-front/package.json` duplique a mano los campos
`module`/`exports`/`typings` que `ng-packagr` ya genera correctamente dentro de `dist/package.json`.

Alternativas descartadas:
- **Declarar `packages/core-front/dist` como paquete del workspace** (opción 3 del PRD original):
  funciona, pero convierte un directorio generado y gitignorado en miembro del workspace. Queda
  obsoleta frente a `publishConfig.directory`, que logra el mismo symlink sin ensuciar
  `pnpm-workspace.yaml`.
- **Hand-mirror de `main`/`module`/`exports` en la raíz**, como hace `core-back`: viable en teoría,
  pero el Angular Package Format que emite `ng-packagr` (bundles `fesm2022`, exports condicionales)
  es más frágil de mantener sincronizado a mano que el `main: "./dist/index.js"` simple de
  `core-back`. `publishConfig.directory` delega esa responsabilidad al propio `ng-packagr`.

### D2 — `pnpm publish` para `core-front` Y para `core-back` (modifica el precedente)

`publishConfig.directory` es una extensión que solo pnpm interpreta — verificado contra el código
fuente de `npm/cli` (`lib/commands/publish.js`): `publishConfig` se aplana a opciones conocidas
(`tag`, `access`, `registry`, `provenance`, …), y una clave desconocida como `directory` solo genera
un warning, sin redirigir nada. Si `release-core-front.ts` publicara con `npm publish` (como hace
hoy `release-core-back.ts`), `publishConfig.directory` se ignoraría en silencio y volvería a
publicarse desde la raíz del paquete — reproduciendo el mismo bug de empaquetado que motiva este
change.

El rodeo de `core-back` (`npm, no pnpm: es el que pide el OTP por stdin`, `release-core-back.ts:205`)
respondía a una limitación real, pero de una versión de pnpm que ya no es la que este repo ejecuta:
el `packageManager` de la RAÍZ del monorepo es `pnpm@11.14.0` (el `10.32.1` de
`frontend/package.json` es un pin residual de cuando `frontend` era standalone, sin efecto real).
La documentación de pnpm confirma que desde la v11 `pnpm publish` es una implementación nativa
(ya no delega en el CLI de npm) y soporta OTP vía prompt interactivo, QR, `--otp` o
`PNPM_CONFIG_OTP`. Por tanto se modifica también `release-core-back.ts` para usar `pnpm publish`
— no por estética, por evidencia de que la limitación que motivó `npm` ya no existe en esta versión.

Riesgo aceptado: esto no se ha probado en un publish real todavía (ver Riesgos). Se valida con
`--dry-run` antes de tocar el flujo de producción de `core-back`.

### D3 — Extraer helper compartido de release, ahora que hay un segundo caso real

El propio comentario de `release-core-back.ts:6-8` lo anticipaba: *"Un fichero por paquete
publicable, para que el nombre diga qué publica. Cuando llegue core-front (fase 2), lo que se
comparta se extrae entonces — hoy no hay segundo caso que generalizar."* Ese momento es este change.

**Decisión**: extraer a `scripts/release-helpers.ts` la lógica pura y con efectos que es idéntica
entre ambos paquetes — `assertPublishablePackage`, `assertCleanWorkingTree`, `askBumpType`,
`parseBumpSelection`, `tagNameFor`, `run`, y una función de orquestación
`releasePackage({ repoRoot, slug, packageDir })` que ejecuta la secuencia completa (build → test →
bump → commit → tag → `pnpm publish` → push). `release-core-back.ts` y `release-core-front.ts`
quedan como entry points finos: resuelven `packageDir` para su paquete y llaman a
`releasePackage(...)`. El test puro (`release-helpers.test.ts`) sustituye a
`release-core-back.test.ts`; cada entry point conserva su propio nombre para que
`pnpm release:core-back` / `pnpm release:core-front` sigan siendo comandos legibles y
descubribles — el patrón "un fichero por paquete" se mantiene a nivel de comando, no de lógica.

Alternativa descartada: mantener la duplicación completa en dos ficheros de ~200 líneas cada uno.
Rechazada porque el propio código ya declaró el criterio para generalizar (un segundo caso real) y
ese criterio se cumple hoy — mantener la duplicación after the fact sería ignorar la propia
convención de YAGNI del proyecto ("generalizar en el segundo caso, no antes ni después").

### D4 — El hueco de `@angular/core` en `peerDependencies` entra en alcance

`core-front` usa `@angular/core` de verdad (`enum-order.pipe.ts` importa `Pipe`/`PipeTransform`)
pero no lo declara como peer — solo `@angular/common` y `@angular/compiler`. A diferencia de la
deuda del `prepare` (heredada, consciente, fuera de alcance), este hueco sí entra: sin él,
`scripts/check-peer-singleton.ts` generalizado no tendría ningún peer de `@angular/core` que
resolver para `core-front`, y no detectaría la duplicación real que es la motivación central de
todo este change. Se añade con el mismo rango que los peers existentes (`>=22.0.0`), consistente
con lo que `frontend/package.json` ya satisface.

### D5 — Generalización de guardas existentes, sin reinventarlas

- `scripts/check-peer-singleton.ts`: pasa de leer un único `packages/core-back/package.json` a
  iterar una lista de paquetes publicables del workspace (`packages/*/package.json` con
  `private !== true`), agregando el resultado por paquete. Sigue fallando solo en DUPLICATED.
- `scripts/framework-boundary.test.ts`: se añade el caso `core-front → frontend/src/app/`, mismo
  mecanismo (ESLint como proceso hijo, fixture real, `no-restricted-imports`).
- `scripts/bump-version.ts` (`assertProductPackagesOnly`): no requiere cambios — ya discrimina por
  `private: true`, y `packages/core-front` no lo es, igual que `packages/core-back`.
- `scripts/packager/monorepo.test.mjs`: se añaden asserts equivalentes a los de `core-back` para lo
  que `core-front` pudiera introducir en la raíz del monorepo (scripts `core-front:*`, entradas de
  `pnpm-workspace.yaml`, etc.) — el packager sigue siendo punto ciego estructural si no se cubre
  cada paquete nuevo explícitamente.

## Risks / Trade-offs

- **`core-front` está en `2.0.0` localmente pero nunca se ha publicado por encima de `1.1.0`**
  (descubierto en Judgment Day, no en el diseño original; corregido dos veces durante la revisión —
  ver `tasks.md` 6.2 para la versión final verificada) → `frontend/src/@aurora/query-dsl/index.ts`
  reexporta de verdad el Query DSL desde `@aurorajs.dev/core-front`, y el packager de la plantilla
  del CLI lo copia verbatim mientras fija la dependencia a un rango que resuelve `1.1.0` — versión
  publicada que no exporta esos símbolos. Esta combinación ya existía exactamente así ANTES de este
  change (no es una regresión), así que no es una fuga inerte sino un bug preexistente en
  `aurora-catalyst-cli` que este change no causa ni resuelve. Mitigación: documentado en `tasks.md`
  (6.2) como trabajo pendiente explícito contra ese repo — requiere publicar una `2.x` real o que
  el packager excluya/sustituya ese fichero, ninguna de las dos autorizada en este change.
- **`publishConfig.directory` + `pnpm publish` no se ha probado en un publish real** → Mitigación:
  tarea explícita de `pnpm publish --dry-run` desde `packages/core-front/` tras montar el subtree,
  antes de dar el mecanismo por bueno en `tasks.md`.
- **Modificar `release-core-back.ts` toca el flujo de release de un paquete que ya tiene versiones
  publicadas y consumidores reales** → Mitigación: `pnpm publish --dry-run` también para
  `core-back` antes de tocar el script de producción; el cambio es una sola línea de herramienta
  (`npm` → `pnpm`), no de lógica de negocio del release.
- **Historia del subtree no aparece en `git log -- packages/core-front`** (mismo comportamiento que
  `core-back`, por reescrituras previas de rutas `src/*` en el repo origen) → Mitigación: verificar
  con `git merge-base --is-ancestor <commit-viejo> HEAD`; documentar en el `CLAUDE.md` del paquete
  cómo consultar la historia real.
- **Mezcla de lockfiles en el repo origen** (`package-lock.json` de npm y `pnpm-lock.yaml`
  conviven hoy) → Mitigación: ambos se eliminan en la misma tanda que el `pnpm-workspace.yaml`
  anidado; verificar que ninguno sobrevive al subtree add.
- **Extraer `release-helpers.ts` (D3) es un refactor sobre un script de producción que funciona
  hoy** → Mitigación: el test puro se mueve junto con la lógica (mismo comportamiento, mismos
  casos), y se corre antes de sustituir `release-core-back.ts`.

## Migration Plan

1. `git subtree add --prefix=packages/core-front <ruta-local-o-remota> main` (sin `--squash`).
2. Limpieza mecánica: eliminar `pnpm-workspace.yaml` anidado, `pnpm-lock.yaml`, `package-lock.json`,
   `.husky/`, `commitlint.config.js`, `Makefile`, `scripts/deployments/publish.sh`, `.claude/`.
   Verificar que no hay `packageManager` pinneado en el `package.json` del paquete (rompió el
   install en `core-back`).
3. Reescribir `packages/core-front/CLAUDE.md` (build real es `ng-packagr`, no `tsup`; aclarar que
   rige solo para quien trabaje dentro del paquete en el monorepo).
4. Añadir `@angular/core` a `peerDependencies` de `packages/core-front/package.json`; añadir
   `publishConfig: { directory: "dist" }`.
5. `frontend/package.json`: `"@aurorajs.dev/core-front": "workspace:*"`.
6. `pnpm install`; verificar el symlink real hacia `packages/core-front/dist`.
7. Extraer `scripts/release-helpers.ts` desde `release-core-back.ts`; migrar su test; reescribir
   `release-core-back.ts` como entry point fino sobre el helper, usando `pnpm publish`.
8. Crear `scripts/release-core-front.ts` como segundo entry point sobre el mismo helper.
9. `pnpm publish --dry-run` desde ambos paquetes; confirmar contenido del tarball resultante.
10. Generalizar `check-peer-singleton.ts`, extender `framework-boundary.test.ts` y
    `packager/monorepo.test.mjs`; añadir el job de CI para `packages/core-front/**`.
11. Corregir la versión en la plantilla del CLI.
12. `pnpm --filter frontend build` y su suite completa; `pnpm --filter backend test` para
    confirmar que la fase 1 no regresa.

## Open Questions

- Ninguna bloqueante. La migración a librería real del workspace Angular (Non-Goal) queda anotada
  como mejora futura, a decidir en un change aparte cuando haya apetito por el refactor más
  profundo.
