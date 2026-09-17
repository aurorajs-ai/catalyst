---
id: T-119
title: >-
  Corregir el desplazamiento horario de DateTimeTypeHandler.sanitize() con
  cadenas sin zona
status: Done
assignee: []
created_date: '2026-09-17 21:09'
updated_date: '2026-09-17 23:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-10
dependencies: []
references:
  - T-111
  - .backlog/docs/doc-7
priority: medium
type: bug
ordinal: 108500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `DateTimeTypeHandler.sanitize()` reinterpreta como hora local una cadena de fecha y hora que no lleva zona horaria, y la desplaza el desfase del servidor. El valor que se persiste no es el que el cliente escribió. El defecto está en el type handler, no en quien lo llama.

Evidencia: medido en el spike T-111, `.backlog/docs/doc-7`, sección 5, bloque B. Con el desfase del proceso en -120 minutos: `'2026-09-17 18:33:17'` pasa `validate()` y sale de `sanitize()` como `'2026-09-17T16:33:17.000Z'`, dos horas menos. La misma marca con `Z`, `'2026-09-17T18:33:17Z'`, sale intacta. La cadena con espacio y sin zona no es un caso raro: es la forma que produce `dayjs(...).format('YYYY-MM-DD HH:mm:ss')`, usada hoy en `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts:109-122`.

Hoy el defecto está latente en ese handler porque no lleva `@ApplySchema` y el saneado no corre. Eso deja de ser cierto con T-118, que hace pasar toda escritura por el saneado: conviene arreglarlo antes.

Hecho cuando: una cadena de fecha y hora sin zona produce el mismo instante que la misma marca con zona explícita, o se rechaza en `validate()` con un mensaje que dice qué forma se espera. La decisión entre las dos la toma una persona.

Sin línea de `Files to touch:` a propósito: el trabajo vive en `packages/core-back/`, que la guarda 1e bloquea en cola por política (SUPERVISED_ONLY_PATHS). La tarea se trabaja entera en sesión interactiva.

Test command: pnpm --filter @aurorajs.dev/core-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un test que falla con el código actual y pasa con el arreglo: `'2026-09-17 18:33:17'` deja de salir desplazado respecto a `'2026-09-17T18:33:17Z'`
- [x] #2 El test fija el desfase del proceso de forma explícita, de modo que no pasa por casualidad en una máquina en UTC
- [x] #3 Queda decidido y documentado si una cadena sin zona se interpreta como UTC o se rechaza en `validate()`, con la razón
- [x] #4 Las formas que hoy funcionan siguen funcionando: cadena con `Z`, cadena con desfase explícito y objeto `Date`, cada una con su caso de test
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
Decisión del AC#3, tomada por el humano: una cadena con hora y sin designador de zona se **rechaza** en `validate()`. Razón: el único productor de esa forma en el repositorio (`production-planning-finish-production-...handler.ts:103`) construye la hora de pared del tenant y tira la zona, así que leerla como UTC persistiría un instante equivocado en silencio. La regla mira la zona, no el separador: `2026-08-30 22:00:00+00`, la forma con la que vuelve una columna timestamp de Postgres, sigue siendo válida. `sanitize()` comparte el mismo predicado y devuelve intacto lo que `validate()` rechaza, porque `sanitizeRecord` llama a `sanitize()` aunque `validate()` ya haya apuntado el error.

Evidencia por criterio:

- AC#1 — `datetime.type-handler.spec.ts:18-22` (validate lanza) y `:82-84` (sanitize devuelve la entrada intacta). Ambos en rojo contra el código anterior.
- AC#2 — el instrumento literal es imposible: medido que mutar `process.env.TZ` dentro de este Jest es inerte, la caché de zona de V8 nunca se reinicia (`offsetNow: 0`, `intlZone: UTC` después de asignar `Europe/Madrid`). Fijar la zona exigiría un `globalSetup` para todo el paquete, un artefacto nuevo. El humano aprobó sustituirlo por una invariante independiente de la zona: el código anterior pasaba el valor por `new Date(...).toISOString()` siempre, así que nunca devolvía la entrada en ninguna zona. Medido en rojo con `TZ=UTC`. Suite verde bajo la zona local, `TZ=UTC` y `TZ=America/New_York`.
- AC#3 — decisión y razón en `datetime.type-handler.ts:49-58` y en la nota de `TYPE-HANDLERS.md`, que además recupera la fila `dateTime` que faltaba en la tabla de handlers.
- AC#4 — `Z` en `spec:36-38` y `:86-90`; desfase explícito en `spec:44-50`, `:92-96` y `:98-102`; objeto `Date` en `spec:64-67`, más el caso de `Date` inválido en `:104-107`.

Puertas de calidad: un juez ciego (sin BLOCKER ni CRITICAL, los cuatro criterios presentes) y `/code-review medium` (dos hallazgos bajos). Suite completa del paquete: 1000 tests, 61 suites, en verde.

Hallazgos aplazados, todos sin incidente detrás y con entrada fabricada a mano, ninguno emitido por nada del sistema:

- `HAS_ZONE_DESIGNATOR` distingue mayúsculas, así que una `z` minúscula se rechaza aunque V8 la lea como UTC.
- Formas que `Date.parse` acepta fuera del ancla ISO con ceros (`2026-9-7`, `09/17/2026 18:33:17`, `+002026-09-17T18:33:17`) siguen leyéndose en la zona del servidor. Documentado en el JSDoc del handler.
- La fila `timestamp` de `TYPE-HANDLERS.md` sigue describiendo un `format()` que ya no existe. Fuera del alcance de esta tarea.
PR: https://github.com/avvale/aurora-catalyst/pull/253

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva, worktree `task/T-119`
- **Resultado del intento 1:** mergeado
- **Rondas de corrección:** 2 — revisor: un juez ciego (`judgment-day`) más `/code-review medium`
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: decisión (rechazar la cadena sin zona en vez de leerla como UTC; aceptar una invariante sin fijación de zona para el AC#2)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** ~75 min, de `In Progress` al merge
- **Fuente:** PR #253
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 23:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
