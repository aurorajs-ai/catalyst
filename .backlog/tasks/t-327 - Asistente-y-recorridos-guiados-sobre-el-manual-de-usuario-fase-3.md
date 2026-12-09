---
id: T-327
title: Recorridos guiados sobre el manual de usuario (fase 3a)
status: Done
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-30T00:53:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-326
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: low
type: feature
ordinal: 199001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Esta fase añade recorridos guiados por pantalla con driver.js sobre atributos data-tour emitidos por el generador, con el estado de vistos en meta.tours del usuario mediante una mutación de autoservicio acotada. Va antes del asistente (fase 3b), porque el asistente ofrece el recorrido de la pantalla de cada sección que cita.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 9 de tasks.md).

Test command: pnpm --filter aurora-back test src/@api/iam/account/

Files to touch:
- backend/src/@api/iam/account/
- backend/src/@app/iam/account/
- backend/test/acceptance/iam/
- packages/cli/src/templates/codegen/partials/
- frontend/src/@aurora/modules/manual/
- frontend/src/app/domains/admin/apps/iam/account/
- frontend/package.json
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 iamAddMeMetaItems e iamRemoveMeMetaItems escriben solo la lista de su clave en meta de la cuenta del token, rechazan claves fuera del catálogo de iam y elementos inválidos, y son idempotentes
- [x] #2 Las pantallas generadas llevan data-tour=<bc>.<module>.<role> en sus elementos estables
- [x] #3 Un recorrido arranca una vez por usuario, en cualquier dispositivo, y se puede repetir desde la ayuda
- [x] #4 Pasan /security-review y judgment-day con /code-review high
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
Evidencia de los criterios (rama task/T-327):
- #1 iamAddMeMetaItems / iamRemoveMeMetaItems con catálogo IAM_ACCOUNT_OWNER_META_LISTS (tours): `pnpm --filter aurora-back test src/@api/iam/account/ src/@app/iam/` 679/679; e2e `test/acceptance/iam/iam-account-meta-items` 22/22 (token propio, id/meta del body ignorados, clave fuera del catálogo y __proto__ rechazadas, elemento inválido rechaza todo, idempotencia, 401).
- #2 data-tour=<bc>.<module>.<role> (header, help, main-action, filter, table, save) en las plantillas .eta: `packages/cli/test/codegen/frontend/data-tour-targets.test.ts` 7/7, `pnpm cli:test` 4992/0; iam/account y tools/key-value regenerados vía .origin.
- #3 Recorrido de tools/key-value (blueprint/tools/manual/es/tours/key-value.yaml) comprobado en el navegador: arranca solo en la primera visita, se guarda en meta.tours, no vuelve a arrancar tras recargar, «Repetir el recorrido» desde el panel de ayuda; specs del frontend 3487 + fix 14/14.
- #4 /security-review sin hallazgos; judgment-day (2 jueces) + /code-review high: 4 verificados corregidos (cierre del recorrido al navegar, tipos duplicados, ejemplo de la skill, afirmación de concurrencia), re-juicio aprobado.
Desviaciones aprobadas: API genérica de listas de meta en lugar de iamUpdateMeTourState; recorridos escritos en el canal del manual (YAML por idioma); primer recorrido en tools/key-value porque iam no tiene manual.
Pendiente fuera de la tarea: actualizar el texto de BR-IAM-ACCOUNT-009 con /business-rules:promote tras el archivo del cambio.

PR: https://github.com/avvale/aurora-catalyst/pull/583

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #583
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T00:53:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
