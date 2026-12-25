---
id: T-469
title: >-
  El deploy sobrevive a un push forzado y upgrade actualiza los ficheros del
  pipeline
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-02T14:33:49Z'
updated_date: '2026-12-06T10:33:28Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - https://github.com/aurorajs-ai/acme-business-partner-portal/pull/27
priority: medium
type: bug
ordinal: 342001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras un push forzado a environments/<env>, el job `changes` del deploy.yml de la plantilla ejecuta `git diff $BEFORE $AFTER` con un BEFORE que ya no existe en el checkout; falla con `fatal: bad object` y no se despliega nada. Además, `catalyst upgrade` no actualiza los ficheros que escribe `catalyst pipeline`, así que una corrección de la plantilla nunca llega a los proyectos instalados.
Evidencia: 2026-12-02, deploy de acme v0.1.0 a development (run 46869794656): `fatal: bad object e9b6969d`; se resolvió borrando y recreando la rama. El mismo día, acme servía traducciones antiguas porque su frontend/Dockerfile no tenía la regla no-cache de i18n (plantilla desde 3.1.5, commit 0ea6499ff; arreglo a mano en acme PR #27). globex sigue con el pipeline de octubre (Node 24, acciones sin SHA, sin build/deploy separados).
Hecho cuando: un BEFORE inexistente despliega las dos mitades, y `catalyst upgrade` lleva las correcciones de la plantilla del pipeline a un proyecto sin perder sus cambios propios (p. ej. el runner propio de acme).

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/pipeline/
- packages/cli/src/commands/upgrade/
- packages/cli/src/commands/pipeline/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con un BEFORE que no existe en el checkout, el job changes del deploy.yml de la plantilla despliega backend y frontend en vez de fallar
- [x] #2 catalyst upgrade actualiza los ficheros del pipeline de un proyecto con la plantilla de su versión del CLI, con merge a tres bandas que conserva los cambios propios del proyecto
- [x] #3 Un proyecto que nunca ejecutó catalyst pipeline no recibe ficheros de pipeline con upgrade
- [x] #4 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
- #4: sin cambios. No existe blueprint/cli/ (sin processes.yaml), business-rules-index.json no tiene reglas del BC cli y el diff no toca blueprint/.

- #1: deploy.yml (job changes) despliega las dos mitades si git cat-file -e "$BEFORE^{commit}" falla; test coolify-set.test.ts «deploys both halves when the previous commit is absent from the checkout (force push)».
- #2: lockfile pipeline: <ci>/<hosting>; renderProject renderiza el conjunto declarado y upgrade/add lo pasan; tests upgrade-project.test.ts «brings a template fix into a pipeline file the project never changed» y «keeps a project edit and a template edit of different hunks».
- #3: sin el campo no se renderiza ningún fichero de pipeline; test «renders no pipeline file for a lockfile without the field, even when the project commits a workflow».
- #5: actualizada https://github.com/aurorajs-ai/docs/pull/33 (EN/ES: deploy-to-coolify, coolify-deployment, installable-packages, install-and-upgrade-packages, package-manifest; referencia de pipeline/upgrade regenerada).
- Verificación: pnpm cli:test 5438 passing; conformidad de specs completa; judgment-day APPROVED (2 jueces + rejuicio); /code-review high: 2 hallazgos corregidos (negativa de paquete no distribuido en pipeline, docs/ regenerado).
- DoD #2: hr:lint-barrels sin avisos en ficheros del diff (101 avisos previos fuera del diff); packages/cli no tiene Prettier configurado como script.

PR: https://github.com/aurorajs-ai/catalyst/pull/828 (docs: https://github.com/aurorajs-ai/docs/pull/33).

Archivo: openspec/changes/archive/2026-12-06-sync-pipeline-files-on-upgrade (specs sincronizadas: bc-package-installation +2, cli-app-deployment ~2, cli-scaffold-upgrade +1). /business-rules:promote: sin cambios (la propuesta no declara reglas). Docs: https://github.com/aurorajs-ai/docs/pull/33.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #828
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-06T10:33:27Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
