---
id: T-464
title: >-
  Desplegar en servidores sin acceso SSH desde GitHub con un runner propio
  declarado en aurora.yaml
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-30T17:57:38Z'
updated_date: '2026-11-30T17:57:43Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-28
dependencies: []
priority: high
type: feature
ordinal: 338001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el job de despliegue del workflow github/coolify hace SSH al servidor desde un runner de GitHub. Un servidor solo accesible por VPN, con IP privada, no se puede desplegar. El README del CLI lo documenta como límite conocido.
Evidencia: 2026-11-30, servidores de IAG7 (10.24.6.20/21/22) detrás de la VPN FortiGate del cliente; el job usa runs-on: ubuntu-latest y ssh catalyst-deploy@$DEPLOY_HOST.
Hecho cuando: un entorno con runner: true en aurora.yaml se aprovisiona con un runner propio y se despliega sin abrir ningún puerto de entrada, y la compilación sigue en GitHub.

Change: openspec/changes/add-self-hosted-deploy-runner

Test command: pnpm cli:test

Files to touch:
- packages/cli/ansible/coolify-server/
- packages/cli/src/deploy/
- packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml
- packages/cli/README.md
- openspec/changes/add-self-hosted-deploy-runner/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 aurora.yaml acepta environments.<env>.runner (booleano, por defecto false) y la validación rechaza otro tipo
- [ ] #2 La plantilla deploy.yml separa build-backend/build-frontend (ubuntu-latest) de deploy-backend/deploy-frontend, que solo ejecutan el paso ssh
- [ ] #3 Los jobs de despliegue toman runs-on de la variable <ENV>_DEPLOY_RUNNER y, sin ella, usan ubuntu-latest
- [ ] #4 provision instala, registra (etiqueta <proyecto>-<entorno>) y arranca el runner con un usuario fuera del grupo docker cuando runner: true, de forma idempotente
- [ ] #5 provision desregistra y desinstala el runner y borra la variable al pasar runner de true a false
- [ ] #6 El README documenta runner y elimina el límite «restricting SSH to a VPN at the provider breaks deployments»
- [ ] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
