---
id: T-500
title: provision usa un par de claves OAuth propio de cada entorno
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-16T13:32:15Z'
updated_date: '2026-12-16T15:27:24Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - T-476
priority: high
type: bug
ordinal: 373001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `catalyst provision` lee el mismo par de claves OAuth (`<back.dir>/oauth-{private,public}.key`) para todos los entornos. Si el checkout tiene el par de otro entorno, lo sube sin avisar y sustituye el que el entorno ya usa. En el siguiente despliegue, los secretos guardados no se pueden descifrar y las sesiones dejan de ser válidas. Un entorno nuevo recibe además el par de otro y ambos comparten la clave que firma los tokens.

Evidencia: incidente 2026-12-16 en una solución con development y quality: al rotar una variable, provision informó «variable OAUTH_PRIVATE_KEY updated» en quality y guardó allí el par de development. Se detectó antes de desplegar y el par se recuperó del contenedor en marcha. La protección de T-476 solo actúa cuando los ficheros faltan.

Hecho cuando: cada entorno tiene su propio par en disco (`oauth-private.<env>.key` y `oauth-public.<env>.key`, como `.env.<env>`) y provision nunca usa el de otro entorno.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/oauth-keys.ts
- packages/cli/src/deploy/factories/adapter.factory.ts
- packages/cli/src/deploy/adapters/coolify-application.adapter.ts
- packages/cli/test/deploy/
- packages/cli/test/commands/provision/
- packages/cli/README.md
- scripts/worktree-link.sh
- packages/cli/src/templates/monorepo/scripts/worktree-link.sh
- openspec/specs/cli-app-deployment/spec.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Provision lee el par de cada entorno de `<back.dir>/oauth-private.<env>.key` y `<back.dir>/oauth-public.<env>.key`; con dos entornos en el mismo directorio, cada uno recibe el suyo; con un test que falla sin el cambio
- [x] #2 Si falta el par de un entorno que ya tiene OAUTH_PRIVATE_KEY en Coolify, provision se para sin escribir ficheros ni variables, aunque existan el par de otro entorno o el par antiguo sin sufijo; el error nombra los ficheros que faltan
- [x] #3 Si el entorno no tiene claves en Coolify ni en disco, provision genera un par nuevo con el nombre de ese entorno y lo sube; dos entornos nuevos reciben pares distintos
- [x] #4 scripts/worktree-link.sh enlaza los pares de todos los entornos del checkout principal sin tocar lo que ya exista en el worktree, y su copia en la plantilla del scaffold queda igual
- [x] #5 El README de packages/cli explica cómo pasar un proyecto existente a los nombres nuevos, incluido cómo identificar de qué entorno es un par con el `kid` de `/.well-known/jwks.json`
- [x] #6 La spec cli-app-deployment describe el par por entorno y el comportamiento cuando falta
- [x] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 `catalyst keys --env <entorno>` genera el par de ese entorno en su `back.dir`, con los nombres que lee provision; no sobrescribe ficheros, rechaza un entorno no declarado en aurora.yaml y avisa de que subir el par sustituye al que el entorno ya usa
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
PR: https://github.com/aurorajs-ai/catalyst/pull/871
AC1: oauth-keys.ts, adapter.factory.ts; test adapter.factory.oauth.test.ts (visto fallar).
AC2: coolify-application.adapter.ts; test «refuses, writing no file, when only the pair of another environment and the unsuffixed one are on disk».
AC3: oauth-keys.test.ts «generates a different pair for each environment»; subida en coolify-application.adapter.test.ts.
AC4: probado en un repositorio desechable; la copia de la plantilla es idéntica (cmp).
AC5: README «Moving a project to these names»; el comando del kid da el mismo valor que buildKeyId.
AC6: spec cli-app-deployment, requisito «OAuth key pair reaches the backend container».
AC7: sin cambios; el CLI no tiene contexto delimitado en blueprint/.
AC8: actualizada en https://github.com/aurorajs-ai/docs/pull/48 — reference/aurora-yaml-deployment, guides/workflow/deploy-to-coolify y reference/cli-commands/keys (EN y ES); guides/workflow/onboard-developer revisada, sin cambios.
AC9: commands/keys/index.ts; test/commands/keys.test.ts.
DoD2: oxlint limpio; packages/cli no sigue Prettier en main; hr:lint-barrels falla por imports del frontend ajenos a la rama.

## Registro de ejecución

- **Modo:** supervisada — iniciada en sesión con /task; etiqueta mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #871
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-16T15:25:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
