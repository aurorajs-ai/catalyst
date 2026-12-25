---
id: T-530
title: El login permite ver la contraseña que se escribe
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-25T11:49:43Z'
updated_date: '2026-12-25T12:11:02Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
priority: medium
type: enhancement
ordinal: 402001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el login, el usuario no puede comprobar la contraseña que escribe antes de enviarla.

Evidencia: frontend/src/app/domains/auth/sign-in/login-form.ts usa un <input type="password"> nativo. El componente compartido aurora-password-input ya ofrece el botón del ojo y se usa en el perfil y en el formulario de cuentas.

Hecho cuando: el campo de contraseña del login muestra el icono del ojo, que alterna entre contraseña oculta y visible.

Test command: pnpm --filter aurora-front test --include=src/app/domains/auth/sign-in/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/auth/sign-in/login-form.ts
- frontend/src/app/domains/auth/sign-in/login-form.spec.ts
- packages/cli/src/templates/frontend/application/src/app/domains/auth/sign-in/login-form.ts
- packages/cli/src/templates/frontend/application/src/app/domains/auth/sign-in/login-form.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El campo de contraseña del login muestra un botón con el icono del ojo que alterna entre contraseña oculta y visible
- [x] #2 El botón tiene un nombre accesible traducido (es/en) y no envía el formulario
- [x] #3 El campo conserva autocomplete=current-password y no ofrece generar contraseña
- [x] #4 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (rama task/T-530):
- CA1: login-form.ts usa aurora-password-input. Test «reveals the typed password and hides it again without submitting the form», visto fallar antes del cambio. Comprobado en el navegador: el campo pasa a type=text y muestra el valor.
- CA2: aria-label «Mostrar contraseña» / «Ocultar contraseña» en el navegador (es); las claves ShowPassword y HidePassword existen en public/i18n/es.json y en.json. El botón es type=button y el test comprueba que signIn no se llama.
- CA3: los tests localizan el campo por autocomplete=current-password y comprueban que no hay botón de generar.
- CA4: sin cambios. Ningún proceso de iam describe el login en pantalla y las reglas que citan login-form.ts (2FA y redirección por rol) no cambian de comportamiento.
- CA5: sin cambios. Los capítulos de iam no describen la pantalla de login.
Suite completa del frontend: 5010 tests en verde. Prettier correcto. Copia del CLI regenerada con el packager. Revisión de seguridad con contexto limpio: sin hallazgos.

PR: https://github.com/aurorajs-ai/catalyst/pull/29

## Registro de ejecución

- **Modo:** supervisada — regenera packages/cli/src/templates/, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #29
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-25T12:11:02Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
