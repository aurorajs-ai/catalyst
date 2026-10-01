## 0. Preparación del worktree

Runners de este cambio (design D9). TDD obligatorio: el test rojo va antes de la implementación.

- Empaquetador: `pnpm test:packager`; acotado: `node --test <fichero>.test.mjs`.
- CLI (no es miembro del workspace): `pnpm --dir packages/cli install` una vez; acotado:
  `OCLIF_TEST_ROOT="$PWD/packages/cli" pnpm --dir packages/cli exec mocha --forbid-only <test>`;
  suite completa: `pnpm cli:test`.
- Ensamblar a mano para comprobar: `pnpm cli:build`, y desde un directorio fuera del repositorio
  `node <worktree>/packages/cli/bin/run.js new app`.

- [ ] 0.1 `bash scripts/worktree-link.sh`, `pnpm install` y `pnpm --dir packages/cli install`

## 1. Job de CI, primero en rojo (criterio 3)

- [ ] 1.1 Crear `.github/workflows/scaffold-build-check.yml` con el filtro de rutas de design D7 y una
      cabecera breve: qué garantiza (las unidades de D1 compilan) frente al drift check (el espejo está
      fresco)
- [ ] 1.2 Pasos con nombre propio: checkout; pnpm; Node 24 con caché; `pnpm install --frozen-lockfile`;
      `pnpm --dir packages/cli install --frozen-lockfile`; `pnpm cli:build`;
      `node packages/cli/bin/run.js new "$RUNNER_TEMP/app"`
- [ ] 1.3 Pasos de verificación en `$RUNNER_TEMP/app`, en este orden: `pnpm --filter aurora-back build`;
      `node -e "await import('./dist/src/app.module.js')"` desde `backend/`;
      `node <repo>/packages/cli/bin/run.js add back identity`;
      `node <repo>/packages/cli/bin/run.js add front identity`; `pnpm --filter aurora-back build`;
      `pnpm --filter aurora-front build`. Sin base de datos, sin `secrets`
- [ ] 1.4 Subir la rama y dejar enlazada en la tarea la ejecución en rojo (falla en el build del
      backend de `new`): es la evidencia de que el gate falla cuando el andamiaje no compila

## 2. Funciones del empaquetador que no callan (criterio 5, design D6)

- [ ] 2.1 Test rojo en `scripts/packager/lib/code-writer.test.mjs`: cada una de las nueve funciones de
      D6 lanza, con fichero y elemento en el mensaje, cuando el elemento nombrado no está; sustituye los
      tests que hoy fijan el no-op (`is a no-op for spreads not in the list` y equivalentes)
- [ ] 2.2 Test rojo: `removeBcEntriesFromNavObject` no lanza si el nombre está en algún array del
      objeto de navegación, y lanza si no está en ninguno
- [ ] 2.3 Implementar en `scripts/packager/lib/code-writer.mjs` hasta verde
      (`node --test scripts/packager/lib/code-writer.test.mjs`)
- [ ] 2.4 `cleanEnvironments()` de `scripts/packager/frontend/application.mjs`: quitar `msEntraId`
      solo de `environment.ts` y `environment.local.ts`
- [ ] 2.5 `node scripts/packager/publish.mjs` termina sin error (ninguna eliminación con nombre cae en
      vacío)

## 3. Limpieza estructural de la aplicación (criterios 1 y 4, design D3)

- [ ] 3.1 Test rojo sobre el espejo: en `scripts/packager/backend/application-template-imports.test.mjs`
      borrar `KNOWN_UNRESOLVABLE` y recorrer todo `src/` de la plantilla de la aplicación (no solo los
      ficheros de composición); hoy falla
- [ ] 3.2 Test rojo en `scripts/packager/lib/` (módulo nuevo con su test al lado, patrón de
      `code-writer.mjs`) para R2 sobre fixtures: poda el import no resoluble y cada miembro de nivel
      superior que lo usa (elemento de array de decorador, spread, propiedad); conserva los imports que
      resuelven (`@aurora/*`, `@nestjs/*`, relativos); conserva las declaraciones de los agregadores
      aunque queden vacías; lanza con fichero e identificador ante un uso en posición de tipo, argumento
      o cuerpo de función
- [ ] 3.3 Test rojo para R3: quita las entradas de `crossBcRelations` que nombran una tabla que ya no
      aporta ningún spread superviviente, y conserva la declaración
- [ ] 3.4 Test rojo para R1: la lista de exclusión de la copia se deriva de los directorios de
      `backend/src/@app/` (un BC de fixture nuevo queda fuera de `@bridges/` y `@config/` sin editar
      nada) y siempre excluye `@app/**`, `@api/**` y `@bridges/providers/**`
- [ ] 3.5 Implementar R1, R2 y R3 hasta verde y cablearlos en `scripts/packager/backend/application.mjs`:
      `copyApplication()` sin líneas `!src/@bridges/<nombre>`; `cleanAppModule()` y
      `cleanBridgesModule()` sin listas de nombres
- [ ] 3.6 Regenerar el espejo (`node scripts/packager/publish.mjs`) y poner verde 3.1

## 4. Identity compila (criterio 2, design D4)

- [ ] 4.1 Test rojo sobre el espejo en `application-template-imports.test.mjs`: todo especificador de la
      plantilla de la aplicación superpuesta con los árboles `iam`, `o-auth` y `tools` resuelve; hoy
      falla (`tools` no existe y el adapter de `production-planning` viaja en `iam`)
- [ ] 4.2 Test rojo en `scripts/packager/lib/`: dado un árbol de paquete de fixture, se descarta el
      fichero que importa de un BC sin publicador en `scripts/packager/backend/`, se poda su nombre de
      los ficheros de composición y barrels, y se registra el fichero descartado; el conjunto de BCs
      distribuidos se descubre por glob, no por lista
- [ ] 4.3 Implementar 4.2 hasta verde y aplicarlo en `scripts/packager/backend/iam.mjs` (fichero de
      composición: `src/@api/iam/iam.module.ts`)
- [ ] 4.4 Crear `scripts/packager/backend/tools.mjs` con la forma de `iam.mjs` (copia `@app/tools`,
      `@api/tools`, `@bridges/tools`, y los tests de aceptación y la colección de Postman si existen)
- [ ] 4.5 Test rojo en `packages/cli/test/generator/packages/back-handler-meta-package.test.ts`: la
      entrada `identity` de `BACK_PACKAGES` declara `members: ['iam', 'o-auth', 'tools']` y expande los
      tres árboles; implementar en `packages/cli/src/generator/domain/config.ts`
- [ ] 4.6 Test rojo en `packages/cli/test/generator/packages/package-helpers.bridges.test.ts`: los
      tokens de `iam` se importan de `@bridges/iam/{bounded-context,client,permission}/index.js` y cada
      especificador que escribe `wireBridgesModule` resuelve contra el árbol del paquete `iam` del espejo
      (sustituye el test que fija `@bridges/iam/index.js`); implementar en
      `packages/cli/src/generator/packages/package-helpers.ts`
- [ ] 4.7 Subir el suelo a `'^2.0.1'` en `editPackageJson()` de
      `scripts/packager/frontend/application.mjs`, con el motivo en el comentario (1.x no exporta el
      Query DSL; 2.0.0 no se publicó)
- [ ] 4.8 Regenerar el espejo y poner verde 4.1

## 5. `catalyst add <scope> [package]` (design D5)

- [ ] 5.1 Test rojo en `packages/cli/test/commands/add/index.test.ts`: con paquete nombrado no se abre
      el menú y se llama al handler con ese `packageFolder`; un paquete desconocido falla antes de
      copiar y lista los válidos del ámbito; sin paquete se abre el menú
- [ ] 5.2 Implementar el argumento opcional en `packages/cli/src/commands/add/index.ts` hasta verde
- [ ] 5.3 `pnpm cli:test` completo en verde

## 6. Aviso de release (criterio 6, design D8)

- [ ] 6.1 Eliminar el bloque `⚠️ NO PUBLICAR TODAVÍA` de la cabecera de `scripts/release-cli.ts`
- [ ] 6.2 `pnpm test:release-helpers` en verde

## 7. Documentación de estado presente

- [ ] 7.1 Sección `## CI/CD` de `packages/cli/CLAUDE.md`: añadir el workflow nuevo y qué comprueba

## 8. Espejo y push

- [ ] 8.1 Antes de cada push que toque `scripts/packager/`, `backend/` o `frontend/`: `node scripts/packager/publish.mjs`,
      revisar `git status packages/cli/src/templates` y commitear el espejo con el cambio que lo provoca
- [ ] 8.2 `pnpm test:packager` y `pnpm cli:test` en verde; prettier y `pnpm hr:lint-barrels` sobre el diff

## 9. Verificación por criterio de aceptación (con evidencia en la tarea)

- [ ] 9.1 Criterio 1: desde un directorio temporal, `node <worktree>/packages/cli/bin/run.js new app`,
      `pnpm --dir app/backend build` sale 0 y, desde `app/backend`,
      `node -e "await import('./dist/src/app.module.js')"` sale 0
- [ ] 9.2 Criterio 2: en ese mismo `app`, `node <worktree>/packages/cli/bin/run.js add back identity` y
      `… add front identity` sin TTY (`< /dev/null`); `pnpm --dir app/backend build` y
      `pnpm --dir app/frontend build` salen 0
- [ ] 9.3 Criterio 3: enlace a la ejecución en rojo de 1.4 y a la ejecución en verde del mismo workflow
      sobre el último commit del PR
- [ ] 9.4 Criterio 4: `grep -nE "'@(api|app|bridges)/[a-z-]+/" scripts/packager/backend/application.mjs`
      no devuelve ningún especificador de BC, y el test de 3.4 (BC nuevo sin editar el empaquetador)
      está en verde
- [ ] 9.5 Criterio 5: `node --test scripts/packager/lib/code-writer.test.mjs` en verde con los tests de
      2.1 y 2.2, y `node scripts/packager/publish.mjs` termina sin error
- [ ] 9.6 Criterio 6: `grep -n "NO PUBLICAR" scripts/release-cli.ts` no devuelve nada

## 10. Puertas de calidad (contexto FRESCO, no el implementador)

- [ ] 10.1 SPEC CONFORMITY: un verificador de solo lectura recorre cada requirement y escenario de
      `specs/scaffold-build-verification/spec.md` y `specs/package-installer-cli/spec.md` y los
      clasifica como implementado, parcial o ausente, con evidencia (fichero:línea y el test que lo
      cubre). Lo parcial o ausente vuelve a implementación antes de 10.2
- [ ] 10.2 `/security-review` sobre el diff: toca el cableado de `bridges.module.ts` que instala identity
      (`CREDENTIAL_VERIFIER`, `ACCOUNT_LOADER`) y lo que viaja en el paquete `iam`. Corregir lo confirmado
- [ ] 10.3 `judgment-day` (dos jueces a ciegas, hallazgos graves verificados por el orquestador, un
      re-juicio acotado) más `/code-review high` (el diff toca `packages/`). Para cada test nuevo: ¿fallaría
      si se rompiera la lógica que cubre?
