## 1. Guarda estructural del packager (seam testeable primero)

Runner para TODO este grupo: `pnpm test:packager` (`node --test "scripts/packager/**/*.test.mjs"`).
TDD obligatorio: el test rojo va ANTES de la implementación (design D8).

- [ ] 1.1 Test rojo en `scripts/packager/lib/wiring-imports.test.mjs`: dado un árbol de fixture,
      la resolución clasifica cada especificador de un fichero de wiring como resoluble
      (`@aurora/*`, `@nestjs/*`, `@bridges/*` presente, relativos `./app.controller`) o irresoluble
      (`@api/*` con `src/@api/` vacío, `@bridges/<bc>/…` no copiado)
- [ ] 1.2 Implementar `scripts/packager/lib/wiring-imports.mjs` hasta poner 1.1 en verde y exportarlo
      desde `scripts/packager/lib/index.mjs`
- [ ] 1.3 Test rojo de la guarda: con un especificador irresoluble en un fichero de wiring lanza un
      error que nombra fichero + especificador; con el árbol limpio no lanza y registra la
      verificación (análogo de `✓ Verified: no apps references in wiring files`)
- [ ] 1.4 Implementar la guarda en `lib/wiring-imports.mjs` y cablearla al final de
      `scripts/packager/backend/application.mjs`, sobre la lista de ficheros de wiring del backend
      (`src/app.module.ts`, `src/@bridges/bridges.module.ts` y los que hoy limpia el script)
- [ ] 1.5 Verificar que la guarda aborta la publicación entera: `node scripts/packager/publish.mjs`
      sale non-zero cuando `backend/application.mjs` lanza (fail-fast ya existente)

## 2. Clean-steps del backend por señal estructural

- [ ] 2.1 Test rojo: tras los clean-steps sobre un fixture con BCs no copiados, `app.module.ts` y
      `bridges.module.ts` no conservan NINGÚN import irresoluble, y los identificadores retirados
      desaparecen también de `imports` / `exports` / `providers` del decorador
- [ ] 2.2 Test rojo del falso positivo: los imports que SÍ resuelven dentro del árbol publicado
      sobreviven intactos (fija el conjunto que debe sobrevivir, no solo el que debe desaparecer)
- [ ] 2.3 Sustituir la enumeración por nombre de `cleanAppModule()` y `cleanBridgesModule()` en
      `scripts/packager/backend/application.mjs` por la derivación de 1.2 hasta poner 2.1 y 2.2 en verde
- [ ] 2.4 `pnpm test:packager` verde completo (sin regresiones en `code-writer.test.mjs`,
      `monorepo*.test.mjs`, `destinations.test.mjs`, `drift-check-paths.test.mjs`)
- [ ] 2.5 Regenerar el espejo con `node scripts/packager/publish.mjs` y commitear el resultado —
      el drift check exige que packager y espejo viajen juntos
- [ ] 2.6 Comprobar sobre el espejo regenerado que
      `packages/cli/src/templates/backend/application/src/app.module.ts` no importa ningún `@api/*` y
      que `.../src/@bridges/bridges.module.ts` no conserva especificadores ausentes del árbol

## 3. Job de CI que ensambla y construye el scaffold

- [ ] 3.1 Test rojo en `scripts/packager/` que falla si el `paths:` del nuevo workflow deja de cubrir
      alguna ruta que el gate debe observar (mismo patrón que `drift-check-paths.test.mjs`)
- [ ] 3.2 Crear `.github/workflows/scaffold-build-check.yml` con cabecera explicativa al estilo de
      `cli-template-drift-check.yml`: qué cubre, por qué el filtro de rutas, por qué el cron
- [ ] 3.3 Disparos del workflow: `pull_request` con filtro
      (`packages/cli/src/templates/{backend,frontend,monorepo}/**`, `scripts/packager/**`, el propio
      workflow), `schedule` semanal sobre la rama por defecto y `workflow_dispatch`
- [ ] 3.4 Pasos de preparación del CLI: checkout, pnpm, Node 24 con cache, `pnpm install --frozen-lockfile`,
      `pnpm --dir packages/cli install --frozen-lockfile`, `pnpm cli:build`
      (`pnpm --filter` NO alcanza `packages/cli`)
- [ ] 3.5 Paso de ensamblaje: `node packages/cli/bin/run.js new <tmp-app>` fuera del árbol del repo,
      con nombre de paso que distinga un fallo de ensamblaje de un fallo de build
- [ ] 3.6 Paso de build del backend: `pnpm --filter aurora-back build` dentro del scaffold, ANTES del
      frontend (falla barato; es el `tsc` que habría gritado con los imports roto)
- [ ] 3.7 Paso de build del frontend: `pnpm --filter aurora-front build` dentro del scaffold (su
      `prebuild` regenera los tipos GraphQL desde el SDL del backend)
- [ ] 3.8 Verificar el workflow en la rama vía `workflow_dispatch` antes de confiar en él, y
      confirmar que NO requiere base de datos, `.env` descifrado ni `secrets`

## 4. Retirar el aviso de no-publicar del release

- [ ] 4.1 Añadir a `scripts/release-cli.ts` el pre-flight barato (guarda estructural vía
      `pnpm test:packager`) antes del bump de versión, abortando el release si falla
- [ ] 4.2 Eliminar el bloque `⚠️ NO PUBLICAR TODAVÍA` de la cabecera de `scripts/release-cli.ts` y
      dejar en su lugar el puntero al gate de CI como mecanismo vigente
- [ ] 4.3 `pnpm test:release-helpers` verde (el orquestador compartido no cambia de contrato)

## 5. Documentación de estado presente

- [ ] 5.1 Actualizar la sección `## CI/CD` de `packages/cli/CLAUDE.md`: el nuevo workflow, qué
      garantiza (el scaffold construye) frente al drift check (el espejo está fresco), y que el aviso
      manual de no-publicar ya no existe
- [ ] 5.2 Referencia cruzada en la cabecera de `.github/workflows/cli-template-drift-check.yml`:
      frescura ≠ corrección, el gate hermano cubre lo segundo

## 6. Verificación final (contexto FRESCO, no el implementador)

- [ ] 6.1 Ejecutar `judgment-day` (dual review a ciegas) sobre el diff completo del change; el review
      debe juzgar CALIDAD de los tests, no solo su presencia — para cada test nuevo, ¿fallaría si se
      rompiera la lógica que cubre?
- [ ] 6.2 Corregir los hallazgos confirmados y re-juzgar hasta veredicto limpio
