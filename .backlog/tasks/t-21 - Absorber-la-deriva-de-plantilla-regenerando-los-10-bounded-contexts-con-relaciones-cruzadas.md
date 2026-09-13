---
id: T-21
title: >-
  Absorber la deriva de plantilla regenerando los 10 bounded contexts con
  relaciones cruzadas
status: In Progress
assignee: []
created_date: '2026-09-09 06:50'
updated_date: '2026-09-13 11:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
milestone: m-1
dependencies:
  - T-59
  - T-63
references:
  - openspec/changes/generate-cross-bc-drizzle-relations
priority: medium
type: chore
ordinal: 20875
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Trabajo diferido desde T-4.2 (cambio OpenSpec `generate-cross-bc-drizzle-relations`), con el consentimiento del usuario en sesion el 2026-09-09.

**Por que se separo.** La tarea 7.4 de aquel cambio pedia regenerar los 8 bounded contexts que declaran relaciones cruzadas. El piloto lo desmintio como trabajo de ESE cambio. Se regenero `dashboard` con `--force` y el resultado fue:

- El upsert de la relacion cruzada aterrizo con diff CERO. Sus dos entradas ya eran identicas byte a byte a lo que produce el generador.
- Prueba de que el disparador si corrio, en lugar de no hacer nada: se borro `dashboardLayout.role` a mano, se regenero, y volvio identico, con `1 shared file patched in place` en el log.
- Lo que `--force` trajo ADEMAS: 11 propuestas `.origin` y 3 ficheros reescritos. Todas ellas deriva de plantilla acumulada, sin relacion con las relaciones cruzadas (import de barril a import profundo, un refactor cosmetico de `return`).

Es decir: la deriva es real y merece un barrido, pero es una deuda propia. Enterrar el delta de dos lineas de aquel cambio entre cientos de reconciliaciones ajenas habria hecho su revision imposible.

**La lista de bounded contexts era incorrecta.** Aquella tarea nombraba 8. La medicion sobre `cliter/**` encuentra **10** que declaran al menos una relacion cruzada:

| Bounded context | Modulos | Rel. cruzadas |
| --- | --- | --- |
| business-partner-portal | 11 | 13 |
| production-planning | 10 | 3 |
| hub | 1 | 3 |
| dashboard | 2 | 2 |
| o-auth | 7 | 2 |
| reporting | 2 | 2 |
| support | 2 | 2 |
| biller | 13 | 1 |
| iam | 7 | 1 |
| whatsapp | 3 | 1 |

`support` y `whatsapp` faltaban en la lista original. Ambos apuntan a `iam/account`.

**Ya aterrizado, fuera del alcance de esta tarea:** las entradas de `hub/app` y `biller/billing-run`, los dos fallos medidos en T-4.1. Esta tarea no las vuelve a tocar.

**El peligro central.** Aceptar una propuesta `.origin` en bloque destruye personalizaciones legitimas. Medido en el piloto: la propuesta de `backend/src/@api/hub/app/graphql/hub-app.graphql` borraba `credentials: HubAppCredentials` — el paquete de secreto de un solo uso del que depende BR-HUB-APP-003 —, borraba los tipos `HubToggleFavoriteResult`, `HubSaveMyLaunchpadLayoutInput` y `HubAppPreference`, y sustituia tres firmas de `additionalApis` afinadas a mano por andamios genericos. Aceptarla habria roto dos reglas de negocio `blocking`.

Por eso la conciliacion es una fusion a tres bandas por hunk, nunca un aceptar o rechazar en bloque. La relevancia decide primero: existe este hunk por el barrido, o es una personalizacion que sobrevive.

**Recomendacion de ejecucion: sesion interactiva, modo framework.** El volumen de juicio por hunk es alto y el modo de fallo es silencioso — un `git status` limpio no es prueba de que la regeneracion funcionara.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@api/
- backend/src/@app/
- backend/src/@config/drizzle/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 10 bounded contexts que declaran una relacion cruzada quedan regenerados por bounded context completo, nunca modulo a modulo
- [ ] #2 Cada propuesta .origin queda conciliada hunk a hunk; ninguna se acepta ni se rechaza en bloque
- [ ] #3 Ninguna personalizacion legitima se pierde: cada hunk descartado se justifica por escrito nombrando el fichero
- [ ] #4 credentials: HubAppCredentials y los tipos HubToggleFavoriteResult, HubSaveMyLaunchpadLayoutInput y HubAppPreference siguen presentes en hub-app.graphql al terminar
- [ ] #5 El pin de aurora-drizzle-schema.spec.ts sigue verde, y su cuenta de entradas se actualiza solo despues de mirar por que cambio
- [ ] #6 pnpm --filter aurora-back test queda verde sobre el arbol regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
