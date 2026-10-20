---
id: T-261
title: Publicar en npm una versión nueva del CLI de catalyst
status: Done
assignee: []
created_date: '2026-10-12 09:30'
updated_date: '2026-10-20 18:26'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies:
  - T-260
  - T-160
priority: medium
type: chore
ordinal: 131001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto independiente instala el CLI desde npm, y la versión publicada no lleva el andamiaje que compila ni los paquetes nuevos.
Evidencia: npm view @aurorajs.dev/catalyst-cli da 2.0.0, publicada el 2026-09-20, antes de T-234, T-176 y T-225 (medido 2026-10-12). Esa versión crea un backend que no compila.
Hecho cuando: la versión publicada crea con catalyst new una aplicación que instala identity y production-planning y se despliega con la pieza de T-160.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 npm publica una versión mayor que 2.0.0 con scripts/release-cli.ts
- [x] #2 El CLI instalado desde npm, no el local, crea con catalyst new + add identity + add production-planning una aplicación que compila y arranca
- [x] #3 La versión publicada incluye los artefactos de despliegue de T-160 si T-160 los puso en la plantilla
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de cierre (2026-10-20):
- #1: el usuario publicó @aurorajs.dev/catalyst-cli@2.1.0 con scripts/release-cli.ts (commit 6dfd863c1, tag catalyst-cli-v2.1.0). El registro tardó unos 12 minutos en mostrarla: latest = 2.1.0 a las 20:19.
- #2: CLI instalado con npm install --prefix en una carpeta aislada (catalyst --version = 2.1.0, no el enlace local). catalyst new + keys + add identity + add production-planning + pnpm db:generate --name init (38 CREATE TABLE). Builds de aurora-back y aurora-front con exit 0. node dist/src/main.js llega a «Nest application successfully started» y /api/health responde 200, contra una BD desechable que se borró después.
- #3: el tarball 2.1.0 lleva templates/pipeline/github/coolify (Dockerfile y .dockerignore de back y front, .github/workflows/deploy.yml), dist/deploy y ansible/coolify-server.
- DoD #1, #2 y #4 no se aplican: la tarea no tiene diff; el commit de la versión ya está en main.

## Registro de ejecución

- **Modo:** supervisada — la publicación en npm es irreversible y pide OTP
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->
