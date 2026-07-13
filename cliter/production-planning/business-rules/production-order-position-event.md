---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/production-order-position-event
last_updated: 2026-07-13
keywords:
  - production order position event
  - evento de producción
  - delete event
  - borrar evento
  - create event
  - crear evento
  - finish event
  - finalizar evento
paths:
  - backend/src/@app/production-planning/production-order-position-event/**
  - backend/src/@api/production-planning/production-order-position-event/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/**
---

# Reglas de Production Order Position Event

> **Catálogo importado verbatim del repo legacy `aurora` (2026-07-13, change
> `add-production-planning-bc`)**: identificadores y semántica preservados; las
> secciones `### Implementa` y `### Tests` citan el código portado a catalyst.

> **Glosario**:
>
> - **Event**: actividad registrada sobre un position. Estados: `IN_PROGRESS`,
>   `DONE`. Documenta procesos productivos concretos (pesado, condicionado,
>   etc.) ejecutados sobre un lote.

> Este archivo contiene las reglas atómicas propias del evento. Las cascadas en
> las que el evento es **trigger** o **paso intermedio** viven en los
> archivos de los agregados donde se observa el invariante final, según la
> convención del catálogo.

---

## Cascadas que dispara este agregado

- **`create(event)`** → ver **BR-PROD-HEADER-001** (cascada de IN_PROGRESS al
  crear el primer evento) y **BR-PROD-POSITION-003** (sello de
  `position.startDate`); viven en
  [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).
- **`delete(event)`** → ver **BR-PROD-HEADER-002** (revert por borrado del
  último evento) y **BR-PROD-POSITION-004** (reset de `position.startDate`);
  viven en [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).
- **`finish(event)`** (transición `IN_PROGRESS → DONE`) → ver
  **BR-PROD-HEADER-003** (cascada de ON_HOLD), **BR-PROD-HEADER-004**
  (acumulación de duración) y **BR-PROD-POSITION-001** (acumulación de pesos);
  viven en [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).

---

## BR-PROD-EVENT-001 — Causa identificable obligatoria al finalizar con typeStop = ISSUE

| Campo     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                             |
| Severidad | `blocking`                                                                           |
| Origen    | `openspec/changes/archive/2026-05-05-persist-issue-type-on-finish-event/proposal.md` (repo legacy) |

### Enunciado

Al finalizar un evento con `typeStop = ISSUE` mediante la mutación
de finish-production, el payload MUST incluir
`issueTypeId` informado o `observations` con texto no vacío. Cuando ambos
son nulos o vacíos, el handler rechaza la operación con
`BadRequestException` antes de aplicar las cascadas posteriores
(BR-PROD-HEADER-003, BR-PROD-HEADER-004, BR-PROD-POSITION-001), de modo
que el agregado nunca queda con un evento `DONE` cuyo motivo de incidencia
sea irrecuperable. El backend ignora cómo el cliente alcanza la
combinación válida; el diálogo `finish-event-dialog` del frontend la produce
únicamente vía la opción "Otras" del selector de tipos de incidencia, que
activa el campo de observaciones.

### Casos exhaustivos

| #   | `typeStop`        | `issueTypeId` | `observations`     | Resultado                                                  | Origen UI típico                              |
| --- | ----------------- | ------------- | ------------------ | ---------------------------------------------------------- | --------------------------------------------- |
| 1   | ISSUE             | informado     | cualquiera         | aceptado, persiste `issueTypeId`, ejecuta cascadas         | tipo predefinido en el selector               |
| 2   | ISSUE             | null          | no vacío           | aceptado, `issueTypeId` queda null, ejecuta cascadas       | sentinel "Otras" del selector                 |
| 3   | ISSUE             | null          | vacío / whitespace | **rechazado** con `BadRequestException`, sin persistir     | no alcanzable hoy desde UI; defensa en backend |
| 4   | PROCESS_COMPLETED | cualquiera    | cualquiera         | aceptado, BR no aplica                                     | botón "Proceso completado"                    |
| 5   | WORK_STOP         | cualquiera    | cualquiera         | aceptado, BR no aplica                                     | botón "Parada de trabajo"                     |
| 6   | OTHER             | cualquiera    | cualquiera         | aceptado, BR no aplica (`OTHER` rama paralela del diálogo) | botón "Otro"                                  |

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts`
  — invocación de la guard `assertIssueOrFreeFormCause(payload)` como primer
  paso de `main()`, antes de cualquier mutación del flujo de cascadas; el
  método privado comprueba `typeStop === ISSUE`, evalúa `issueTypeId != null`
  y `observations.trim().length > 0`, y lanza `BadRequestException` cuando
  ambas condiciones fallan. Cita `@rule BR-PROD-EVENT-001` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts`
  — la suite TDD cubre la matriz completa: caso 1 (issueTypeId persistido),
  caso 2 (observations no vacío sin issueTypeId), caso 3 (rechazo sin
  persistir, incluida la variante whitespace-only) y casos 4-6
  (PROCESS_COMPLETED / WORK_STOP / OTHER no aplican la guard).
- El frontend replica la restricción en
  `frontend/src/app/domains/admin/apps/production-planning/shared` (diálogo
  `finish-event-dialog`: la opción ISSUE exige issueType u observaciones),
  pero la defensa autoritativa es la del backend.
