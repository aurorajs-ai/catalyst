---
id: T-333
title: El índice del manual no se vacía al cerrar sesión
status: Queued
assignee: []
created_date: '2026-10-29T10:56:00Z'
updated_date: '2026-10-29T11:00:00Z'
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
- [ ] #1 Al cerrar sesión, accountId(), displayName(), email() y permissions() del adaptador de IAM vuelven a sus valores sin sesión
- [ ] #2 Un spec del adaptador falla si el cierre de sesión no limpia la cuenta
- [ ] #3 Después de cerrar sesión, un cambio de idioma no envía la consulta manualIndex
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
