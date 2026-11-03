---
id: T-355
title: Impedir el inicio de sesión de una aplicación desactivada en el hub
status: In Progress
assignee: []
created_date: '2026-11-02T23:49:00Z'
updated_date: '2026-11-03T09:11:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:hub
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/615
priority: high
type: bug
ordinal: 226001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado al documentar hub (PR #615). Desactivar una aplicación en el hub (`HubApp.isActive = false`) no impide que sus usuarios inicien sesión: `isActive` no llega al `OAuthClient` ni a la `OAuthApplication`, y `o-auth-resolve-application-client.function.ts:36` solo comprueba `client.isActive`. La descripción de `cliter/hub/app.aurora.yaml` afirma lo contrario, así que el administrador cree haber cortado el acceso.

Hay que decidir dónde vive la fuente de verdad: propagar `HubApp.isActive` al cliente o a la aplicación OAuth, o comprobarlo en la resolución del cliente sin que o-auth dependa de hub (o-auth no puede importar hub: hub es su consumidor).

Test command: pnpm --filter aurora-back test src/@app/hub/app/

Files to touch:
- backend/src/@app/hub/app/
- backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts
- cliter/hub/app.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con la aplicación del hub desactivada, el inicio de sesión y la emisión de tokens de esa aplicación fallan
- [ ] #2 Al reactivarla, el inicio de sesión vuelve a funcionar
- [ ] #3 o-auth no importa ningún módulo de hub
- [ ] #4 La descripción de app.aurora.yaml coincide con el comportamiento
- [ ] #5 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [ ] #6 Procesos y reglas de negocio de `hub` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
