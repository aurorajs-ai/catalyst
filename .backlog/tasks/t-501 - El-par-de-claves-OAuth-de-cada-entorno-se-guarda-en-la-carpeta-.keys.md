---
id: T-501
title: El par de claves OAuth de cada entorno se guarda en la carpeta .keys
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-17T08:16:52Z'
updated_date: '2026-12-17T08:38:59Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - T-500
priority: high
type: enhancement
ordinal: 374001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: T-500 guarda el par de cada entorno en `<back.dir>/oauth-{private,public}.<env>.key`, fuera de `<back.dir>/.keys/`, la carpeta que ya guarda los demás secretos locales (`age.txt` y el par de desarrollo). La ruta viene del despliegue en Plesk y nadie la eligió. Además, `worktree-link.sh` tiene que enlazar esos ficheros uno a uno, cuando ya enlaza `.keys/` entera.

Evidencia: sesión de T-500 (2026-12-17): Git (`backend/.gitignore`) y la imagen Docker (`Dockerfile.dockerignore`) excluyen las dos carpetas por igual, así que la seguridad no decide la ruta. La versión con T-500 aún no está publicada: si el cambio sale antes, ningún proyecto tendrá que migrar dos veces.

Hecho cuando: `provision` y `catalyst keys --env` leen y escriben el par de cada entorno en `<back.dir>/.keys/oauth-{private,public}.<env>.key`.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/oauth-keys.ts
- packages/cli/src/deploy/factories/adapter.factory.ts
- packages/cli/src/deploy/adapters/coolify-application.adapter.ts
- packages/cli/src/commands/keys/index.ts
- packages/cli/test/deploy/
- packages/cli/test/commands/keys.test.ts
- packages/cli/README.md
- packages/cli/CLAUDE.md
- packages/cli/docs/keys.md
- scripts/worktree-link.sh
- packages/cli/src/templates/monorepo/scripts/worktree-link.sh
- openspec/specs/cli-app-deployment/spec.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Provision lee y genera el par de cada entorno en `<back.dir>/.keys/oauth-private.<env>.key` y `<back.dir>/.keys/oauth-public.<env>.key`, y crea la carpeta si no existe; con un test que falla sin el cambio
- [ ] #2 Provision no usa los pares de `<back.dir>/` raíz ni el par sin sufijo de `.keys/`: si el entorno ya tiene OAUTH_PRIVATE_KEY y faltan sus ficheros en `.keys/`, se para sin escribir nada y el error nombra las rutas nuevas
- [ ] #3 `catalyst keys --env <entorno>` escribe el par en `<back.dir>/.keys/`, sin sobrescribir ficheros
- [ ] #4 `scripts/worktree-link.sh` vuelve a enlazar solo `backend/.keys` y `backend/.env`, sin enlazar los pares uno a uno; su copia en la plantilla del scaffold queda igual
- [ ] #5 README, `packages/cli/CLAUDE.md`, `docs/keys.md` y la spec cli-app-deployment usan la ruta nueva; la sección de migración lleva los pares sin sufijo a `.keys/<nombre con entorno>`
- [ ] #6 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
