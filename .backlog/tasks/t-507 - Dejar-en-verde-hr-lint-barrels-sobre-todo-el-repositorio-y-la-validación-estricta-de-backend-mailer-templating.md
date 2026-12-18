---
id: T-507
title: >-
  Dejar en verde hr:lint-barrels sobre todo el repositorio y la validación
  estricta de backend-mailer-templating
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-18T13:14:17Z'
updated_date: '2026-12-18T17:32:23Z'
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
- [ ] #1 pnpm hr:lint-barrels sobre todo el repositorio termina con código 0
- [ ] #2 openspec validate backend-mailer-templating --type spec --strict termina sin avisos, sin cambiar el comportamiento que describe la spec
- [ ] #3 Los falsos positivos de HR-BARRELS-005, si los hay, están resueltos con una decisión del dueño (corregir el import o la regla)
- [ ] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
