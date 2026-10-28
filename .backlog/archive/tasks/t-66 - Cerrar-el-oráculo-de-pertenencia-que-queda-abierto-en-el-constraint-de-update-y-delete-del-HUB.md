---
id: T-66
title: >-
  Cerrar el oráculo de pertenencia que queda abierto en el constraint de update
  y delete del HUB
status: Done
assignee: []
created_date: '2026-09-13 17:29'
updated_date: '2026-09-13 20:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:hub'
milestone: m-1
dependencies: []
references:
  - openspec/changes/close-hub-accounts-query-oracle/design.md
  - .backlog/archive/docs/T-4/PRD-RELACIONES-CRUZADAS.md
  - 'https://github.com/avvale/aurora-catalyst/pull/179'
priority: medium
type: bug
ordinal: 88500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Problema:** `hubUpdateAppById` y `hubDeleteAppById` aceptan un `constraint` del cliente, se lo pasan a `findByIdService` y ramifican entre 404 y 200 antes de mutar nada. Quien tenga `hub.app.update` o `hub.app.delete` puede enviar `constraint: { where: { accounts: { email: { eq: '…' } } } }` con un payload sin delta y leer la pertenencia por la diferencia de respuesta. Es la misma sonda EXISTS que T-22 cerró en las cuatro lecturas, solo que al precio de un permiso de administración en vez del universal `hub.launchpad.access`.

**Evidencia:** `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts:50` y `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:105` llaman a `findByIdService.main(payload.id, safeConstraint, …)` y lanzan `NotFoundException` en las líneas siguientes. Lo midieron de forma independiente las dos revisiones en contexto fresco de T-22 (conformidad y seguridad, 2026-09-13); el `design.md` del cambio `close-hub-accounts-query-oracle` lo declara Non-Goal y ya recoge la razón corregida.

**Hecho cuando:** los dos handlers rechazan con 403 cualquier referencia a `accounts` en el `constraint`, igual que las cuatro lecturas.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/hub/app/application/update/
- backend/src/@app/hub/app/application/delete/
- packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/application/update/
- packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/application/delete/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 hubUpdateAppById rechaza con 403 un constraint que referencia accounts en where, order o aggregation, antes de leer nada
- [x] #2 hubDeleteAppById rechaza con 403 en las mismas condiciones
- [x] #3 El rechazo reutiliza hubAssertNoAccountsReference; no se duplica la logica de recorrido
- [x] #4 Un test por handler demuestra que el servicio de lectura NO se invoca cuando el constraint referencia accounts
- [x] #5 El espejo del CLI queda regenerado y byte a byte identico a las fuentes de backend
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
2026-09-13 — Implementada, revisada y publicada. PR **#179** → `main`: https://github.com/avvale/aurora-catalyst/pull/179 (cabeza `66822bfd45a719ec4b38eff125a3bf670582a34c`, base `main` `157f2e554`, 8 ficheros, +120/−14).

**El arreglo.** `hubAssertNoAccountsReference(constraint)` como primera sentencia de `main()` en los dos handlers, antes de `hubSanitizeEagerLoads` y de cualquier servicio. En el borrado queda 33 líneas por encima de `db.transaction`, así que un rechazo no abre transacción ni deja efecto. No se duplica la lógica de recorrido (AC3).

**Calidad de los tests, medida tres veces por tres partes distintas.** Mutar la llamada en AMBOS handlers hace fallar exactamente 2 tests, uno por cada uno: lo midió quien implementó, lo repetí yo neutralizando los dos a la vez, y lo rehizo el revisor en contexto fresco con un `moduleNameMapper` a un stub sin tocar ficheros. Los tests vigilan además el ORDEN: mover la aserción detrás de la lectura haría fallar `findByIdService.main not.toHaveBeenCalled` y `mockDb.transaction not.toHaveBeenCalled`.

**Dos puertas en contexto fresco.** Seguridad (primero, por tocar autorización): vector cerrado, cero hallazgos bloqueantes; verificó los decoradores leyendo su fuente — `@EmitEvent` espera al await antes de emitir, `@Format` formatea después, `@Sanitize` solo reescribe el payload y nunca el `constraint`; enumeró las 10 operaciones del SDL y las 6 que aceptan sentencia están cubiertas. Código + conformidad: sin defectos bloqueantes, los 5 AC PRESENTES con evidencia fichero:línea.

**Dos nits corregidos:** (1) `as never` innecesario — medido con `tsc` que la clave con punto compila limpia porque `FieldWhere` indexa por string; quitados los dos que añadía este cambio, `tsc --noEmit` EXIT 0. (2) comentario del handler de borrado cuya segunda mitad repetía el bloque `SECURITY DIVERGENCE` de abajo; reescrito para dejar solo lo no obvio.

**Inconsistencia NO corregida a propósito:** los dos handlers importan la función de forma distinta (barril vs ruta profunda). El de borrado lleva un comentario propio explicando que los imports profundos evitan un ciclo bajo el orden de módulos de los e2e del HUB, y su línea vecina ya era profunda. Cada fichero sigue su convención local documentada.

**Incidente del ejecutor, corregido por mí:** durante su comprobación de mutación, un `git checkout --` le revirtió también su propio arreglo y tuvo que reaplicarlo; eso invalida su evidencia, así que rehíce la mutación sobre los dos handlers. Además dos ficheros `packages/core-back/dist/**` aparecían modificados — salida del `prepare` del `pnpm install`, no de la tarea — y los restauré antes de commitear.

**Verificación final:** suite completa 256 suites / 2275 tests verdes (base 2273); `@app/hub/app` 14/179; `tsc --noEmit` EXIT 0; `hr:lint-barrels` sobre los `.ts` de backend del diff EXIT 0 con 0 hallazgos (los 2 del espejo son líneas preexistentes desplazadas, verificado por contenido); Prettier limpio; espejo del packager sin deriva; `test:packager` 220/220.

**Riesgo residual conocido, NO introducido aquí y sin tarea por decisión:** con `accounts` cerrado sigue alcanzándose `application → clients → accessTokens`, y `OAuthAccessToken.accountId` es `type: 'id'`, sin enmascarar; un `where` por esa cadena responde 200/404 a «¿esta cuenta tuvo algún token de un cliente de esta app?». Exige el UUID por adelantado y devuelve un bit. Es preexistente, afecta igual a los cuatro caminos de lectura, y el revisor avisa de que lo RAZONÓ leyendo esquemas, no lo ejecutó contra una base de datos. Es una instancia concreta del riesgo general que el apartado 5 del PRD ya documenta como aceptado sin garantía; crear tarea por cada instancia de un riesgo aceptado multiplica el tablero sin cerrar nada.

La tarea sigue `In Progress`: el merge de la PR es del humano.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 20:57
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cerrado el oráculo de pertenencia que quedaba abierto en el `constraint` de `hubUpdateAppById` y `hubDeleteAppById`.

**Qué fallaba.** Ambos handlers pasaban el `constraint` del cliente a `findByIdService` y ramificaban entre 404 y 200 antes de mutar nada. Con `hub.app.update` y un payload sin delta, la diferencia de respuesta contestaba a «¿pertenece esta cuenta a esta app?». Misma sonda EXISTS que T-22 cerró en las cuatro lecturas, al precio de un permiso de administración en vez del universal `hub.launchpad.access`.

**Qué se hizo.** Una llamada a la función existente `hubAssertNoAccountsReference(constraint)` como primera sentencia de `main()` en los dos handlers. Sin duplicar la lógica de recorrido. En el borrado queda 33 líneas por encima de `db.transaction`: un rechazo no abre transacción ni deja efecto.

**Evidencia.** Suite completa 256 suites / 2275 tests verdes (base 2273); `@app/hub/app` 14/179; `tsc --noEmit` EXIT 0; `hr:lint-barrels` sobre los `.ts` de backend del diff EXIT 0; Prettier limpio; espejo del packager sin deriva y `test:packager` 220/220.

La calidad de los tests se midió tres veces por tres partes distintas —ejecutor, orquestador y revisor en contexto fresco—: mutar la aserción hace fallar exactamente 2 tests, uno por handler, y vigilan también el orden, no solo el lanzamiento.

**Dos puertas en contexto fresco, ninguna del implementador.** Seguridad: vector cerrado, cero hallazgos bloqueantes, decoradores verificados leyendo su fuente. Código y conformidad: sin defectos bloqueantes, los 5 criterios PRESENTES con evidencia `fichero:línea`. De ahí salieron dos nits, corregidos: dos `as never` que `tsc` demostró innecesarios, y medio comentario que repetía el bloque de seguridad de abajo.

**Riesgo residual documentado, no introducido aquí y sin tarea por decisión:** desde `HubApp` sigue alcanzándose `application → clients → accessTokens`, con `accountId` sin enmascarar. Es preexistente, afecta igual a las cuatro lecturas, el revisor lo razonó sin ejecutarlo contra base de datos, y es una instancia del riesgo general que el apartado 5 del PRD ya acepta y documenta.

PR #179, fusionada en `9bd3832f0`.
<!-- SECTION:FINAL_SUMMARY:END -->
