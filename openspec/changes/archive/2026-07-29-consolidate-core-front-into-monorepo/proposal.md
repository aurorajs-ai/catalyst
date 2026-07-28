## Why

`frontend/` consume `@aurorajs.dev/core-front` vía `link:../../aurora-core-front/dist`, un repo
hermano fuera del workspace pnpm. Esto produce dos copias físicas distintas de las dependencias
compartidas (`@angular/core` resuelto desde `frontend/` no es el mismo módulo que resuelve
`core-front`) — el problema central que motiva este change.

Además, el flujo de publish real dependía de un script bash a medida
(`scripts/deployments/publish.sh`, que este change elimina) que acertaba la forma del paquete
publicado por construcción manual (`npm publish dist/`), no por ningún mecanismo declarativo: un
`npm publish` ingenuo desde la raíz del repo (verificado con `npm pack --dry-run` durante el
explore, y corregido tras un hallazgo de Judgment Day que mostró que el script real nunca se
comportaba así) sí habría publicado el repo de desarrollo casi completo — `CLAUDE.md`, `.claude/`,
`Makefile`, `src/` — en vez del artefacto compilado. Ese riesgo era latente en la estructura del
repo standalone, no un defecto ya materializado en el paquete publicado.

Julio 2026 ya resolvió el mismo problema para `aurora-core-back`
(`openspec/changes/archive/2026-07-28-consolidate-core-back-into-monorepo/`), declarando
explícitamente `core-front` fuera de alcance de aquella fase. Esta es esa fase 2.

## What Changes

- Mover `aurora-core-front` a `packages/core-front/` vía `git subtree add` (sin `--squash`),
  preservando su historia.
- `frontend/` pasa a consumir `@aurorajs.dev/core-front` con `workspace:*` en vez de
  `link:../../aurora-core-front/dist`.
- `packages/core-front/package.json` declara `publishConfig.directory: "dist"` — mecanismo nativo
  de pnpm que (a) symlinkea el workspace al `dist` generado por `ng-packagr` durante `pnpm install`
  en desarrollo, y (b) empaqueta desde esa misma carpeta al publicar. Esto reemplaza tanto el
  `link:` actual como la idea inicial de declarar `packages/core-front/dist` como miembro del
  workspace (innecesaria una vez verificado este mecanismo).
- **BREAKING** (solo para el flujo de publicación): `scripts/release-core-front.ts` (nuevo, análogo
  a `release-core-back.ts`) publica con `pnpm publish`, no `npm publish` — `publishConfig.directory`
  es una extensión que únicamente pnpm interpreta.
- **BREAKING** (solo para el flujo de publicación): `scripts/release-core-back.ts` se modifica para
  publicar también con `pnpm publish` en vez de `npm publish`. El rodeo original (`npm, no pnpm:
  es el que pide el OTP por stdin`) respondía a una limitación de pnpm que ya no aplica: el
  `packageManager` real de este repo es `pnpm@11.14.0` (el pin `10.32.1` en `frontend/package.json`
  es residual y sin efecto), y desde la v11 `pnpm publish` es una implementación nativa que soporta
  OTP interactivo, QR o `--otp`/`PNPM_CONFIG_OTP`.
- Corregir el hueco de `@angular/core` ausente en `peerDependencies` de `core-front` (se usa de
  verdad — `enum-order.pipe.ts` importa `Pipe`/`PipeTransform` — pero no se declara).
- Generalizar `scripts/check-peer-singleton.ts` para iterar N paquetes publicables (hoy solo lee
  `packages/core-back/package.json`).
- Extender `scripts/framework-boundary.test.ts` con la regla equivalente para
  `core-front → frontend/src/app/`.
- Extender `scripts/packager/monorepo.test.mjs` con asserts para lo que `core-front` meta en la
  raíz del monorepo (mismo patrón que ya existe para `core-back`).
- Job de CI análogo a `.github/workflows/core-back-tests.yml`, filtrado por
  `packages/core-front/**`.
- Corregir la plantilla del CLI (`aurora-catalyst-cli/.../package.json`), que declara
  `"@aurorajs.dev/core-front": "^1.0.9"` cuando la librería real va por `2.0.0`.
- Eliminar del paquete origen: `pnpm-workspace.yaml` anidado, `pnpm-lock.yaml`, `.husky/`,
  `commitlint.config.js`, `Makefile` + `scripts/deployments/publish.sh`, `.claude/`. Reescribir
  `CLAUDE.md` (el actual describe un build con `tsup` que ya no existe; el real es `ng-packagr`).

## Capabilities

### New Capabilities
- `core-front-workspace-package`: `aurora-core-front` como paquete del workspace pnpm, resuelto
  por `publishConfig.directory` en vez de `link:` externo, con guarda de copia única y frontera
  framework/solución extendidos para cubrirlo.

### Modified Capabilities
Ninguna. El cambio de herramienta de publish en `release-core-back.ts` (`npm` → `pnpm publish`,
ver `design.md` D2) es una decisión de implementación de un script interno — el spec promovido de
`core-back-workspace-package` no codifica qué binario invoca el release, solo que el artefacto
publicado conserva su forma (`main`/`types`/`exports` resolviendo dentro de `dist`) y que las dos
líneas de versión se mantienen separadas. Ninguna de esas dos garantías cambia: se documenta en
`design.md` y se verifica en `tasks.md`, sin delta de spec.

## Business rules affected

None.

## Harness rules applicable

None. Las rutas que este change toca (`packages/core-front/**`, `scripts/**`,
`frontend/package.json`, plantilla del CLI) no coinciden con ningún patrón `byPath` del índice de
harness rules — ninguna regla activa gobierna tooling de build/publish o la raíz del workspace.

## Impact

- **Código**: `packages/core-front/` (nuevo, vía subtree), `frontend/package.json`,
  `scripts/release-core-front.ts` (nuevo), `scripts/release-core-back.ts` (modificado),
  `scripts/check-peer-singleton.ts`, `scripts/framework-boundary.test.ts`,
  `scripts/packager/monorepo.test.mjs`, `scripts/packager/monorepo.mjs`,
  `.github/workflows/core-front-tests.yml` (nuevo), `aurora-catalyst-cli/src/templates/frontend/application/package.json`.
- **Dependencias**: `frontend/` deja de depender de un repo hermano fuera del workspace; una sola
  copia física de `@angular/core`, `@angular/common`, `@angular/compiler` entre `frontend/` y
  `core-front`.
- **Publicación**: dos scripts de release (`release-core-back.ts`, `release-core-front.ts`) ambos
  sobre `pnpm publish`; el paquete publicado de `core-front` deja de incluir ficheros de desarrollo.
- **Sin impacto en**: `backend/` (fase 1 ya consolidada, no debe regresar); lógica de negocio de
  ningún BC.
