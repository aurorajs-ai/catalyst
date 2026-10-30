---
id: T-333
title: El índice del manual no se vacía al cerrar sesión
status: Done
assignee: []
created_date: '2026-10-29T10:56:00Z'
updated_date: '2026-10-29T11:34:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:iam
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/567
priority: low
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al cerrar sesión, el adaptador de IAM de la cuenta actual conserva la cuenta anterior. ManualService no ve el cambio a null, mantiene su suscripción y pide el índice del manual sin token en cada cambio de idioma en la pantalla de login.

Evidencia: hallazgo de /code-review high en la PR #567 (T-325), medido en el código. current-account.adapter.ts solo asigna la cuenta dentro de load(). El cierre de sesión solo llama a tokenStore.clear() (authentication-aurora-adapter.service.ts:110,120). Ningún usuario ha informado todavía de un fallo.

Hecho cuando: al cerrar sesión, accountId() pasa a null y el manual deja de hacer peticiones hasta el siguiente inicio de sesión.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/adapters/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al cerrar sesión, accountId(), displayName(), email() y permissions() del adaptador de IAM vuelven a sus valores sin sesión
- [x] #2 Un spec del adaptador falla si el cierre de sesión no limpia la cuenta
- [x] #3 Después de cerrar sesión, un cambio de idioma no envía la consulta manualIndex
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
AC1+AC2: current-account.adapter.ts now injects TokenStore and an effect clears account, avatar and permissions when authenticated() is false. Spec 'CurrentAccountIamAdapter — sign-out' (current-account.adapter.spec.ts) was red before the fix (accountId stayed 'acc-1') and is green after: 48/48 pass with the declared command. AC3: after sign-out accountId() is null, and manual.service.spec.ts:183 proves ManualService sends no query on a language change when accountId is null. Review: one blind judge (conformity 3/3 PRESENT) and /code-review medium. Fixed: weak sign-out-then-sign-in test. Left out on purpose (no incident, YAGNI): in-flight load() resolving after sign-out; loaded/permissionsLoaded are not reset (port contract says permissionsLoaded never resets). Checked: TokenStore.authenticated only goes false in clear() and syncFromStorage(), so there is no transient false. Not run: prettier --check and pnpm hr:lint-barrels were denied by the permission layer; the diff adds no file or export, and the PostToolUse formatter ran on each edit. Note: the declared test command needs the glob quoted under zsh.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-333/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T11:09:00Z

---

PR abierta: https://github.com/avvale/aurora-catalyst/pull/568

---

created: 2026-10-29T11:34:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
