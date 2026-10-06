---
id: T-225
title: >-
  Crear una aplicación limpia con catalyst new que aprovisiona IAM, migra desde
  cero y arranca
status: Done
assignee: []
created_date: '2026-09-30 21:51'
updated_date: '2026-10-06 14:07'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:infra'
milestone: m-21
dependencies:
  - T-176
references:
  - T-170
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 97001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la aplicación de IAG7 parte de una instancia creada con catalyst new. Antes de instalar en ella los contextos de producto, la instancia limpia tiene que arrancar sola. T-176 solo exige que el andamiaje compile, no que la aplicación aprovisione IAM, migre y arranque.
Evidencia: PRD IAG7 sección 5.2, Setup del proyecto (new + provision + IAM base). Se separa de T-170 el 2026-09-30 a petición del propietario.
Hecho cuando: una aplicación recién creada con catalyst new aprovisiona IAM base, migra la base de datos desde cero y arranca, sin pasos manuales no documentados.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 catalyst new crea la aplicación, backend y frontend, sin pasos manuales no documentados
- [x] #2 La aplicación aprovisiona IAM base, migra la base de datos desde cero y arranca
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia medida en T-176 (2026-10-02, rama task/T-176, sobre a6a618ea3): un andamiaje de catalyst new + catalyst add identity compila (nest build y ng build con 0 errores) y su grafo carga, pero NestFactory.createApplicationContext falla con UnknownDependenciesException en OAuthRevokeTokenService: Symbol(ACCOUNT_CACHE_INVALIDATOR) (índice 3) y Symbol(HUB_SESSION_MANAGER) no tienen proveedor en OAuthModule. Ningún instalador cablea esos dos tokens: wireBridgesModule (packages/cli/src/generator/packages/package-helpers.ts) solo añade IAM_CLIENT_READER, CREDENTIAL_VERIFIER y ACCOUNT_LOADER, y el bridge accountCacheInvalidatorBridge vive en @bridges/providers de la aplicación de referencia, que no viaja en el andamiaje. Con catalyst new solo, el primer fallo es de conexión a la BD (CREATE SCHEMA IF NOT EXISTS drizzle), no de cableado.

Segunda evidencia de T-176 (2026-10-02): en un andamiaje de catalyst new, src/@config/drizzle/aurora-drizzle-schema.ts y aurora-field-schemas.ts salen vacíos (correcto: los BC no viajan). Pero catalyst add identity no registra los agregados de iam ni de o-auth en ninguno de los dos; solo wireToolsBackend registra los de tools (registerBcInDrizzleAggregation / registerModuleInFieldSchemaRegistry en packages/cli/src/generator/packages/package-helpers.ts). Los repositorios consultan con connection.query[this.queryKey] (packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:402 y :521), así que cualquier consulta a un agregado de iam u o-auth fallará en tiempo de ejecución hasta que el instalador los registre.

Evidencia de aceptación (2026-10-06, rama task/T-225 en 70da4b127, CLI recompilado, app nueva en el scratchpad, Postgres 17 desechable en Docker):
- AC #1: `catalyst new t225app` sale con 0 y escribe `backend/.env` byte a byte igual que la plantilla (las 10 claves DATABASE_* con valor de ejemplo; DATABASE_QUERY_USER/PASSWORD vacías a propósito, ba1d442c3). Imprime los pasos siguientes. `catalyst add identity`, `catalyst keys` y `pnpm db:generate --name init` salen con 0; el aviso de identity documenta claves, migración y correo (MAILER_ENABLED=true + MAILER_*). El paquete iam deja `src/i18n/{en,es}/iam.json` y las plantillas `forgot-password.mjml` y `base-layout.mjml`.
- AC #2: con la configuración que piden el aviso y los pasos (DATABASE_*, OAUTH_STRATEGY=local-provider, rutas de claves, MAILER_*), el backend aplica la migración sobre la BD vacía (26 tablas), ejecuta OAuthBootstrapSeeder e IamBootstrapSeeder (iam_account creada en ese arranque) y arranca (`Nest application successfully started`). Flujo local-provider: sign-in 204; authorize PKCE S256 302 con code; token 201 (access_token, refresh_token); POST /api/iam/accounts/get con el token 200 (1 cuenta); sin token 401.
- Ojo: Drizzle registra «migrations up to date» aunque aplica la migración; la prueba es el recuento de tablas y la fecha de la fila sembrada.

Puertas (2026-10-06): pnpm cli:test 3618 passing, 0 errores de lint; pnpm test:packager 304/304; Prettier limpio en el diff de backend; hr:lint-barrels sin violaciones bloqueantes. Revisiones en contexto nuevo: conformidad con la spec (24/27 implementados; ruta de import corregida en d2dceaac3, cláusula de rowId acotada a los paquetes de identity, índice de procedimientos con evidencia estructural); /security-review sin hallazgos; judgment-day con dos jueces APROBADO en la ronda 3 (ronda 1: relaciones Drizzle entre iam y o-auth ausentes y README desfasado; ronda 2: el primer arreglo borraba los spreads en la primera instalación, medido y corregido en 3527f77c7 con test de contexto igual a producción); /code-review high: 9 hallazgos, 1 corregido (comentario que describía mal el writer), el resto INFO sin incidente (migraciones de solo foto = decisión D5; 39 s por reinstalación medidos).

PR abierta a main: https://github.com/avvale/aurora-catalyst/pull/408

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #408
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-03 12:51
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-225/, y con updated_date de hace 24.3h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-06 08:59
---
Desbloqueo (2026-10-06): el bloqueo no tenía pregunta abierta. Fue un In Progress huérfano de la sesión interactiva del 2026-10-02, que dejó el trabajo en la rama local task/T-225 (8 commits, cambio OpenSpec make-catalyst-new-identity-app-bootable, 7.1 hecho). Se retoma en sesión interactiva: se integra main en la rama y quedan 5.1 (edición humana de templates/backend/env/.env), 6.2 y las puertas 8.1-8.3.
---

created: 2026-10-06 10:32
---
Ampliación de alcance (2026-10-06, aprobada por el propietario): tras integrar main, la app de prueba no arranca por dos cambios recientes de main. (1) El 2FA añade el token OAUTH_SECOND_FACTOR, que el instalador no cableaba: resuelto en 4e02f4062. (2) El flujo de recuperar contraseña (a3c75a88d) hace que IAM dependa de MailerService; con MAILER_ENABLED=true, nestjs-i18n exige src/i18n y las plantillas MJML, que la plantilla excluye. Medido: copiando i18n/{en,es}/iam.json y forgot-password.mjml + base-layout.mjml y activando el correo, la app migra, ejecuta los seeders y arranca. T-225 cubre ahora también: el paquete iam lleva esos ficheros y el aviso de identity documenta que exige el correo configurado. Detalle en tasks.md, sección 9.
---

created: 2026-10-06 14:07
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
