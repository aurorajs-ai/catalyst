## 1. Subtree import and cleanup

- [x] 1.1 `git subtree add --prefix=packages/core-front <ruta-local-o-remota-de-aurora-core-front> main` — sin `--squash`.
- [x] 1.2 Verificar con `git merge-base --is-ancestor <commit-viejo-del-origen> HEAD` que la historia real es alcanzable, aunque no aparezca en `git log -- packages/core-front` por las reescrituras previas de `src/*`.
- [x] 1.3 Eliminar `packages/core-front/pnpm-workspace.yaml`, `pnpm-lock.yaml` y `package-lock.json` (el repo origen mezclaba ambos gestores).
- [x] 1.4 Eliminar `.husky/`, `commitlint.config.js`, `Makefile` y `scripts/deployments/publish.sh` (el flujo de release real pasa a `release-core-front.ts`).
- [x] 1.5 Eliminar `.claude/` del paquete (settings y skills sin auditar que sombrearían los de la raíz).
- [x] 1.6 Verificar que no hay `packageManager` pinneado en `packages/core-front/package.json` (rompió el install en `core-back`).
- [x] 1.7 Reescribir `packages/core-front/CLAUDE.md`: el build real es `ng-packagr` (Angular Package Format), no `tsup`; aclarar que estas instrucciones rigen solo para quien trabaje dentro del paquete en el monorepo (framework mode) — nunca llegan a un consumidor real porque `dist/` no las contiene.

## 2. Configuración del paquete

- [x] 2.1 Añadir `@angular/core: ">=22.0.0"` a `peerDependencies` de `packages/core-front/package.json` (se usa de verdad en `enum-order.pipe.ts` pero no estaba declarado).
- [x] 2.2 Añadir `publishConfig: { directory: "dist" }` a `packages/core-front/package.json`.
- [x] 2.3 `pnpm --filter @aurorajs.dev/core-front build` y confirmar que `dist/package.json` sigue generándose con `module`/`exports`/`typings`/`peerDependencies` correctos, ahora incluyendo `@angular/core`. — **AJUSTE DE IMPLEMENTACIÓN**: `ng-packagr` fuerza `importHelpers` para el output de librería; sin `tslib` como `dependencies` (no declarado en el repo origen) el build fallaba con `TS2354` en `enum-order.pipe.ts`. Añadido `tslib: "^2.3.0"` a `dependencies`, mismo rango que ya usa `frontend/package.json`. También se limpió `prepare` (`husky && npm run build` → `pnpm run build`), necesario tras eliminar `.husky/` en el grupo 1 y consistente con la corrección ya aplicada a `core-back`.

## 3. Wiring del workspace

- [x] 3.1 `frontend/package.json`: cambiar `"@aurorajs.dev/core-front": "link:../../aurora-core-front/dist"` por `"workspace:*"`.
- [x] 3.2 `pnpm install` en la raíz; confirmar que `frontend/node_modules/@aurorajs.dev/core-front` es un symlink real hacia `packages/core-front/dist` (no hacia la raíz del paquete).
- [x] 3.3 `pnpm --filter frontend build` y correr su suite completa. — Build verde (con el warning preexistente de budget inicial, ver `project_frontend_prod_build_initial_budget`). La suite tiene fallos PREEXISTENTES no relacionados con este change, verificados en A/B contra el `link:` original (idéntico patrón antes y después): `key-value.columns.spec.ts` (bug real de enmascarado SECRET, 6 tests) y `aurora-graphql-error.handler.spec.ts` (2 tests, FLAKY — falla ~2 de cada 3 corridas incluso en baseline, aislamiento de mocks `vi.hoisted`). Ninguno menciona `core-front`. Fuera de alcance de este change.
- [x] 3.4 `pnpm --filter backend test` para confirmar que la consolidación de la fase 1 (core-back) no regresa. — 2453/2455 verdes. Los 2 fallos (`tools-update-custom-field-group-by-id.handler.spec.ts`, `tools-update-custom-field-definition-by-id.handler.spec.ts`) son PREEXISTENTES y no relacionados: ningún fichero de este change toca `backend/src/@app/tools/**`, `backend/package.json` ni `packages/core-back/**`; el histórico de esos tests (`52231367`, `269d43de`) es anterior a esta rama. Fuera de alcance.

## 4. Herramienta de release compartida (test-first)

- [x] 4.1 Escribir test que falla: la orquestación de release debe invocar `pnpm publish`, no `npm publish` (hoy `release-core-back.ts` usa `npm publish`). — `scripts/release-helpers.test.ts` creado contra un módulo `release-helpers.ts` inexistente (RED: `MODULE_NOT_FOUND`), con `releasePackage` inyectando `run`/`askBumpType` para no tocar git/pnpm/npm reales.
- [x] 4.2 Extraer `scripts/release-helpers.ts`: mover `assertPublishablePackage`, `assertCleanWorkingTree`, `parseBumpSelection`, `askBumpType`, `tagNameFor`, `run` y una nueva función de orquestación `releasePackage({ repoRoot, slug, packageDir, run, askBumpType })` que ejecuta build → test → bump → commit → tag → `pnpm publish` → push. Migrados los tests existentes de `release-core-back.test.ts` (borrado) a `release-helpers.test.ts`. 21/21 verdes.
- [x] 4.3 Reescribir `release-core-back.ts` como entry point fino: resuelve `packageDir = packages/core-back` y llama a `releasePackage(...)`.
- [x] 4.4 Crear `release-core-front.ts` como segundo entry point fino: resuelve `packageDir = packages/core-front` y llama a la misma `releasePackage(...)`.
- [x] 4.5 `pnpm release:core-front -- --dry-run` (o el flag equivalente de `pnpm publish --dry-run`) y confirmar que el tarball reportado contiene únicamente el contenido de `dist/` — ni `CLAUDE.md`, ni `.claude/`, ni `src/`.
- [x] 4.6 Repetir el dry-run para `core-back` tras el cambio de herramienta, confirmando que el tarball sigue conteniendo solo `dist` — es el flujo de release de un paquete ya publicado, se valida antes de tocar el script real de producción.

## 5. Guardas generalizadas (test-first)

- [x] 5.1 Escribir test que falla: `check-peer-singleton.ts` debe iterar `packages/*/package.json` con `private !== true` (hoy solo lee `packages/core-back/package.json` a mano) y reportar `@angular/core` como peer de `core-front`. — RED confirmado: `publishablePackages`/`checkPeerSingletonForPackage` no existían y `declaredPeers`/`resolutionSides` tenían otra firma.
- [x] 5.2 Generalizar `check-peer-singleton.ts` para satisfacer el test de 5.1, agregando el resultado por paquete y fallando solo si hay algún DUPLICATED en cualquiera de ellos. — 29/29 verdes. `core-back`: 15 SHARED · 0 DUPLICATED · 5 NOT-RESOLVABLE (sin cambios). `core-front`: 3 SHARED · 0 DUPLICATED · 0 NOT-RESOLVABLE, incluyendo `@angular/core`.
- [x] 5.3 Escribir test que falla: un import desde `packages/core-front/src/` hacia `frontend/src/app/` debe ser rechazado por la regla de frontera. — RED confirmado: `core-front` no tenía `eslint.config.mjs` (ESLint fallaba con "couldn't find an eslint.config file").
- [x] 5.4 Extender `scripts/framework-boundary.test.ts` / el `eslint.config.mjs` de `core-front` para satisfacer el test de 5.3, mismo mecanismo que ya usa `core-back` (ESLint como proceso hijo, fixture real). — **AJUSTE DE IMPLEMENTACIÓN**: `core-front` no tenía ningún `eslint.config.mjs` previo (a diferencia de `core-back`); se creó uno nuevo (mismo patrón: `no-restricted-imports` + `recommendedTypeChecked`, sin caso de alias porque `frontend/` no declara un alias equivalente a `@app/*`). Requirió añadir `@eslint/js` como devDependency (no estaba declarado). 9/9 verdes (5 core-back + 4 core-front).
- [x] 5.5 Escribir test que falla: la plantilla del CLI generada por el packager no debe contener ninguna referencia a `packages/core-front`, sus scripts `core-front:*`, ni sus comandos de guarda. — RED confirmado: `release:core-back` sobrevivía en el emitido (gap PREEXISTENTE, ver 5.6).
- [x] 5.6 Extender `scripts/packager/monorepo.mjs` (`editPackageJson`/`editPnpmWorkspace`) para satisfacer el test de 5.5, análogo a como ya se filtra `core-back`. — **HALLAZGO DURANTE APPLY**: `release:core-back`/`test:release-core-back` YA se filtraban en la premisa del design.md, pero NO estaban en el delete-list real de `editPackageJson` — el template shippeado en `aurora-catalyst-cli` simplemente no se había regenerado desde que esos scripts se añadieron al root `package.json`. Corregido junto con los nuevos `release:core-front`/`test:release-helpers`, mismo delete-list. 9/9 verdes en este fichero, 33/33 en `pnpm test:packager`.
- [x] 5.7 Confirmar (sin cambios esperados) que `scripts/bump-version.ts` (`assertProductPackagesOnly`) ya cubre `packages/core-front` por ser `private !== true`, igual que `core-back`. — Confirmado, `pnpm test:bump-version` 36/36 verdes sin tocar el fichero.

## 6. CI y plantilla del CLI

- [x] 6.1 Crear `.github/workflows/core-front-tests.yml`, análogo a `core-back-tests.yml`, filtrado por `packages/core-front/**` y los ficheros de guarda relevantes.
- [x] 6.2 Corregir `aurora-catalyst-cli/src/templates/frontend/application/package.json`: `"@aurorajs.dev/core-front"` debe declarar un rango que resuelva la versión realmente publicada (hoy `^1.0.9` nunca resuelve la `2.x`). — Cambiado a `^2.0.0` en el repo `aurora-catalyst-cli` (commit `6fff58c5`), sin `pnpm build` (regla dura de ese repo: "Never build after changes" — `dist/` se regenera aparte).

- [x] 7.1 `pnpm --filter frontend build`, suite de `frontend` y suite de `backend` en verde simultáneamente. — Build verde (warning preexistente de budget). Frontend: 1975-1983/1983 según flakiness preexistente (ver 3.3). Backend: 2453/2455, 2 fallos preexistentes no relacionados (ver 3.4).
- [x] 7.2 `pnpm test:peer-singleton`, `pnpm test:boundary` (o los comandos equivalentes generalizados) en verde para ambos paquetes. — 29/29 y 9/9 verdes. También verificado en la misma pasada: `test:packager` 33/33, `test:release-helpers` 21/21, `test:bump-version` 36/36.
- [ ] 7.3 Revisión final en contexto fresco vía `judgment-day` (dual review adversarial) — change Complex, no lo audita quien implementó. Corregir hallazgos confirmados antes de archivar. — PENDIENTE: requiere invocación del orquestador en contexto fresco (fuera del alcance de este executor, que no debe auto-revisarse).
