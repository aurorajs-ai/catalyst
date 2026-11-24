---
id: T-64
title: >-
  Resolver el conflicto entre el descarte de columnas derivadas y el rechazo de
  elementos null que deja main en rojo
status: Done
assignee: []
created_date: '2026-09-11 11:30'
updated_date: '2026-09-12 09:46'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
milestone: m-2
dependencies: []
references:
  - T-29
  - T-54
priority: high
type: bug
ordinal: 43500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`main` está EN ROJO desde el 2026-09-09. Medido en un main limpio, 2026-09-11: `pnpm --filter aurora-back test` reporta 2232/2233, siendo el único fallo `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:182` — "strips a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)".

ESTO BLOQUEA TODA TAREA DE BACKEND, no solo la que lo encontró. El close del dispatcher ejecuta el test command declarado de cada tarea, y para una tarea de backend eso es la suite ENTERA. T-54 gastó sus tres intentos de dispatch y los agotó contra este fallo, sin haber cambiado nada en `iam/account`. Hasta que esto esté en verde, ningún intento de backend puede cerrar.

LA CAUSA, verificada. El commit `b74abed68` (T-29, 2026-09-09) añadió el rechazo de elementos null/undefined a `ArrayTypeHandler`. `dTenants` es `type: 'array'`, así que un payload que lleve `['tenant-a', null, 'tenant-b']` ahora lanza `BadRequestException` desde `sanitizeRecord`.

EL CONFLICTO ES DE ORDEN, no de corrección. Chocan dos decisiones deliberadas:
- `iam-update-account-by-id.handler.ts:181-189` desestructura `dApplicationCodes` / `dPermissions` / `dTenants` fuera del payload. Son columnas de SALIDA DERIVADA que nunca deben llegar desde un cliente; el comentario in situ cita un incidente de corrupción de datos en producción sobre `dTenants` como la razón. El comportamiento elegido es un descarte SILENCIOSO.
- La regla de T-29 rechaza un elemento null dentro de una columna de tipo array, en voz alta, con un 400.
`@Sanitize` se ejecuta ANTES del cuerpo del handler, así que la regla del array ve el campo primero y el descarte nunca ocurre. La consecuencia práctica: un cliente convierte un campo que antes se ignoraba en un 400 con solo poner un `null` dentro.

LO QUE NO VA A FUNCIONAR, ya medido — no gastar el intento redescubriéndolo. Declarar las tres columnas como `readonly` es el movimiento obvio y NO restaura el comportamiento anterior: `sanitize-record.function.ts:86` RECHAZA un campo readonly (`buildReadonlyFieldRejectedMessage`), no lo descarta, así que la respuesta sigue siendo un 400 y el spec sigue fallando. El generador sí soporta `readonly` desde el YAML (`property-mappers.ts:700`), y `blueprint/iam/account.aurora.yaml` no declara ninguno hoy — así que esto también sería un cambio schema-first, no un edit a mano: `iam-account.field-schema.ts` lleva la cabecera `@aurora-catalyst-generated`.

EL DISEÑO ESTÁ ABIERTO — por eso la tarea es `path:sdd`. Sopesar al menos estas opciones, y decidir QUÉ comportamiento es el correcto antes de tocar código:
- Descartar las columnas derivadas antes de que `@Sanitize` las vea, de modo que se mantenga el contrato documentado del handler.
- Aceptar el nuevo comportamiento y reescribir el spec para que espere el 400. Anotar lo que esto concede: un 400 confirma a quien llama que la columna existe, mientras que el descarte silencioso no le decía nada. El incidente de producción es el argumento en contra.
- Un tercer estado de field-schema ("present for output typing, stripped on input without error"). APLICA LA ARCHITECTURAL ARTIFACT GATE: eso es una categoría nueva en el contrato de field-schema. Presentar el caso y ESPERAR el consentimiento humano explícito; nunca crearlo por iniciativa propia.

APLICA LA SECURITY GATE. El diff toca el saneamiento de entrada en una ruta cuyo propio comentario registra un incidente de corrupción de datos en producción, y uno de los diseños candidatos cambia lo que un llamante no autenticado puede aprender a partir de un error. Ejecutar `/security-review` en contexto limpio antes del gate de verificación del tier.

DISCIPLINA DE ALCANCE. Las otras 17 aserciones de ese fichero de spec pasan. Sea cual sea el diseño, no debilitar una aserción que ya pasa para que la que falla se ponga en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- packages/core-back/src/modules/type-handlers/
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- backend/src/@app/iam/account/domain/iam-account.field-schema.ts
- blueprint/iam/account.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm --filter aurora-back test está en verde en la rama: 2233/2233, sin ninguna aserción debilitada o eliminada de iam-update-account-by-id.handler.spec.ts
- [x] #2 El comportamiento elegido para una columna derivada suministrada por el cliente se enuncia en una frase y se justifica frente a los dos diseños rechazados, incluyendo qué concede cada uno a quien llama y sondea la existencia de la columna
- [x] #3 Un test cubre directamente el caso en conflicto: una columna derivada que lleva un elemento null, que verifica el comportamiento elegido, y que falla si el comportamiento se revierte
- [x] #4 la suite de tests propia de packages/core-back pasa, y ningún otro módulo cambia su comportamiento de saneamiento en silencio (verificado por la suite completa de backend de arriba)
- [x] #5 /security-review se ejecuta en contexto limpio y sus hallazgos confirmados se corrigen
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
2026-09-12 SDD interactivo, change reject-client-supplied-derived-account-columns, opcion D (readonly schema-first). AC1: pnpm --filter aurora-back test 2241/2241 (base 2233 + 8 nuevos), cuatro aserciones de descarta pasan a rechaza-con-mensaje, ninguna otra cambia. AC2: design.md D1 enuncia y justifica frente a A/B/C con el analisis de sondeo. AC3: tests con null en by-id y bulk asertan 'dTenants: property is readonly'; medido rojo (4 fallos) al quitar readonly. AC4: core-back 908/908, diff vacio. AC5: /security-review sin hallazgos, 11 caminos. Conformidad spec PASS (hallazgos aplicados); judgment-day APPROVED tras 1 fix + 1 re-jurada. Hallazgo extra cerrado: el bulk-update persistia dPermissions del cliente. Seguimiento generador sin tarea: payload bulk-create, dPermissions any, seccion barrel, JSDoc payload-types.

PR: https://github.com/avvale/aurora-catalyst/pull/158
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-12 03:08
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-64/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Opción D aplicada: las columnas derivadas dApplicationCodes/dPermissions/dTenants son readonly en el YAML; salen del contrato público de escritura y un valor del cliente se rechaza con 400 en las tres operaciones. Cierra además la escalada de privilegios del bulk-update. PR #158 fusionada. Bloqueada por el vigilante de huérfanos a las 03:08 UTC mientras la PR estaba abierta (sesión interactiva sin latido): corregido a mano.
<!-- SECTION:FINAL_SUMMARY:END -->
