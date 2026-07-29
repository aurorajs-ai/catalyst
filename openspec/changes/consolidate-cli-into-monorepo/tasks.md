## 1. Verificación previa (antes de mover nada)

- [x] 1.1 Comprobar que el packager es **determinista**. — **El packager estaba ROTO**: abortaba en toda ejecución por su propia guarda de regresión (dos clean-steps enumeraban por nombre de BC y `gap-finder/workbench`, un módulo anidado, rompía la convención). Corregido en PR aparte contra `main` (`5fce5ad3`..`9875db6a`) rediseñando los clean-steps para apoyarse en la señal `apps/` de los imports. Determinismo verificado DESPUÉS del arreglo: dos ejecuciones limpias producen árboles byte-idénticos. El check de deriva del grupo 6 es viable.
- [x] 1.2 Confirmar que `git worktree list` en `aurora-catalyst-cli` no muestra worktrees activos. — Solo el principal (`main`), no bloquea el subtree.
- [x] 1.3 Traer el arreglo del packager a esta rama (`git merge main`), para que la regeneración del espejo del grupo 4 parta de un packager que funciona.

## 2. Subtree y limpieza

- [ ] 2.1 `git subtree add --prefix=packages/cli /Users/carlos/Projects/aurora/aurora-catalyst-cli main` — sin `--squash`.
- [ ] 2.2 Verificar alcanzabilidad de la historia con `git merge-base --is-ancestor <commit-viejo-del-CLI> HEAD` (no aparecerá en `git log -- packages/cli`, mismo comportamiento que en las fases 1 y 2).
- [ ] 2.3 Eliminar `packages/cli/{Makefile,.mcp.json,pnpm-workspace.yaml,pnpm-lock.yaml}` y `packages/cli/.claude/`.
- [ ] 2.4 Dejar de trackear `packages/cli/tsconfig.tsbuildinfo` y añadirlo al `.gitignore` del paquete.
- [ ] 2.5 Verificar el campo `packageManager` de `packages/cli/package.json` (`pnpm@11.15.1` vs `11.14.0` de la raíz): correr `pnpm install` en la raíz y confirmar que no rompe. En la fase 1 un `packageManager` fijado en un subpaquete rompió el install.
- [ ] 2.6 Confirmar que `packages/cli/package.json` NO tiene script `prepare` y dejarlo así (D5). Correr `pnpm install` y verificar que no dispara build del CLI.
- [ ] 2.7 `pnpm --filter @aurorajs.dev/catalyst-cli test` en verde desde la raíz del monorepo (mocha, ~2.153 tests, ~32 s).

## 3. Repuntar el packager (test-first)

- [ ] 3.1 Escribir test que falla: ningún fichero de `scripts/packager/**` debe contener la cadena `aurora-catalyst-cli` ni una ruta `../`; el destino debe resolver dentro de `packages/cli/src/templates/`.
- [ ] 3.2 Repuntar los 12 destinos de `scripts/packager/**` (`monorepo.mjs`, `backend/*.mjs`, `frontend/*.mjs`, y `lib/copy-to-cli.mjs`) a `packages/cli/src/templates/...`. Confirmar que el test de 3.1 pasa.
- [ ] 3.3 `pnpm test:packager` en verde (las aserciones existentes usan `emitTemplate()` en memoria, no leen el espejo commiteado — no deberían verse afectadas).

## 4. Primera regeneración del espejo (commit aislado)

- [ ] 4.1 Ejecutar `node scripts/packager/publish.mjs` y commitear el resultado **en su propio commit, sin mezclarlo con nada más** — arrastra la deriva acumulada desde 2026-07-14 más las consolidaciones de `core-back` y `core-front`, así que será grande y hay que poder aislarlo en la revisión.
- [ ] 4.2 Revisar por encima el diff en busca de fugas evidentes del monorepo hacia la plantilla (scripts `release:*`, `test:*` de guardas, entradas `packages/*`) que el packager debiera estar filtrando y no filtre. Cualquier hallazgo aquí es un bug del packager, no del espejo.

## 5. Publicación (test-first)

- [ ] 5.1 Escribir test que falla: `prepack` de `packages/cli` debe ejecutar el build (hoy solo hace `oclif manifest && oclif readme --multi`).
- [ ] 5.2 Mover el build a `prepack` en `packages/cli/package.json` para satisfacer 5.1.
- [ ] 5.3 `pnpm pack --dry-run` en `packages/cli` y confirmar que el tarball contiene `dist/templates/codegen/**` Y `dist/templates/{backend,frontend,monorepo}/**`. **Nunca un publish real.**
- [ ] 5.4 Crear `scripts/release-cli.ts` como entry point fino sobre `releasePackage(...)` de `release-helpers.ts`, análogo a `release-core-back.ts`/`release-core-front.ts`. Añadir su script `release:cli` a la raíz.
- [ ] 5.5 Verificar que el tag resultante sería `catalyst-cli-vX.Y.Z` y no `vX.Y.Z` (namespace del producto) — vía `tagNameFor()`, cubierto por `pnpm test:release-helpers`.
- [ ] 5.6 Eliminar `packages/cli/scripts/deployments/publish.sh` y los workflows de release del CLI (`onPushToMain.yml`, `onRelease.yml`). Documentar en el propio `release-cli.ts` que se pierde la publicación automática por CI y por qué (D3).

## 6. CI (test-first donde aplique)

- [ ] 6.1 Workflow de tests del CLI, filtrado por `packages/cli/**`, siguiendo el patrón de `core-back-tests.yml` / `core-front-tests.yml`.
- [ ] 6.2 Workflow de check de deriva del espejo: ejecuta el packager y falla si `git diff --exit-code packages/cli/src/templates/{backend,frontend,monorepo}` no está limpio. Filtrado por `backend/**`, `frontend/**`, `package.json`, `pnpm-workspace.yaml`, `scripts/packager/**`. Modelado sobre `schema-drift-check.yml`.
- [ ] 6.3 Verificar que el check de 6.2 **ignora** `packages/cli/src/templates/codegen/**` — esas plantillas `.eta` son fuente escrita a mano, no salida del packager (D1/spec). Un `.eta` editado a mano NO debe contar como deriva.

## 7. Asunciones de repo externo

- [ ] 7.1 Reescribir `.claude/skills/catalyst-cli/SKILL.md`: hoy declara *"CLI source of truth: `aurora-catalyst-cli/` (the published `@aurorajs.dev/catalyst-cli` package)"* y *"the CLI itself owns its emission templates (`aurora-catalyst-cli/src/templates/`)"*.
- [ ] 7.2 Reescribir la referencia de `.claude/skills/catalyst-langs/SKILL.md` (*"that's `aurora-catalyst-cli`'s job"*).
- [ ] 7.3 Revisar la regla de modo Solución en `CLAUDE.md` (*"never propose `aurora-catalyst-cli` or generator changes"*): su fundamento era que el CLI vivía fuera. Decidir qué la sustituye — probablemente la separación de responsabilidades se mantiene (Solución no toca el generador), pero por razón distinta.
- [ ] 7.4 Barrido `rg --hidden 'aurora-catalyst-cli'` sobre el repo y resolver las referencias restantes que sigan describiendo un repo externo. NO reescribir las de `openspec/changes/archive/**`: son registro histórico y describen correctamente el estado de entonces.
- [ ] 7.5 Si el inventario de skills cambia, invocar `catalyst-update-skill-registry` (regla de sincronización del `CLAUDE.md`).

## 8. Fusión del planning home

- [ ] 8.1 Mover `packages/cli/openspec/specs/*` (13 specs) a `openspec/specs/` y `packages/cli/openspec/changes/archive/*` (59) a `openspec/changes/archive/`. Verificado en el explore: cero colisiones de nombre con las 161 specs existentes — reconfirmar con `comm -12` antes de mover.
- [ ] 8.2 Eliminar `packages/cli/openspec/` y su `config.yaml`.
- [ ] 8.3 `openspec list --json` desde la raíz y confirmar que no hay changes activos huérfanos ni specs duplicadas.

## 9. Verificación final

- [ ] 9.1 En verde simultáneamente: `pnpm --filter @aurorajs.dev/catalyst-cli test`, `pnpm test:packager`, `pnpm test:release-helpers`, `pnpm test:peer-singleton`, `pnpm test:boundary`, `pnpm test:bump-version`.
- [ ] 9.2 `pnpm --filter aurora-front build` y `pnpm --filter aurora-back test` para confirmar que las fases 1 y 2 no regresan (los 2 fallos preexistentes de `tools-update-custom-field-*` son conocidos y ajenos).
- [ ] 9.3 Revisión final en contexto fresco vía `judgment-day` (dual review adversarial) — change Complex, no lo audita quien implementó. Corregir hallazgos confirmados antes de archivar.
