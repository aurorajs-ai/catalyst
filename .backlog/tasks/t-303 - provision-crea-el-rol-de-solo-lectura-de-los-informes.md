---
id: T-303
title: provision crea el rol de solo lectura de los informes
status: In Progress
assignee: []
created_date: '2026-10-20 21:59'
updated_date: '2026-10-20 22:06'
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
- cliter/reporting/CONTEXT.md
- openspec/specs/backend-drizzle-handwritten-port/spec.md
- packages/cli/test/generator/packages/back-installers-reporting.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con REPORTS_DB_USER y REPORTS_DB_PASSWORD en el .env del entorno, provision crea el rol con LOGIN, CONNECT, USAGE sobre public, SELECT sobre todas las tablas y ALTER DEFAULT PRIVILEGES del rol principal
- [ ] #2 Una segunda ejecución no informa cambios cuando el rol ya existe con esa contraseña y esos permisos (idempotente)
- [ ] #3 Sin esas dos variables declaradas, provision no ejecuta ningún SQL de roles
- [ ] #4 La contraseña viaja solo por la entrada estándar: nunca en argv, en un log, en un resultado ni en un mensaje de error
- [ ] #5 El rol creado pasa el preflight del backend: sin INSERT, UPDATE ni DELETE efectivos en ninguna tabla
- [ ] #6 El banner de installers/reporting.ts y la documentación del CLI describen que provision crea el rol
- [ ] #7 Las variables del pool de informes se llaman REPORTS_DATABASE_USER, REPORTS_DATABASE_PASSWORD, REPORTS_DATABASE_HOST, REPORTS_DATABASE_PORT y REPORTS_DATABASE_SCHEMA en el backend, el CLI, CONTEXT.md y la spec; no queda ninguna REPORTS_DB_ fuera de los archivos archivados
- [ ] #8 Si REPORTS_DATABASE_HOST, REPORTS_DATABASE_PORT o REPORTS_DATABASE_SCHEMA apuntan a otro sitio que la conexión principal, provision falla antes de tocar el servidor explicando que el rol se crea a mano en esa otra base de datos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 22:06
---
Alcance ampliado con el desarrollador (2026-10-21): renombrado REPORTS_DB_* → REPORTS_DATABASE_* (NAME → SCHEMA, paralelo a DATABASE_SCHEMA) y regla para HOST/PORT/SCHEMA declarados con otro destino.
---
<!-- COMMENTS:END -->
