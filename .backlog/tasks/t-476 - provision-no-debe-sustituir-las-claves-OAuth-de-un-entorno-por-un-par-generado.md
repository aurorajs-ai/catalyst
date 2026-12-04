---
id: T-476
title: provision no debe sustituir las claves OAuth de un entorno por un par generado
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-04T08:59:30Z'
updated_date: '2026-12-04T20:02:42Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/822
  - https://github.com/aurorajs-ai/docs/pull/29
priority: high
type: bug
ordinal: 349001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `catalyst provision` genera sin avisar un par de claves OAuth nuevo cuando no encuentra `backend/oauth-{private,public}.key` y sustituye con él las claves que el entorno ya tiene en Coolify. Esas claves cifran los secretos guardados (almacenamientos, buzones), así que todos dejan de poder descifrarse. Un worktree no tiene esos ficheros: `scripts/worktree-link.sh` enlaza `backend/.keys` pero no las claves de provision.

Evidencia: incidente 2026-12-04 en ACME development: archivado SFTP y 11 buzones con «The stored secret cannot be decrypted»; la clave de `/.well-known/jwks.json` no coincidía con ninguna local. Se arregló con `catalyst provision --env development` desde el checkout principal (provision informó «variable OAUTH_PRIVATE_KEY updated»).

Hecho cuando: provision nunca sustituye las claves OAuth de un entorno por un par recién generado, y un worktree enlazado tiene las claves de provision del checkout principal.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/oauth-keys.ts
- packages/cli/src/deploy/factories/adapter.factory.ts
- packages/cli/src/deploy/adapters/coolify-application.adapter.ts
- packages/cli/src/deploy/domain/coolify-diff.ts
- packages/cli/test/deploy/
- packages/cli/test/commands/provision/
- packages/cli/README.md
- scripts/worktree-link.sh
- packages/cli/src/templates/monorepo/scripts/worktree-link.sh
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Si faltan los ficheros locales de claves y el entorno ya tiene OAUTH_PRIVATE_KEY en Coolify, provision se para con un error que nombra la ruta que falta, sin escribir ficheros locales ni cambiar variables en Coolify; con un test que falla sin el cambio — coolify-application.adapter.ts `oauthWhenMissingLocally`; tests «OAuth keys missing on the laptop» (sin bulk PATCH, filas idénticas, generate sin llamar; fila con valor null también rechaza)
- [x] #2 Si el entorno no tiene claves OAuth en Coolify (primer provision), provision genera el par, lo escribe en local y lo sube, como hoy — oauth-keys.ts `generate()` (una vez por directorio, 'wx', 0600); tests de oauth-keys y «generates and uploads the pair»
- [x] #3 scripts/worktree-link.sh enlaza backend/oauth-private.key y backend/oauth-public.key del checkout principal cuando existen, y su copia del espejo del scaffold queda igual — sin tocar lo que ya exista en el worktree; `cmp` idéntico y packager sin deriva
- [x] #4 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios (no existe blueprint/cli: el CLI no tiene procesos ni reglas de negocio)
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — actualizada aurorajs-ai/docs#29 (reference/aurora-yaml-deployment, EN y ES; fusionada)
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

- **Modo:** supervisada — cambio en provision con credenciales de despliegue
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #822
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-04T20:02:42Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
