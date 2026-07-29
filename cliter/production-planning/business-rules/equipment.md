---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/equipment
last_updated: 2026-07-16
keywords:
  - equipment
  - equipo de producción
  - processIds
  - proceso requerido
  - required process
  - many-to-many processes
  - relación many-to-many procesos
paths:
  - backend/src/@app/production-planning/equipment/**
  - backend/src/@api/production-planning/equipment/**
  - frontend/src/app/domains/admin/apps/production-planning/equipment/**
  - frontend/public/i18n/production-planning/**
---

# Reglas de Equipment

> **Glosario**:
>
> - **Equipment**: máquina o recurso físico usado en un proceso productivo. Puede ser `MOBILE`
>   o `STATIONARY`, y está asignado a un `productionCenter` y opcionalmente a una `room`.
> - **Process**: proceso productivo concreto que un equipment puede ejecutar (relación
>   many-to-many `equipment.processes`, tabla pivote `equipment-process`).
> - **processIds**: campo de escritura (`string[]` en create, `Nullable<string[]>` en update)
>   que el handler traduce en filas de la tabla pivote. No es una columna real de
>   `equipment` — no existe en `ProductionPlanningEquipmentFieldSchema` y por tanto no lo cubre
>   `@ApplySchema`.

---

## BR-PROD-EQUIPMENT-001 — Un equipment debe tener al menos un proceso asignado

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | implementada a mano como plan interino (ver "Nota de implementación")  |
| Trigger en | `production-planning/equipment` (creación y actualización)             |
| Efecto en  | `production-planning/equipment.processes` (tabla pivote `equipment-process`) |

### Enunciado

Un `equipment` debe tener siempre al menos un `process` asignado:

- **En creación**: el payload debe traer `processIds` con al menos un elemento. Un payload sin
  `processIds` (ausente) o con `processIds: []` se rechaza con `400 BadRequest`.
- **En actualización**: `processIds` es opcional — su ausencia significa "no tocar los procesos
  actuales" y es válida. Pero si el campo está **presente**, no puede ser un array vacío: un
  `processIds: []` se rechaza con `400 BadRequest`, porque la reconciliación de la tabla pivote
  lo interpretaría como "borrar todos los procesos asignados", dejando el equipment sin ninguno.

### Nota de implementación (2026-07-16, actualizada 2026-07-17)

**[SUPERSEDIDA 2026-07-17]** La versión inicial de esta regla se implementó **a mano** (guardas
explícitas en los handlers de create y update) como **plan interino**, porque el CLI no soportaba
declarar una relación `many-to-many` como obligatoria. Ese soporte llegó con el change
`openspec/changes/archive/2026-07-17-enforce-required-many-to-many-relationships` (+ `ArrayTypeHandler`
con `rules.minLength` en `aurora-core-back`), y el módulo se regeneró con él: las guardas manuales se
retiraron y hoy el invariante es **100% declarativo**:

- El YAML declara `nullable: false` en la relación `processes`.
- El `FieldSchema` generado emite la entry hermana
  `{ name: 'processIds', type: 'array', nullable: false, rules: { minLength: 1, translationKey: 'production-planning.error.equipmentProcessesRequired' } }`.
- `@ApplySchema` (vía `ArrayTypeHandler` de core-back) rechaza con `400 BadRequest` estructurado
  y `translation`, que el extractor GraphQL del frontend traduce en el toast.
- La **presencia** de `processIds` en el create la exige el propio contrato GraphQL
  (`processIds: [ID!]!`), no el handler.

Dos matices de comportamiento respecto a la guarda interina: el caso "ausente en create" lo
rechaza la capa GraphQL (error de validación del input, no un 400 del handler — el resultado
neto para el cliente sigue siendo el rechazo), y `null` en update pasa a **rechazarse** (antes se
ignoraba silenciosamente): con `nullable: false` en la entry, `null` ya no puede colarse como
pseudo-borrado. El invariante de negocio no cambia; cambia la capa que lo aplica.

### Diagrama de cascada

```
create(equipment)
  │
  ▼
payload.processIds tiene ≥1 elemento ?
  │
  ├─ no ──▶ 400 BadRequest (translation: production-planning.error.equipmentProcessesRequired)
  ▼ sí
persistir equipment + reconciliar pivote con processIds

update(equipment, by id)
  │
  ▼
payload.processIds está presente ?
  │
  ├─ no (undefined) ──▶ OK, no se toca la relación
  │
  ▼ sí
payload.processIds.length === 0 ?
  │
  ├─ sí ──▶ 400 BadRequest (translation: production-planning.error.equipmentProcessesRequired)
  ▼ no
persistir cambios + reconciliar pivote con processIds
```

### Casos exhaustivos

| # | Operación | `processIds` en el payload | Resultado                                                        |
| - | --------- | --------------------------- | ------------------------------------------------------------------ |
| 1 | create    | ausente (`undefined`)       | **rechazado** — error de validación GraphQL (`processIds: [ID!]!` es no-null en el input) |
| 2 | create    | `[]`                        | **rechazado** — 400 BadRequest (FieldSchema `rules.minLength: 1`)  |
| 3 | create    | `['uuid-1']`                | aceptado — se persiste el equipment y el vínculo pivote            |
| 4 | update    | ausente (`undefined`)       | aceptado — no se toca la relación existente                        |
| 5 | update    | `null`                      | **rechazado** — 400 BadRequest (la entry es `nullable: false`; antes del 2026-07-17 el repositorio lo ignoraba) |
| 6 | update    | `[]`                        | **rechazado** — 400 BadRequest (limpiaría todos los procesos)      |
| 7 | update    | `['uuid-1']`                | aceptado — se reconcilian los vínculos pivote (altas + bajas)      |

### Asunciones a verificar

- **[RESUELTA 2026-07-17]** La antigua asimetría `null` vs `undefined` en update (el repositorio
  ignoraba `null` silenciosamente) desapareció al pasar la validación a FieldSchema: la entry
  `processIds` es `nullable: false`, así que `null` explícito se rechaza con 400 (caso 5).
  `undefined` (clave ausente) sigue siendo el único "no tocar la relación".

### Implementa

- `cliter/production-planning/equipment.aurora.yaml` — `processes.nullable: false` es la
  declaración fuente del invariante (el generador emite todo lo demás).
- `backend/src/@app/production-planning/equipment/domain/production-planning-equipment.field-schema.ts`
  — entry generada `{ name: 'processIds', type: 'array', nullable: false, rules: { minLength: 1, translationKey: 'production-planning.error.equipmentProcessesRequired' } }`;
  `@ApplySchema` la aplica en los handlers de create y update.
- `packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts` — valida
  `rules.minLength` y lanza el error estructurado con la `translation` (runtime compartido).
- `backend/src/@api/production-planning/equipment/graphql/production-planning-equipment.graphql`
  — `processIds: [ID!]!` en el input de create (presencia obligatoria a nivel de contrato GraphQL)
  y `processes: [ProductionPlanningProcess]` nullable en la navegación.
- `backend/src/@app/production-planning/equipment/application/{create,update}/…handler.spec.ts`
  — specs que fijan los 7 casos de la tabla contra el pipeline real (el decorador se dispara en
  el TestingModule).
- `frontend/src/app/domains/admin/apps/production-planning/equipment/features/equipment-form.component.ts`
  — el formulario ya declara `required(path.processIds)` + `minLength(path.processIds, 1)` sobre
  el control `hlm-select-multiple` (Signal Forms), mostrando el error vía las claves globales
  `Validations.Required` / `Validations.MinLength` — no requirió cambios para esta regla.
- `frontend/public/i18n/production-planning/en.json` y `.../es.json` — bloque `error` con la
  clave `equipmentProcessesRequired`, resuelta como `production-planning.error.equipmentProcessesRequired`.
  **La traducción del toast del backend se resuelve en el FRONTEND** (Transloco lee
  `frontend/public/i18n/**`; `app.config.ts` usa `scopes: { keepCasing: true }`, por lo que el
  scope del BC se referencia en kebab, `production-planning.`, nunca `productionPlanning.`). El
  loader `nestjs-i18n` del backend (`backend/src/i18n/**`) es exclusivo del mailer y nunca
  interviene en este camino de error — no crear claves ahí para este flujo (precedente:
  `reporting.error.invalidCategoryColor` sigue el mismo patrón, ver
  `reporting-assert-valid-color.function.ts`).

### Tests

- `backend/src/@app/production-planning/equipment/application/create/production-planning-create-equipment.handler.spec.ts`
  — cubre los casos 1-3 de la tabla.
- `backend/src/@app/production-planning/equipment/application/update/production-planning-update-equipment-by-id.handler.spec.ts`
  — cubre los casos 4-7 de la tabla, incluida la verificación explícita de que el guard lanza
  `BadRequestException` (no `NotFoundException`) para `processIds: []`.

### Reglas relacionadas

- Ninguna otra regla activa afecta hoy al agregado `equipment`.
