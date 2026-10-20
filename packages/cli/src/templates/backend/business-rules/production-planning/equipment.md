---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/equipment
  - production-planning/process
last_updated: 2026-09-27
keywords:
  - equipment
  - equipo de producción
  - processIds
  - proceso requerido
  - required process
  - many-to-many processes
  - relación many-to-many procesos
  - isEquipmentRequired
  - proceso sin equipo
  - equipment-process pivot
paths:
  - backend/src/@app/production-planning/equipment/**
  - backend/src/@api/production-planning/equipment/**
  - backend/src/@app/production-planning/process/**
  - backend/src/@app/production-planning/equipment-process/**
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

- **BR-PROD-EQUIPMENT-002** — dispara desde `production-planning/process`, efecto sobre la
  relación pivote `equipment-process` que también cubre esta regla.

---

## BR-PROD-EQUIPMENT-002 — Un process con equipos asignados no puede dejar de requerir equipo

| Campo      | Valor                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Estado     | `active`                                                                |
| Severidad  | `blocking`                                                              |
| Origen     | retro-documentada (PRD: un process con `isEquipmentRequired = false` no puede estar cubierto por ningún equipment) |
| Trigger en | production-planning/process (actualización por id)                     |
| Efecto en  | production-planning/equipment-process (tabla pivote, solo lectura — la validación bloquea, no reconcilia) |

### Enunciado

Un `process` cuyo flag `isEquipmentRequired` pasa de `true` a `false` al actualizarlo por id no
puede seguir asignado a ningún `equipment` — si la tabla pivote `equipment-process` tiene al menos
una fila con ese `processId`, la actualización se rechaza con `400 BadRequest` y no persiste
ningún cambio. Solo se guarda la **transición** `true → false`; un `process` que ya vale
`isEquipmentRequired = false` permanece editable en cualquier otro campo aunque tenga asignaciones
de equipment preexistentes (ver "Asunciones a verificar" — 14 filas inválidas heredadas en la base
de datos de desarrollo).

### Diagrama de cascada

```
update(process, by id)
  │
  ▼
payload.isEquipmentRequired === false
  AND process.isEquipmentRequired === true (valor persistido, antes del update) ?
  │
  ├─ no ──▶ continúa el flujo normal (incluye el caso "ya es false", editable)
  ▼ sí
¿existe alguna fila en equipment-process con processId = process.id ?
  │
  ├─ sí ──▶ 400 BadRequest, no se persiste nada
  ▼ no
persiste el cambio (incluida la transición a isEquipmentRequired=false)
```

### Casos exhaustivos

| # | `process.isEquipmentRequired` (persistido) | `payload.isEquipmentRequired` | ¿Equipment asignado? | Resultado |
| - | ------------------------------------------- | ------------------------------- | ---------------------- | --------- |
| 1 | `true`                                       | `false`                          | sí                      | **rechazado** — 400 BadRequest, no se persiste nada |
| 2 | `true`                                       | `false`                          | no                      | aceptado — se persiste la transición |
| 3 | `false`                                      | (ausente, otro campo cambia)     | sí (legado inválido)    | aceptado — la transición ya no ocurre, el guard no evalúa |
| 4 | `true`                                       | (ausente, otro campo cambia)     | sí                      | aceptado — no hay transición `true → false` |
| 5 | `true`                                       | `true`                           | sí                      | aceptado — no hay transición |
| 6 | `false`                                      | `false`                          | sí (legado inválido)    | aceptado — no hay transición `true → false`, el guard no evalúa |

### Asunciones a verificar

- **[ASUNCIÓN]** La base de datos de desarrollo tiene 14 asignaciones `equipment-process` sobre
  processes con `isEquipmentRequired = false` (legado, previo a esta regla). Por eso el guard solo
  bloquea la transición `true → false`, nunca un `process` que ya vale `false`: bloquear también
  ese caso dejaría esas 14 filas legado inconsistentes sin poder editar el `process` en absoluto.

### Implementa

- `backend/src/@app/production-planning/process/application/update/production-planning-update-process-by-id.handler.ts`
  — guarda la transición antes de calcular el delta de persistencia; consulta
  `ProductionPlanningFindEquipmentProcessService` (agregado `equipment-process`, mismo BC, mismo
  módulo de composición `ProductionPlanningModule`) con `where: { processId: { eq } }, limit: 1`. El
  rechazo lanza `BadRequestException({ statusCode, message, translation })` con
  `statusCode: HttpStatus.BAD_REQUEST` (obligatorio: `HttpException.createBody` pasa el objeto
  literal sin rellenarlo, y sin él `@nestjs/apollo` no publica `extensions.originalError` — el
  frontend descarta el error y muestra el toast genérico) y
  `translation: 'production-planning.error.processEquipmentRequiredInUse'` (mismo patrón que
  `tools.error.customFieldOptionCodeImmutable`, ver
  `tools-update-custom-field-option-by-id.handler.ts`).
- `frontend/public/i18n/production-planning/en.json` y `.../es.json` — bloque `error` con la clave
  `processEquipmentRequiredInUse`, resuelta igual que `equipmentProcessesRequired` (la traducción
  del toast se resuelve en el FRONTEND vía Transloco, nunca en `backend/src/i18n/**`).
- La validación de creación/actualización de `equipment` (rechazar `processIds` que referencien un
  process con `isEquipmentRequired = false`) queda **fuera de alcance** de esta regla — solo se
  implementó el lado `process`. Ver PR #314 para el enforcement existente en el formulario de
  equipment (frontend only).

### Tests

- `backend/src/@app/production-planning/process/application/update/production-planning-update-process-by-id.handler.spec.ts`
  — casos 1, 2, 5, 6 (el payload real de la UI siempre envía `isEquipmentRequired`, ver
  `frontend/src/app/domains/admin/apps/production-planning/process/features/process-form.component.ts`),
  más `NotFoundException` cuando el process no existe.

### Reglas relacionadas

- **BR-PROD-EQUIPMENT-001** — invariante hermano en sentido inverso: `equipment` siempre necesita
  al menos un `process`; esta regla impide que un `process` sin equipo requerido conserve equipos.
- **BR-PROD-POSITION-006** — consume `isEquipmentRequired` para componer el catálogo de procesos
  disponibles en un `position`; no se modifica por esta regla.
