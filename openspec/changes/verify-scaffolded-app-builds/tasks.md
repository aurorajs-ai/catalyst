## 0. Preparación del worktree

Runners de este cambio (design D9). TDD obligatorio: el test rojo va antes de la implementación.

- Empaquetador: `pnpm test:packager`; acotado: `node --test <fichero>.test.mjs`.
- Ensamblar a mano para comprobar: `pnpm --dir packages/cli install`, `pnpm cli:build`, y desde un
  directorio fuera del repositorio `node <worktree>/packages/cli/bin/run.js new app`.

- [x] 0.1 `bash scripts/worktree-link.sh`, `pnpm install` y `pnpm --dir packages/cli install`

## 1. Job de CI, primero en rojo (criterio 3, design D1, D2 y D7)

- [x] 1.1 Crear `.github/workflows/scaffold-build-check.yml` con el filtro de rutas de design D7 y una
      cabecera breve: qué garantiza (las unidades de D1 compilan) frente al drift check (el espejo está
      fresco)
- [x] 1.2 Pasos con nombre propio: checkout; pnpm; Node 24 con caché; `pnpm install --frozen-lockfile`;
      `pnpm --dir packages/cli install --frozen-lockfile`; `pnpm cli:build`;
      `node packages/cli/bin/run.js new "$RUNNER_TEMP/app" < /dev/null`
- [x] 1.3 Pasos de verificación en `$RUNNER_TEMP/app`, en este orden: `pnpm --filter aurora-back build`;
      `node -e "await import('./dist/src/app.module.js')"` desde `backend/`;
      `node <repo>/packages/cli/bin/run.js add identity < /dev/null`; `pnpm --filter aurora-back build`;
      `pnpm --filter aurora-front build`. Sin base de datos, sin `secrets`
- [x] 1.4 Subir la rama y dejar enlazada en la tarea la ejecución en rojo (falla en el build del
      backend de `new`): es la evidencia de que el gate falla cuando el andamiaje no compila.
      Evidencia: run https://github.com/avvale/aurora-catalyst/actions/runs/36978042824 sobre `e2b13d6f3`
      (solo el workflow), falla en «Build the backend of catalyst new» con 237 errores

## 2. Funciones del empaquetador que no callan (criterio 5, design D6)

- [x] 2.1 Test rojo en `scripts/packager/lib/code-writer.test.mjs`: cada una de las nueve funciones de
      D6 lanza, con fichero y elemento en el mensaje, cuando el elemento nombrado no está; sustituye los
      tests que hoy fijan el no-op (`is a no-op for spreads not in the list` y equivalentes)
- [x] 2.2 Test rojo: `removeBcEntriesFromNavObject` no lanza si el nombre está en algún array del
      objeto de navegación, y lanza si no está en ninguno
- [x] 2.3 Implementar en `scripts/packager/lib/code-writer.mjs` hasta verde
      (`node --test scripts/packager/lib/code-writer.test.mjs`)
- [x] 2.4 `cleanEnvironments()` de `scripts/packager/frontend/application.mjs`: quitar `msEntraId`
      solo de `environment.ts` y `environment.local.ts`
- [x] 2.5 `node scripts/packager/publish.mjs` termina sin error (ninguna eliminación con nombre cae en
      vacío)

## 3. Limpieza estructural de la aplicación (criterios 1 y 4, design D3)

- [x] 3.1 Test rojo sobre el espejo: en `scripts/packager/backend/application-template-imports.test.mjs`
      borrar `KNOWN_UNRESOLVABLE` y recorrer todo `src/` de la plantilla de la aplicación (no solo los
      ficheros de composición), incluidos los agregadores de `@config/drizzle`; hoy falla
- [x] 3.2 Test rojo en `scripts/packager/lib/` (módulo nuevo con su test al lado, patrón de
      `code-writer.mjs`) para R2 sobre fixtures: poda el import no resoluble y cada miembro de nivel
      superior que lo usa (elemento de array de decorador, spread, propiedad); poda un identificador sin
      declaración ni import en esas posiciones; conserva los imports que resuelven (`@aurora/*`,
      `@nestjs/*`, relativos); conserva las declaraciones de los agregadores aunque queden vacías; lanza
      con fichero e identificador ante un uso en posición de tipo, argumento o cuerpo de función
- [x] 3.3 Test rojo para R3: quita las entradas de `crossBcRelations` que nombran una tabla que ya no
      aporta ningún spread superviviente, y conserva la declaración
- [x] 3.4 Test rojo para R1: la lista de exclusión de la copia se deriva de los directorios de
      `backend/src/@app/` (un BC de fixture nuevo queda fuera de `@bridges/` y `@config/` sin editar
      nada) y siempre excluye `@app/**`, `@api/**` y `@bridges/providers/**`
- [x] 3.5 Implementar R1, R2 y R3 hasta verde y cablearlos en `scripts/packager/backend/application.mjs`:
      `copyApplication()` sin líneas `!src/@bridges/<nombre>`; `cleanAppModule()` y
      `cleanBridgesModule()` sin listas de nombres
- [x] 3.6 Regenerar el espejo (`node scripts/packager/publish.mjs`) y poner verde 3.1; el espejo ya no
      contiene `src/@bridges/production-planning`, `src/@bridges/storage-account`,
      `src/@config/storage-account` ni `src/@config/business-partner-portal`

## 4. Identity compila (criterio 2, design D4 y D5)

- [x] 4.1 Test rojo sobre el espejo en `application-template-imports.test.mjs`: todo especificador de la
      plantilla de la aplicación superpuesta con los árboles `iam`, `o-auth` y `tools` resuelve; tras el
      grupo 3 falla por `iam-operator-account-reader.adapter.ts`
- [x] 4.2 Test rojo en `scripts/packager/lib/`: dado un árbol de paquete de fixture, se descarta el
      fichero que importa de un BC sin publicador en `scripts/packager/backend/`, se poda su nombre de
      los ficheros de composición y barrels, y se registra el fichero descartado; el conjunto de BCs
      distribuidos se descubre por glob, no por lista
- [x] 4.3 Implementar 4.2 hasta verde y aplicarlo en `scripts/packager/backend/iam.mjs` (fichero de
      composición: `src/@api/iam/iam.module.ts`; barrel: `src/@bridges/iam/account/adapters/index.ts`)
- [x] 4.4 Subir el suelo a `'^2.0.1'` en `editPackageJson()` de
      `scripts/packager/frontend/application.mjs`, con el motivo en el comentario (1.x no exporta el
      Query DSL; 2.0.0 no se publicó)
- [x] 4.5 Regenerar el espejo y poner verde 4.1

## 5. Aviso de release (criterio 6, design D8)

- [x] 5.1 Eliminar el bloque `⚠️ NO PUBLICAR TODAVÍA` de la cabecera de `scripts/release-cli.ts`
- [x] 5.2 `pnpm test:release-helpers` en verde

## 6. Documentación de estado presente

- [x] 6.1 Sección `## CI/CD` de `packages/cli/CLAUDE.md`: añadir el workflow nuevo y qué comprueba

## 7. Espejo y push

- [x] 7.1 Antes de cada push que toque `scripts/packager/`, `backend/` o `frontend/`: `node scripts/packager/publish.mjs`,
      revisar `git status packages/cli/src/templates` y commitear el espejo con el cambio que lo provoca.
      Evidencia: `publish.mjs` antes de cada push, sin deriva en `packages/cli/src/templates`
- [x] 7.2 `pnpm test:packager` y `pnpm cli:test` en verde; prettier y `pnpm hr:lint-barrels` sobre el diff

## 8. Verificación por criterio de aceptación (con evidencia en la tarea)

- [x] 8.1 Criterio 1: desde un directorio temporal, `node <worktree>/packages/cli/bin/run.js new app`,
      `pnpm --dir app/backend build` sale 0 y, desde `app/backend`,
      `node -e "await import('./dist/src/app.module.js')"` sale 0
- [x] 8.2 Criterio 2: en ese mismo `app`, `node <worktree>/packages/cli/bin/run.js add identity < /dev/null`;
      `pnpm --dir app/backend build` y `pnpm --dir app/frontend build` salen 0
- [x] 8.3 Criterio 3: enlace a la ejecución en rojo de 1.4 y a la ejecución en verde del mismo workflow
      sobre el último commit del PR. Evidencia: rojo en el run 36978042824 (`e2b13d6f3`); verde en el run
      36978357638 (`4d4cd5686`); el run verde del último commit de la PR queda enlazado en T-176
- [x] 8.4 Criterio 4: `grep -nE "'@(api|app|bridges)/[a-z-]+/" scripts/packager/backend/application.mjs`
      no devuelve ningún especificador de BC, y el test de 3.4 (BC nuevo sin editar el empaquetador)
      está en verde
- [x] 8.5 Criterio 5: `node --test scripts/packager/lib/code-writer.test.mjs` en verde con los tests de
      2.1 y 2.2, y `node scripts/packager/publish.mjs` termina sin error
- [x] 8.6 Criterio 6: `grep -n "NO PUBLICAR" scripts/release-cli.ts` no devuelve nada

## 9. Puertas de calidad (contexto FRESCO, no el implementador)

- [x] 9.1 SPEC CONFORMITY: un verificador de solo lectura recorre cada requirement y escenario de
      `specs/scaffold-build-verification/spec.md` y los clasifica como implementado, parcial o ausente,
      con evidencia (fichero:línea y el test que lo cubre). Lo parcial o ausente vuelve a implementación
      antes de 9.2. Evidencia: los 27 escenarios y los 6 criterios, implementados; ninguno parcial ni ausente
- [x] 9.2 `/security-review` sobre el diff: toca lo que viaja en el paquete `iam`. Corregir lo
      confirmado. Evidencia: sin hallazgos con confianza ≥ 8; el recorte no quita ninguna pieza de
      autenticación ni de autorización
- [x] 9.3 `judgment-day` (dos jueces a ciegas, hallazgos graves verificados por el orquestador, un
      re-juicio acotado) más `/code-review high` (el espejo regenerado vive en `packages/`). Para cada
      test nuevo: ¿fallaría si se rompiera la lógica que cubre? Evidencia: 5 hallazgos verificados y
      corregidos (`231b20556`..`d4a11e236`); re-juicio con un juez: los 5 resueltos, sin defectos nuevos.
      JUDGMENT: APPROVED
