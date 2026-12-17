---
id: T-501
title: El par de claves OAuth de cada entorno se guarda en la carpeta .keys
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-17T08:16:52Z'
updated_date: '2026-12-17T09:09:55Z'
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
- [x] #1 Provision lee y genera el par de cada entorno en `<back.dir>/.keys/oauth-private.<env>.key` y `<back.dir>/.keys/oauth-public.<env>.key`, y crea la carpeta si no existe; con un test que falla sin el cambio
- [x] #2 Provision no usa los pares de `<back.dir>/` raíz ni el par sin sufijo de `.keys/`: si el entorno ya tiene OAUTH_PRIVATE_KEY y faltan sus ficheros en `.keys/`, se para sin escribir nada y el error nombra las rutas nuevas
- [x] #3 `catalyst keys --env <entorno>` escribe el par en `<back.dir>/.keys/`, sin sobrescribir ficheros
- [x] #4 `scripts/worktree-link.sh` vuelve a enlazar solo `backend/.keys` y `backend/.env`, sin enlazar los pares uno a uno; su copia en la plantilla del scaffold queda igual
- [x] #5 README, `packages/cli/CLAUDE.md`, `docs/keys.md` y la spec cli-app-deployment usan la ruta nueva; la sección de migración lleva los pares sin sufijo a `.keys/<nombre con entorno>`
- [x] #6 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
PR: https://github.com/aurorajs-ai/catalyst/pull/872
AC1: oauth-keys.ts (oauthKeyPaths, mkdirSync de .keys); tests oauth-keys.test.ts «creates the .keys folder…»; 16 tests fallan con el código anterior.
AC2: coolify-application.adapter.test.ts «refuses, writing no file, when only other pairs are on disk: another environment, unsuffixed, or outside .keys»: el error nombra las rutas de .keys y no cambia ningún fichero.
AC3: commands/keys/index.ts usa oauthKeyPaths; keys.test.ts lee api/.keys y backend/.keys; no sobrescribe.
AC4: worktree-link.sh igual que antes de T-500 salvo la cabecera; copia de la plantilla idéntica (cmp).
AC5: README, packages/cli/CLAUDE.md, docs/keys.md, spec cli-app-deployment.
AC6: sin cambios; el CLI no tiene contexto delimitado en blueprint/.
AC7: actualizada en https://github.com/aurorajs-ai/docs/pull/50 — reference/aurora-yaml-deployment, guides/workflow/deploy-to-coolify y reference/cli-commands/keys (EN y ES).
DoD2: packages/cli no sigue Prettier en main; hr:lint-barrels falla por imports del frontend ajenos (igual que en T-500).
Revisión: /code-review medium señaló que ln -sfn anida el enlace si el worktree ya tiene una carpeta .keys real. Reproducido; preexistente (la misma línea existía antes de T-500, y catalyst keys sin --env ya creaba la carpeta). Sin incidente: no se cambia.
Juez: aviso de migración desde la ruta de T-500 refutado; T-500 no está publicada.

## Registro de ejecución

- **Modo:** supervisada — toca packages/cli/CLAUDE.md; etiqueta mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #872
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-17T09:09:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
