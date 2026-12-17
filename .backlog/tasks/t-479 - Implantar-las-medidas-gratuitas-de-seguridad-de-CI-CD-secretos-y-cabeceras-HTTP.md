---
id: T-479
title: >-
  Implantar las medidas gratuitas de seguridad de CI/CD, secretos y cabeceras
  HTTP
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-09T11:59:24Z'
updated_date: '2026-12-17T18:53:12Z'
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
- [ ] #1 Todos los workflows declaran permisos mínimos (contents: read por defecto) y solo amplían los que necesitan
- [ ] #2 Dependabot vigila las dependencias npm y las GitHub Actions (fijadas por SHA)
- [ ] #3 CI ejecuta pnpm audit y falla con vulnerabilidades altas o críticas
- [ ] #4 Gitleaks analiza cada pull request en CI y cada commit en el hook pre-commit
- [ ] #5 Gitleaks analiza el historial completo del repositorio y cada hallazgo queda resuelto o justificado
- [ ] #6 El backend envía cabeceras de seguridad con Helmet (CSP, HSTS, X-Frame-Options) y un test lo comprueba
- [ ] #7 Un workflow semanal ejecuta OWASP ZAP baseline contra el entorno de pre-producción y publica el informe como artefacto
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
