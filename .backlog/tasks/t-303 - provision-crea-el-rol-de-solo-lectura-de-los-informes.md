---
id: T-303
title: provision crea el rol de solo lectura de los informes
status: Done
assignee: []
created_date: '2026-10-20 21:59'
updated_date: '2026-10-20 23:16'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
priority: medium
type: feature
ordinal: 174001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto con el paquete reporting no arranca en un entorno de Coolify (NODE_ENV=production) sin un rol de PostgreSQL de solo lectura en REPORTS_DATABASE_USER, y catalyst provision no lo crea: el desarrollador tiene que entrar por túnel SSH y escribir el SQL a mano.

Evidencia: tradichem-pp-aurora, entorno quality, 2026-10-20: el despliegue tras catalyst add reporting quedó parado por falta del rol (ReportPreflightService aborta el arranque). En el CLI, REPORTS_DB solo aparece en el banner de installers/reporting.ts.

Hecho cuando: si el .env.<entorno> declara REPORTS_DATABASE_USER y REPORTS_DATABASE_PASSWORD, provision crea o alinea ese rol de solo lectura en el PostgreSQL del entorno; si no los declara, no hace nada.

Test command: pnpm --dir packages/cli test

Test command backend (renombrado): pnpm --filter aurora-back test src/@aurora/modules/report-engine/

Files to touch:
- packages/cli/src/deploy/domain/reports-role.ts
- packages/cli/src/deploy/adapters/coolify-application.adapter.ts
- packages/cli/src/deploy/factories/adapter.factory.ts
- packages/cli/src/deploy/domain/runtime-config.ts
- packages/cli/src/generator/packages/installers/reporting.ts
- packages/cli/test/deploy/
- packages/cli/README.md
- packages/cli/CLAUDE.md
- packages/cli/aurora.example.yaml
- backend/src/@aurora/modules/report-engine/
- blueprint/reporting/CONTEXT.md
- openspec/specs/backend-drizzle-handwritten-port/spec.md
- packages/cli/test/generator/packages/back-installers-reporting.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con REPORTS_DB_USER y REPORTS_DB_PASSWORD en el .env del entorno, provision crea el rol con LOGIN, CONNECT, USAGE sobre public, SELECT sobre todas las tablas y ALTER DEFAULT PRIVILEGES del rol principal
- [x] #2 Una segunda ejecución no informa cambios cuando el rol ya existe con esa contraseña y esos permisos (idempotente)
- [x] #3 Sin esas dos variables declaradas, provision no ejecuta ningún SQL de roles
- [x] #4 La contraseña viaja solo por la entrada estándar: nunca en argv, en un log, en un resultado ni en un mensaje de error
- [x] #5 El rol creado pasa el preflight del backend: sin INSERT, UPDATE ni DELETE efectivos en ninguna tabla
- [x] #6 El banner de installers/reporting.ts y la documentación del CLI describen que provision crea el rol
- [x] #7 Las variables del pool de informes se llaman REPORTS_DATABASE_USER, REPORTS_DATABASE_PASSWORD, REPORTS_DATABASE_HOST, REPORTS_DATABASE_PORT y REPORTS_DATABASE_SCHEMA en el backend, el CLI, CONTEXT.md y la spec; no queda ninguna REPORTS_DB_ fuera de los archivos archivados
- [x] #8 Si REPORTS_DATABASE_HOST, REPORTS_DATABASE_PORT o REPORTS_DATABASE_SCHEMA apuntan a otro sitio que la conexión principal, provision falla antes de tocar el servidor explicando que el rol se crea a mano en esa otra base de datos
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
Evidencia de los criterios (rama task/T-303, juez ciego: conformidad 8/8; re-juicio: JUDGMENT: APPROVED):
- #1 reports-role.ts (CREATE ROLE LOGIN; CONNECT/USAGE/SELECT/ALTER DEFAULT PRIVILEGES FOR ROLE del rol principal); probado contra postgres:17 en Docker.
- #2 passwordMatches compara el verifier guardado; la segunda ejecución no reenvía nada ni añade items (test del adaptador); en Docker: created → unchanged.
- #3 readReportsRoleDeclaration devuelve undefined sin las dos variables; el adaptador no ejecuta SQL (test).
- #4 el servidor solo recibe un verifier SCRAM calculado en local; tests de argv, stdin, resultado y logger sin la contraseña en claro.
- #5 el rol solo tiene LOGIN + SELECT/CONNECT/USAGE, sin pertenencias; en Docker quedó con SELECT y sin INSERT.
- #6 banner de installers/reporting.ts, README.md y CLAUDE.md del CLI.
- #7 rg REPORTS_DB_ fuera del archivo de OpenSpec: sin resultados; espejo regenerado (2b2ce52e8).
- #8 PORT/SCHEMA distintos o HOST declarado fallan en readCoolifyAppSecrets antes de cualquier llamada remota (tests).
Puertas: /security-review (1 hallazgo bajo → verifier SCRAM en origen), /code-review medium (3 arreglos aplicados), pnpm cli:test 4895 passing, pnpm test:packager 363 pass, backend report-engine 193 tests.

## Registro de ejecución

- **Modo:** supervisada — crea roles en la base de datos real de un entorno y se probaba en la misma sesión contra quality
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #505
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 22:06
---
Alcance ampliado con el desarrollador (2026-10-21): renombrado REPORTS_DB_* → REPORTS_DATABASE_* (NAME → SCHEMA, paralelo a DATABASE_SCHEMA) y regla para HOST/PORT/SCHEMA declarados con otro destino.
---

created: 2026-10-20 23:16
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
