---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/position-event
last_updated: 2026-07-05
keywords:
  - eventos de posición
  - position events
  - append-only
  - serie inmutable
  - immutable series
  - ADR-011
  - operaciones parciales
  - partial operations
  - corrección administrativa
  - administrative correction
paths:
  - cliter/gap-finder/position-event.aurora.yaml
  - backend/src/@app/gap-finder/position-event/**
---

# Reglas de GapFinderPositionEvent

> **Glosario**:
>
> - **Evento de posición**: cada operación (ENTRY/ADD/TRIM/EXIT) sobre una posición es una fila nueva e inmutable; la posición se reconstruye de su serie de eventos, no al revés (ADR-011).

---

## BR-GAPFINDER-002 — Los eventos de posición son append-only: nunca se actualizan ni se borran (ADR-011 del PRD)

| Campo     | Valor                                                               |
| --------- | ------------------------------------------------------------------- |
| Estado    | `active`                                                            |
| Severidad | `informational`                                                     |
| Origen    | `openspec/changes/archive/2026-07-05-add-gap-finder-bc/proposal.md` |

### Enunciado

Un evento de posición registrado no se edita: cada compra, ampliación, recorte o venta es una fila nueva, y la corrección de un evento mal registrado se hace por borrado administrativo + re-registro, nunca por mutación. Modelar eventos (y no campos `entry_price`/`exit_price` en position) es lo que permitirá operaciones parciales sin migración (ADR-011).

### Casos exhaustivos

| #   | Operación sobre un evento                          | ¿Disponible en la API generada?        | Resultado                                                                |
| --- | -------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------ |
| 1   | `create` (registrar operación)                     | Sí                                     | Permitida — es la única vía de entrada de datos                           |
| 2   | `update` / `upsert` / `updateAndIncrement` (bulk)  | No — excluidas del esquema             | Imposible: los endpoints no existen                                       |
| 3   | `updateById`                                       | Sí (limitación del CLI, ver Asunciones) | Convención de datos: NO debe usarse; enforcement con el motor (Fase 3)    |
| 4   | `delete` administrativo                            | Sí                                     | Reservado a corregir un evento mal registrado (borrar + re-registrar, D6) |

### Asunciones a verificar

- **[ASUNCIÓN]**: `updateById` sigue existiendo en la API generada porque el CLI aún no soporta excluirla (nota D6 en el propio YAML). Mientras tanto, el append-only de este agregado es convención de datos, no enforcement runtime — por eso la severidad es `informational`. Cuando el CLI soporte excluir `updateById` (o el motor añada guard runtime), reevaluar a `blocking`.

### Implementa

- `cliter/gap-finder/position-event.aurora.yaml:97-106` — `excludedOperations` elimina `update`, `updateAndIncrement` y `upsert` (además de las agregaciones bulk) de la API generada.
- `cliter/gap-finder/position-event.aurora.yaml:15-16` — la descripción del módulo declara la serie append-only, el rol del delete administrativo y la nota D6 sobre `updateById`.

### Tests

No hay tests hand-written: el enforcement actual es la ausencia de endpoints (excluidos en generación) y, para `updateById`, la regla es convención de datos. El motor de cálculo (Fase 3) traerá el guard runtime y sus tests.

### Reglas relacionadas

- **BR-GAPFINDER-003** — mismo patrón append-only (ADR-004) en los vintages de estimaciones, con la misma limitación D6 sobre `updateById`.
