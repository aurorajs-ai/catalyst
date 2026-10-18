---
id: T-289
title: Retirar del CLI el proveedor de despliegue Plesk
status: In Progress
assignee: []
created_date: '2026-10-18 17:04'
updated_date: '2026-10-18 17:39'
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

Fuera de alcance: el campo de Plesk del BC `hub` (`hub-app.dto.ts`, `cliter/hub/app.aurora.yaml`), que es un dato de producto y no el proveedor del CLI.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `deployment.provider: plesk` es un error de validación que nombra los valores aceptados, y ningún código del CLI conserva el camino de Plesk (DeployService, plesk-hosting.adapter.ts, HostingPort, plan-builder y sus credenciales)
- [ ] #2 El juego de pipeline `github/plesk` y el workflow `.github/workflows/deploy-unified.yml` del monorepo ya no existen, y el espejo del packager queda regenerado
- [ ] #3 `aurora.example.yaml`, `packages/cli/README.md`, `packages/cli/CLAUDE.md`, `docs/provision.md`, la skill `catalyst-cli` y las specs de OpenSpec no nombran Plesk ni campos que solo usaba Plesk, como `ftp_login`
- [ ] #4 Los adaptadores que también usa Coolify (IONOS DNS y GitHub CI/CD) siguen funcionando, y `pnpm cli:test` queda en verde
- [ ] #5 El CLI deja de leer las claves que solo usaba el camino de Plesk: `front`/`back` `ftp_login`, `startup_file`, `dns_record_type`, `dns_value` y `server.plan`. Estas claves desaparecen del modelo de `config.ts`. El `aurora.yaml` de la raíz y `aurora.example.yaml` no contienen ninguna de ellas. Se mantienen las que también usa Coolify: `dns_zone`, `dot_env_enc` y `env_configuration`
- [ ] #6 Las variables de entorno solo de Plesk (`PLESK_API_KEY`, `PLESK_HOST`, `PLESK_SSH_KEY`) desaparecen del código, de la lista de limpieza del entorno de los procesos hijos y de la documentación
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
created: 2026-10-18 17:39
---
2026-10-18 — Decisión del propietario en la exploración: el CLI no añade ninguna comprobación de claves retiradas en el aurora.yaml de cada proyecto; las claves desconocidas se siguen ignorando como hasta ahora. Basta con verificar una vez que el aurora.yaml de la raíz y aurora.example.yaml no contienen claves retiradas. Se reescribe el criterio #5 en consecuencia.
---
<!-- COMMENTS:END -->
