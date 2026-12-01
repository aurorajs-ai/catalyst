---
id: T-464
title: >-
  Desplegar en servidores sin acceso SSH desde GitHub con un runner propio
  declarado en aurora.yaml
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-30T17:57:38Z'
updated_date: '2026-12-01T12:07:41Z'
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
Evidencia: 2026-11-30, servidores de ACME (10.0.0.20/21/22) detrás de la VPN FortiGate del cliente; el job usa runs-on: ubuntu-latest y ssh catalyst-deploy@$DEPLOY_HOST.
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
- [x] #1 aurora.yaml acepta environments.<env>.runner (booleano, por defecto false) y la validación rechaza otro tipo
- [x] #2 La plantilla deploy.yml separa build-backend/build-frontend (ubuntu-latest) de deploy-backend/deploy-frontend, que solo ejecutan el paso ssh
- [x] #3 Los jobs de despliegue toman runs-on de la variable <ENV>_DEPLOY_RUNNER y, sin ella, usan ubuntu-latest
- [x] #4 provision instala, registra (etiqueta <proyecto>-<entorno>) y arranca el runner con un usuario fuera del grupo docker cuando runner: true, de forma idempotente
- [x] #5 provision desregistra y desinstala el runner y borra la variable al pasar runner de true a false
- [x] #6 El README documenta runner y elimina el límite «restricting SSH to a VPN at the provider breaks deployments»
- [x] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
8.2 Prueba real en dev.example.com (Ubuntu 26.04 x86_64, entorno development de ACME, rama de prueba test/deploy-runner, CLI del worktree compilado), 2026-11-30:
- provision con runner: true: 13 cambios; runner acme-business-partner-portal-development online en GitHub; variable DEVELOPMENT_DEPLOY_RUNNER = ["self-hosted","acme-business-partner-portal-development"].
- Segundo provision: 1 cambio (el directorio pasaba de 0700 a 0755 porque la entrada ./ del tarball es 0755). Corregido con tar --no-overwrite-dir (test rojo y luego verde); tras reinstalar, el segundo provision da 0 cambios en servidor y 0 en aplicaciones.
- provision audit: sin drift.
- Push a environments/development (run 46531024542): build-frontend en ubuntu-latest; deploy-frontend en el runner propio, success; frontend 200. Backend omitido por el filtro de cambios (mismo paso SSH).
- runner retirado + provision: servicio, drop-in, directorio y cuenta eliminados; runner desregistrado y variable borrada; audit sin drift; sin procesos ni unidades catalyst-runner@ en el servidor.
- El playbook completo (rol runner incluido) corrió en el servidor con el ansible-core fijado: cierra la comprobación de sintaxis de 4.4.
- Estado final: development sin runner, como antes de la prueba. No probado: un servidor accesible solo por VPN (queda para QA de ACME con autorización de IT).

Evidencia de los criterios de aceptación (2026-12-01, rama task/T-464):
- #1: deployment-resolver.ts valida y resuelve runner (por defecto false); tests en deployment-resolver.test.ts y config.test.ts, incluido «runner "yes"» en el error único.
- #2: deploy.yml con build-backend/build-frontend en ubuntu-latest y deploy-backend/deploy-frontend con permissions: {} y un solo paso ssh; tests en coolify-set.test.ts; actionlint sin errores.
- #3: runs-on: fromJSON(vars[format('{0}DEPLOY_RUNNER', …)] || '"ubuntu-latest"'); prueba real: deploy-frontend corrió en el runner propio con la variable (run 46531024542).
- #4: rol runner (cuenta propia sin sudo ni docker, etiqueta <proyecto>-<entorno>, unidad systemd); prueba real en desarrollo: runner online y segundo provision con 0 cambios tras --no-overwrite-dir.
- #5: prueba real: runner: false + provision desregistró el runner, borró la variable y desinstaló servicio, cuenta y directorio; audit sin drift.
- #6: README.md: sección del runner (alcance, hosts de salida, permisos, postura de seguridad); el límite de la VPN eliminado.
- #7: sin cambios: cli no tiene procesos (no existe blueprint/cli/processes.yaml) ni reglas de negocio (0 reglas BR-CLI en el índice).
- #8: pendiente del archivo del cambio (vía SDD: paso de docs de operations.archive.guidance en openspec/config.yaml).
Verificación: pnpm cli:test 5389 passing tras fusionar main; 8.3 conformidad sin parciales; 8.4 seguridad con 3 hallazgos corregidos; 8.5 judgment-day aprobado en la ronda 2 y /code-review high con 1 corrección (README).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #806

#8: cambio archivado en openspec/changes/archive/2026-12-01-add-self-hosted-deploy-runner/ (PR #807, specs principales sincronizadas); documentación técnica con catalyst-docs-from-spec en aurorajs-ai/docs#25 (concepto, guía y referencia de aurora.yaml del despliegue en Coolify, EN y ES). business-rules:promote: sin cambios (la propuesta no declara reglas).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-01T07:57:54Z

---

PR mergeado: tarea completada.

---

created: 2026-12-01T07:57:55Z

---

rama task/T-464 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---

created: 2026-12-01T11:42:18Z

---

Done escrito a mano revertido a In Progress: la rama task/T-464 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-01T12:07:41Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
