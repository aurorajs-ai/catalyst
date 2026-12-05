---
id: T-469
title: >-
  El deploy sobrevive a un push forzado y upgrade actualiza los ficheros del
  pipeline
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-02T14:33:49Z'
updated_date: '2026-12-05T15:19:07Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - https://github.com/avvale/iag7-business-partner-portal/pull/27
priority: medium
type: bug
ordinal: 342001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras un push forzado a environments/<env>, el job `changes` del deploy.yml de la plantilla ejecuta `git diff $BEFORE $AFTER` con un BEFORE que ya no existe en el checkout; falla con `fatal: bad object` y no se despliega nada. Además, `catalyst upgrade` no actualiza los ficheros que escribe `catalyst pipeline`, así que una corrección de la plantilla nunca llega a los proyectos instalados.
Evidencia: 2026-12-02, deploy de iag7 v0.1.0 a development (run 46869794656): `fatal: bad object e9b6969d`; se resolvió borrando y recreando la rama. El mismo día, iag7 servía traducciones antiguas porque su frontend/Dockerfile no tenía la regla no-cache de i18n (plantilla desde 3.1.5, commit 0ea6499ff; arreglo a mano en iag7 PR #27). tradichem sigue con el pipeline de octubre (Node 24, acciones sin SHA, sin build/deploy separados).
Hecho cuando: un BEFORE inexistente despliega las dos mitades, y `catalyst upgrade` lleva las correcciones de la plantilla del pipeline a un proyecto sin perder sus cambios propios (p. ej. el runner propio de iag7).

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/pipeline/
- packages/cli/src/commands/upgrade/
- packages/cli/src/commands/pipeline/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con un BEFORE que no existe en el checkout, el job changes del deploy.yml de la plantilla despliega backend y frontend en vez de fallar
- [ ] #2 catalyst upgrade actualiza los ficheros del pipeline de un proyecto con la plantilla de su versión del CLI, con merge a tres bandas que conserva los cambios propios del proyecto
- [ ] #3 Un proyecto que nunca ejecutó catalyst pipeline no recibe ficheros de pipeline con upgrade
- [ ] #4 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
