---
id: T-414
title: Separar BC de framework y de solución en la distribución del CLI
status: Done
assignee: []
created_date: '2026-11-16T22:55:00Z'
updated_date: '2026-11-22T14:25:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
priority: medium
type: spike
ordinal: 152000.5
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: todos los paquetes (framework y solución) se publican dentro de `@aurorajs.dev/catalyst-cli`, que es público en npm. El código de cada cliente queda publicado, y un cambio en una solución solo llega a su proyecto con un release del CLI.

Evidencia: 2026-11-16, al actualizar tradichem-production-planning a 3.1.2 faltaban los cambios de production-planning del 13 al 16 de noviembre. 2026-11-17: el tarball de 3.1.4 contiene 803 ficheros de production-planning (Tradichem) y 1538 de business-partner-portal (IAG7); `npm access get status` responde `public`.

Decisiones del responsable (2026-11-17):
- catalyst solo mantiene vivos el harness, el monorepo y los módulos de framework.
- El CLI (o la distribución privada) solo lleva el monorepo (`catalyst new`), el harness y los módulos de framework.
- Una solución vive en su propio repositorio desde el primer día (`catalyst new`). No hay fase inicial dentro de catalyst.
- Ciclo de vida de una solución: su repositorio recibe las versiones del monorepo y de los módulos de framework con `catalyst upgrade` (rama `aurora/scaffold`), y el equipo adapta el módulo de solución en cada actualización. Medido con Tradichem el 2026-11-17 (3.1.2 → 3.1.4).
- Descartado: actualización automática sin CI/CD (los conflictos del merge y las migraciones de datos necesitan a una persona). Descartado: islas de soluciones (reproducen el monorepo de clientes a menor escala).
- Cada repositorio de solución tiene su propio backlog y su propio daemon del dispatcher. Medido: el scaffold ya trae `scripts/backlog/` y `.backlog/` (Tradichem tiene `backlog:dispatch`), pero el agente de launchd `dev.aurora.backlog-dispatch` tiene una etiqueta fija y `WorkingDirectory` = catalyst, así que un segundo proyecto en la misma máquina lo sobrescribe.

Plataforma de instalaciones (previsión: unas 10 instalaciones en 12 meses):
- Inventario de versiones de todas las instalaciones, con registro manual para las instalaciones offline. Fuentes medidas: `/api/health` devuelve `version`; `aurora.lock.yaml` guarda `cliVersion` y los paquetes.
- Salud del sistema y copias de seguridad, solo para instalaciones online. Ya existe `catalyst backup list|run|restore` (Coolify); evaluar qué aporta Coolify antes de construir.
- Fase 1 propuesta: registro YAML en un repositorio privado + script que cruza `/api/health` y `aurora.lock.yaml`.

Despliegue offline (fábricas con red interna sin internet): el `upgrade` y el merge ocurren en la oficina; a la fábrica solo llegan las imágenes (`docker save` → medio físico → `docker load`). Sin medir: si las migraciones se aplican al arrancar el backend o en un paso del pipeline, y si el backend llama a alguna dirección externa al arrancar.

Hecho cuando: hay una decisión de diseño cerrada vía /openspec-explore.

Test command: pnpm --dir packages/cli test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Criterio escrito para clasificar un BC como framework o solución, con la clasificación de los paquetes de blueprint/packages decidida por el responsable
- [x] #2 production-planning y business-partner-portal fuera de blueprint/packages, de packages/cli/src/templates y del tarball publicado (verificado con npm pack --dry-run), con su código ya en el repositorio de cada cliente
- [x] #3 Ciclo de vida documentado: alta de una solución con catalyst new en su repositorio, actualización con catalyst upgrade y adaptación del módulo de solución
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Clasificación de BC decidida por el responsable (2026-11-17):
- monorepo
- harness
- BC de framework: iam, o-auth, tools, automation, common, reporting, dashboard, hub, fiscal, storage-account, queue-manager, sap-integration
- BC de solución de framework: solución distribuible (hoy business-partner-portal). De momento va en el CLI y se desarrolla en catalyst.
- BC de solución de cliente: production-planning (Tradichem), iag7, lacrem. Repositorio propio; su desarrollo está fuera de catalyst.

Pendiente (se decide más adelante): cómo se distribuye una solución de framework. Hoy un paquete no tiene versión propia (versión = cliVersion) y viaja dentro del tarball público del CLI. Opciones: A) paquete npm privado por solución; B) repositorio git por solución (catalyst add --from <repo>#<tag>); C) CLI privado completo. A y B exigen que el paquete tenga versión y fuente propias en aurora.lock.yaml (cambio de contrato del manifiesto). Sin medir: paquetes privados en la organización de npm o GitHub Packages; instalación sin internet.

Efecto en el criterio 2: production-planning sale del CLI; business-partner-portal sigue en él hasta que se decida su distribución.

Alcance reducido el 2026-11-19 a la distribución del CLI (criterios 1-3). Criterio 4 -> T-415 #9; criterios 5 y 6 -> T-423; criterio 7 -> T-424. Milestone m-33.

Tarea 1.1 (2026-11-20): diff -rq de todas las rutas del manifiesto production-planning entre catalyst y Tradichem. Código idéntico (back, front, procedimientos, migración 0003, tests, i18n de navegación). Solo en catalyst: los diez blueprint/production-planning/*.module.yaml y .locks/ (back y front). Diferentes: business-rules/{equipment,production-order-header,production-order-position,production-order-position-event}.md. Tarea 1.2: PR https://github.com/syscover/tradichem-pp-aurora/pull/11 (rama chore/port-production-planning-yaml); segundo diff -rq de blueprint/production-planning sin diferencias. br:validate en Tradichem: 1 aviso, BR-PROD-EVENT-004 cita la migración 20261008065726_repair-production-event-end-at-offset, que solo existe en catalyst. El grupo 8 espera al merge.

Tarea 10.1 (2026-11-21): pnpm --dir packages/cli build (exit 0); desde packages/cli, npm pack --dry-run --ignore-scripts --json: 6928 rutas, 0 con production-planning, 0 con business-partner-portal. Tarea 10.2: CLI 5233 passing / 0 failing (mocha sin la línea require de .mocharc.json: pnpm --dir packages/cli test da ERR_REQUIRE_ESM en Node 26, fallo previo a este cambio); test:packager 502/502; test:release-helpers 54/54; publish.mjs + git status --porcelain vacío. Front: nav-user.spec.ts:83 TS7053 no compila; fichero y dependencias idénticos a origin/main, fallo previo.

Tarea 10.3 (2026-11-21): verificador de solo lectura en contexto nuevo, 9 deltas de specs. Todo implementado salvo el ensamblado del portal con --from, sin evidencia. Cerrado con una prueba local: CLI 3.1.4 desde su propio npm pack; repositorio bare file:// con el árbol de publishPackage y tag 3.1.4; catalyst new + add identity, queue-manager, common, storage-account, automation, fiscal, sap-integration + add business-partner-portal --from: 34 pasos (add, build back, carga del grafo, build front) en verde, sin edición a mano. db:generate init, arranque sin error de bootstrap (BD desechable t414_e2e, Redis propio en 6380), registro de colas de queue-manager con 9 colas (sap-pull, sap-sync + 7 business-partner-portal-*). Limpieza hecha; worktree sin cambios. Pruebas débiles señaladas por el verificador -> jueces de 10.4.

Tarea 10.4 (2026-11-22): judgment-day con dos jueces ciegos. Ronda 1: 4 WARNING reales verificados (tag en el error del árbol, --from con otra URL ignorado, mensaje de upgrade/generate sin remedio, filtro del release sin prueba), 1 refutado midiendo. Corregidos en b67bd899c; re-juicio limpio. /code-review high: 1 importante (import estático de release-helpers -> lodash-es rompe release:core-*) + 3 nits verificados (migración purge-production-planning, orden de asserts antes del fetch en upgrade, comentario del hook); corregidos en dc6196cdc, c5865dace, 5ee394077, 2462e5cbd, 21f8f2531; dos jueces de ámbito: sin hallazgos graves. Decisión del responsable: el CI vuelve a construir business-partner-portal desde un repositorio file:// local (0f3b089c0; spec scaffold-build-verification y design.md actualizados; actionlint limpio). JUDGMENT: APPROVED.

Evidencia de los criterios (2026-11-22): #1 criterio de clasificación escrito en design.md y en packages/cli/README.md (# Package kinds and solutions); campo kind obligatorio en cada blueprint/packages/*.yaml (package-manifest.ts, regla 'ningún framework requiere una solución'). #2 npm pack --dry-run --ignore-scripts: 0 rutas de production-planning y 0 de business-partner-portal en 6928; ninguno en packages/cli/src/templates; production-planning fuera de blueprint/packages y su código en Tradichem (PR syscover/tradichem-pp-aurora#11, fusionada); business-partner-portal conserva su manifiesto en blueprint/packages con kind: framework-solution por la decisión D9 (catalyst es su propietario y lo publica en git@github.com:aurorajs-ai/business-partner-portal.git). #3 ciclo de vida y migraciones de un solo uso en packages/cli/README.md (Package kinds and solutions; Leave a package the CLI no longer ships; Install a framework solution from its repository).

## Registro de ejecución

- **Modo:** supervisada — tier complex con decisiones de diseño del responsable (clasificación, D9, repositorio, CI)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #757

Corrección (2026-11-22): el ERR_REQUIRE_ESM de pnpm --dir packages/cli test NO era un fallo previo de Node 26. Era un error de tipos (TS2741, falta kind) en test/generator/domain/package-install-plan.test.ts: ts-node/esm rechaza el import y mocha muestra el error de su fallback a require. La configuración alternativa de mocha (sin require) no lo detectó. Corregido en c1249344d; pnpm cli:test (comando del CI) 5236/0; tsc de src+test sin errores. El fallo de Scaffold build check fue un 404 transitorio de npm (@inquirer/ansi@2.1.1 publicado 2 minutos antes).

Archivo (2026-11-22): cambio archivado en openspec/changes/archive/2026-11-22-separate-framework-and-solution-distribution/; specs sincronizadas (validate 221/221). business-rules:promote: sin cambios (la propuesta no deroga, extiende ni crea reglas; las 25 BR-PROD-* salen con su BC y siguen activas en Tradichem).

Documentación técnica (2026-11-22): actualizada con catalyst-docs-from-spec (modo A) — avvale/aurora-catalyst-docs#12 (installable-packages, install-and-upgrade-packages, package-manifest; en+es). Pendiente fuera de la PR: reference/cli-commands/add mostrará --from tras la próxima release del CLI y pnpm sync.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-20T23:46:00Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-414/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-11-22T07:40:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-22T08:14:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-414 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-11-22T14:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
