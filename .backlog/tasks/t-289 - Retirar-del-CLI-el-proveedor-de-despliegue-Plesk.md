---
id: T-289
title: Retirar del CLI el proveedor de despliegue Plesk
status: Done
assignee: []
created_date: '2026-10-18 17:04'
updated_date: '2026-10-18 20:17'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies:
  - T-160
priority: medium
type: chore
ordinal: 161001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI sigue aceptando `deployment.provider: plesk` y mantiene todo su camino (DeployService, plesk-hosting.adapter.ts, HostingPort, plan-builder, `ftp_login`, el juego de pipeline `github/plesk`), aunque el propietario descartó Plesk como destino. Quien lee `aurora.example.yaml` o la guía ve opciones de Plesk sin marcar, como `ftp_login`, y no sabe si aplican a Coolify.
Evidencia: decisión del propietario en T-160.2 («Plesk descartado») y en T-160 («ese destino se retira»). `packages/cli/src/deploy/domain/deployment-resolver.ts:21` acepta todavía `['plesk', 'coolify']`; 50 ficheros fuera del archivo nombran Plesk (medido el 2026-10-18 con `rg -l -i plesk`). La entrega 1 de T-160 lo mantuvo a propósito («keep Plesk working»).
Hecho cuando: el CLI solo acepta `coolify`, y no queda código, plantilla, documentación ni test del camino de Plesk.

Fuera de alcance: el campo de Plesk del BC `hub` (`hub-app.dto.ts`, `blueprint/hub/app.aurora.yaml`), que es un dato de producto y no el proveedor del CLI.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `deployment.provider: plesk` es un error de validación que nombra los valores aceptados, y ningún código del CLI conserva el camino de Plesk (DeployService, plesk-hosting.adapter.ts, HostingPort, plan-builder y sus credenciales)
- [x] #2 El juego de pipeline `github/plesk` y el workflow `.github/workflows/deploy-unified.yml` del monorepo ya no existen, y el espejo del packager queda regenerado
- [x] #3 `aurora.example.yaml`, `packages/cli/README.md`, `packages/cli/CLAUDE.md`, `docs/provision.md`, la skill `catalyst-cli` y las specs de OpenSpec no nombran Plesk ni campos que solo usaba Plesk, como `ftp_login`
- [x] #4 Los adaptadores que también usa Coolify (IONOS DNS y GitHub CI/CD) siguen funcionando, y `pnpm cli:test` queda en verde
- [x] #5 El CLI deja de leer las claves que solo usaba el camino de Plesk: `front`/`back` `ftp_login`, `startup_file`, `dns_record_type`, `dns_value` y `server.plan`. Estas claves desaparecen del modelo de `config.ts`. El `aurora.yaml` de la raíz y `aurora.example.yaml` no contienen ninguna de ellas. Se mantienen las que también usa Coolify: `dns_zone`, `dot_env_enc` y `env_configuration`
- [x] #6 Las variables de entorno solo de Plesk (`PLESK_API_KEY`, `PLESK_HOST`, `PLESK_SSH_KEY`) desaparecen del código, de la lista de limpieza del entorno de los procesos hijos y de la documentación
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
## Registro de ejecución

- **Modo:** supervisada — tier:complex con mode:supervised; trabajada en sesión interactiva por el camino SDD
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #473
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 17:39
---
2026-10-18 — Decisión del propietario en la exploración: el CLI no añade ninguna comprobación de claves retiradas en el aurora.yaml de cada proyecto; las claves desconocidas se siguen ignorando como hasta ahora. Basta con verificar una vez que el aurora.yaml de la raíz y aurora.example.yaml no contienen claves retiradas. Se reescribe el criterio #5 en consecuencia.
---

created: 2026-10-18 19:23
---
Evidencia de los criterios (rama task/T-289, commits 25c3a9ec2..818b21388):

- #1 `PROVIDERS = ['coolify']` (`deployment-resolver.ts`); `plesk` cae en el error de proveedor desconocido: `deployment.provider is required (found "plesk"). Accepted values: coolify.` Tests: «rejects plesk as an unknown provider…» en `deployment-resolver.test.ts`, `provision/index.test.ts` y `audit.test.ts`. Borrados: `deploy.service.ts`, `plesk-hosting.adapter.ts`, `ssh-keygen.adapter.ts`, `hosting.port.ts`, `ssh.port.ts`, `credentials.ts`, `plan-builder.ts`, `plan-resolver.ts`; `rg` de esos símbolos en `packages/cli/src` y `test` no devuelve nada.
- #2 Borrados `templates/pipeline/github/plesk/`, `.github/workflows/deploy-unified.yml` y el `nginx.conf` de la raíz; espejo regenerado con `node scripts/packager/publish.mjs` (una segunda ejecución no deja cambios).
- #3 `rg -i "plesk|ftp_login"` sobre `aurora.example.yaml`, `README.md`, `CLAUDE.md`, `docs/provision.md` y la skill `catalyst-cli`: vacío. Delta specs sin Plesk en los bloques que pasan a la spec principal (`openspec validate --strict` pasa).
- #4 `IonosDnsAdapter` y `GithubCiCdAdapter` siguen cableados en `adapter.factory.ts`; `pnpm cli:test`: 4714 passing, 0 failing; `tsc --noEmit` limpio.
- #5 `ftp_login`, `startup_file`, `dns_record_type`, `dns_value`, `server.plan` (y también `project.email`, solo de Plesk) fuera del modelo de `config.ts`; ni el `aurora.yaml` de la raíz ni `aurora.example.yaml` los contienen; `dns_zone`, `dot_env_enc` y `env_configuration` se mantienen.
- #6 `rg "PLESK_(API_KEY|HOST|SSH_KEY|SSH_USER)"` en código y documentación: vacío; `PLESK_API_KEY` fuera de `CLI_SECRET_ENV_VARS`.

DoD #2: Prettier no aplica (ningún fichero del diff está en `PRETTIER_WORKSPACES` de `scripts/backlog/close.ts`) y `hr:lint-barrels` no cubre `packages/cli`.

Revisiones: conformidad con la spec (completa), `/security-review` (sin hallazgos), `judgment-day` con dos jueces + `/code-review high` (6 hallazgos verificados y corregidos en 66ade1a1b; re-juicio: aprobado).
---

created: 2026-10-18 20:17
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
