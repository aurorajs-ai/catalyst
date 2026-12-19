---
id: T-507
title: >-
  Dejar en verde hr:lint-barrels sobre todo el repositorio y la validación
  estricta de backend-mailer-templating
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-18T13:14:17Z'
updated_date: '2026-12-19T08:50:26Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/893
priority: low
type: chore
ordinal: 379001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Dos fallos que ya estaban en main y que se vieron durante T-505 (PR #893). No los introdujo ese cambio.

1. pnpm hr:lint-barrels sobre todo el repositorio termina con código 2: 112 hallazgos de HR-BARRELS-005 (import directo a un fichero cuando existe un barrel). Casi todos están en specs del backend, por ejemplo imports de @bridges/iam/account/adapters/iam-account-loader.adapter.js donde el barrel sugerido es @bridges/iam/account. Hay unos pocos en el frontend. Sobre los ficheros staged de un commit el lint pasa, por eso no bloquea el día a día.
2. openspec validate backend-mailer-templating --type spec --strict falla con un aviso: el texto del primer requisito (Mailer uses the MJML template adapter wrapping Handlebars, línea 15 de openspec/specs/backend-mailer-templating/spec.md) pasa de 500 caracteres. Sin --strict la validación pasa.

Antes de corregir, medir si alguno de los hallazgos de barrels es un falso positivo de la regla (por ejemplo, un spec que importa el adaptador a propósito para probarlo) y decidir con el dueño si se corrige el import o la regla.

Test command: pnpm hr:lint-barrels && openspec validate backend-mailer-templating --type spec --strict

Files to touch:
- backend/src/
- frontend/src/app/domains/admin/apps/
- openspec/specs/backend-mailer-templating/spec.md
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm hr:lint-barrels sobre todo el repositorio termina con código 0
- [x] #2 openspec validate backend-mailer-templating --type spec --strict termina sin avisos, sin cambiar el comportamiento que describe la spec
- [x] #3 Los falsos positivos de HR-BARRELS-005, si los hay, están resueltos con una decisión del dueño (corregir el import o la regla)
- [x] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia (rama task/T-507, commit 19f86ff8f):
- AC1: pnpm hr:lint-barrels sobre todo el repo → exit 0. Los 96 hallazgos en generados eran informativos (no cuentan en el exit code); los 16 manuales se corrigieron.
- AC2: openspec validate backend-mailer-templating --type spec --strict → valid, sin avisos. El primer requisito se divide en tres; el juez comprobó que no se pierde ni cambia ningún enunciado.
- AC3: un falso positivo real (alias por fichero declarados en frontend/tsconfig.json, caso 9) → el dueño decidió corregir la regla (linter + texto de HR-BARRELS-005). Decisiones del dueño también para mover mapToAuthenticatedAccount al barrel de @bridges/iam/account (HR-BARRELS-002 caso 4) y aceptar @bridges/providers/*.bridge.spec.ts como composition root (002-B).
- Pruebas: lint-barrels.test.ts 124/124; vitest backend 446 tests; tsc backend exit 0; spec de rutas frontend 2/2; test:packager 617/617; judgment-day APPROVED (ronda 2).

Criterio #4: sin cambios. Revisión con catalyst-docs-from-spec (modo B): ninguna página de docs nombra HR-BARRELS-002/002-B ni documenta la spec backend-mailer-templating; concepts/frontend/aurora-import-surface.md (HR-BARRELS-005) sigue siendo correcta (un alias declarado ya es superficie pública). PR #897 fusionada (9b99e4ca9) el 2026-12-19.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #897
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-19T08:50:26Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
