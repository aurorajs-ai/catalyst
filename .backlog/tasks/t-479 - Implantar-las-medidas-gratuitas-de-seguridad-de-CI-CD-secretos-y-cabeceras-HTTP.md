---
id: T-479
title: >-
  Implantar las medidas gratuitas de seguridad de CI/CD, secretos y cabeceras
  HTTP
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-09T11:59:24Z'
updated_date: '2026-12-18T08:50:40Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:ci
dependencies: []
priority: medium
type: chore
ordinal: 352001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la respuesta a un cliente sobre prácticas de seguridad declara como «en incorporación» medidas que no existen. CI no tiene ningún escáner de dependencias ni de secretos, 8 de los 9 workflows usan los permisos por defecto del token, y el backend no envía cabeceras HTTP de seguridad.

Evidencia: medido el 2026-12-09. `.github/` sin `dependabot.yml`; solo `backlog-graph.yml` declara `permissions:`; `helmet` ausente de `backend/package.json`; `gitleaks` no instalado y el historial nunca analizado. Protección de rama no disponible (GitHub Free, repositorio privado: 403), fuera de alcance.

Hecho cuando: las siete medidas funcionan en `main` y el correo a un cliente puede declararlas en presente.

Artefactos nuevos permitidos: `.github/dependabot.yml`, los workflows de seguridad (audit, gitleaks, ZAP) y la configuración de gitleaks. Todas las herramientas son gratuitas y de código abierto.

Test command: pnpm --filter aurora-back test:e2e test/app.e2e-spec.ts

Files to touch:
- .github/dependabot.yml
- .github/workflows/
- .gitleaks.toml
- .husky/pre-commit
- backend/package.json
- pnpm-lock.yaml
- backend/src/main.ts
- backend/test/app.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Todos los workflows declaran permisos mínimos (contents: read por defecto) y solo amplían los que necesitan
- [x] #2 Dependabot vigila las dependencias npm y las GitHub Actions (fijadas por SHA)
- [x] #3 CI ejecuta pnpm audit y falla con vulnerabilidades altas o críticas
- [x] #4 Gitleaks analiza cada pull request en CI y cada commit en el hook pre-commit
- [x] #5 Gitleaks analiza el historial completo del repositorio y cada hallazgo queda resuelto o justificado
- [x] #6 El backend envía cabeceras de seguridad con Helmet (CSP, HSTS, X-Frame-Options) y un test lo comprueba
- [x] #7 Un workflow semanal ejecuta OWASP ZAP baseline contra el entorno de pre-producción y publica el informe como artefacto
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
Evidencia de los criterios (verificada por un juez ciego de judgment-day, conformidad 7/7):

- #1: `permissions: contents: read` a nivel de workflow en los 12 workflows; solo `backlog-graph.yml` amplía a `contents: write` (hace push).
- #2: `.github/dependabot.yml`: npm en `/` y `/packages/cli`, github-actions en `/`; todas las acciones fijadas por SHA de 40 caracteres.
- #3: `.github/workflows/dependency-audit.yml`: `pnpm audit --prod --audit-level high` sobre los dos lockfiles, en PR, push a main y semanal. Raíz y CLI: 0 altas y 0 críticas en producción.
- #4: `.github/workflows/gitleaks.yml` (imagen Docker fijada por digest, rango base..head de la PR) y bloque gitleaks en `.husky/pre-commit`. El packager quita ese bloque del scaffold (`stripGitleaksHook()`, test en `monorepo-mirror-artifacts.test.mjs`).
- #5: historial completo analizado con gitleaks 8.30.1; `.gitleaksignore` justifica cada grupo (fixtures de test, ejemplos de documentación, falso positivo de nombres de variables). El único hallazgo real es un token de GitHub ya revocado y retirado en bd82db059. Reanálisis: "no leaks found".
- #6: `backend/src/@aurora/services/security-headers.ts` con Helmet 9, llamado desde `main.ts`; CSP relajada solo para `GET /graphql` con `GRAPHQL_PLAYGROUND=true`. `test/app.e2e-spec.ts` comprueba CSP, HSTS, X-Frame-Options, CORP y la ausencia de x-powered-by (4/4).
- #7 (workflow retirado después en T-514, porque apuntaba a un entorno de otro proyecto): `zap-baseline.yml`: cron semanal (lunes 05:00) contra acme development (front y API), informe como artefacto por objetivo.

Además: @nestjs-modules/mailer 4, nodemailer 10 y actualizaciones transitivas para dejar producción sin altas ni críticas; `MjmlHandlebarsAdapter` propio porque el `MjmlAdapter` de mailer 4.0.0 carga Pug y EJS al importarse. `HUSKY=0` en los workflows con commits de bot.

Verificación: backend unit 719 ficheros / 9201 tests; e2e app 4/4 y password-reset 12/12; core-back 1353; frontend 4842; CLI 5783; packager 443; tsc limpio; Prettier y hr:lint-barrels sin violaciones. /security-review sin hallazgos.

Pendiente fuera de esta tarea: dependencias de desarrollo con 77 altas / 4 críticas (raíz) y 6 / 2 (CLI), en una tarea aparte. Adopción de las API de mailer 4 en un cambio OpenSpec.

PR: https://github.com/aurorajs-ai/catalyst/pull/876

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #876
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T08:50:40Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
