---
bounded_contexts:
  - biller
aggregates:
  - biller/billing-cycle
  - biller/customer
  - biller/billing-run
last_updated: 2026-09-15
keywords:
  - ciclo de facturación
  - billing cycle
  - maestro de ciclos
  - grupo de clientes
  - GENERAL
  - ciclo por defecto
paths:
  - cliter/biller/billing-cycle.aurora.yaml
  - cliter/biller/customer.aurora.yaml
  - backend/src/@app/biller/billing-cycle/
  - backend/src/@app/biller/shared/services/biller-billing-cycle.seeder.ts
---

# Reglas de negocio — `biller/billing-cycle`

El ciclo de facturación agrupa clientes. Es un maestro del contexto `biller`, y toda ejecución de
facturación factura los clientes de exactamente un ciclo.

---

## BR-BILLER-031 — El ciclo de facturación es un maestro y todo cliente pertenece exactamente a uno; los clientes sin ciclo asignado pertenecen a GENERAL

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-15-add-biller-billing-cycle-master/proposal.md` |
| Trigger en | biller/customer, biller/billing-run (crear, actualizar la referencia)  |
| Efecto en  | biller/billing-cycle (guarda de borrado, por id y masivo)              |

### Enunciado

El ciclo de facturación es un maestro. Todo cliente pertenece exactamente a uno, por clave ajena
obligatoria; los que no traían ciclo del CRM pertenecen a `GENERAL`. La integridad vive en la capa de
aplicación: la escritura rechaza un ciclo inexistente y el borrado rechaza un ciclo referenciado.

### Diagrama de cascada

```
escritura en customer o billing-run (create/update) con billingCycleId
  |
  v
findBillingCycleByIdService(billingCycleId)
  |
  +--> no existe --> NotFoundException; nada se escribe
  |
  v  existe (activo o no: la escritura no exige isActive)
  se acepta la escritura

borrar billing-cycle(id) [o borrado masivo]
  |
  v
getCustomersService({billingCycleId: id}) + getBillingRunsService({billingCycleId: id})  (en paralelo)
  |
  +--> algun customer o run lo referencia --> ConflictException; el ciclo NO se borra
  |
  v  nadie lo referencia
  se borra el ciclo
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Crear un `customer` con `billingCycleId` que ningún ciclo tiene | Se rechaza con `NotFoundException`; no se inserta la fila |
| 2 | Crear varios `customer` en un lote, y al menos un ciclo referenciado no existe | Se rechaza el lote ENTERO, nombrando los ids que faltan; se valida cada ciclo DISTINTO del lote en una sola llamada, no una por fila |
| 3 | Mover un `customer` existente a un ciclo que no existe | Se rechaza; el cliente conserva su ciclo anterior |
| 4 | Actualizar un `customer` sin tocar `billingCycleId` | No se comprueba el ciclo en absoluto: la guarda solo corre cuando la escritura mueve el ciclo |
| 5 | Crear o mover un `customer` a un ciclo que existe pero está `isActive: false` | Se acepta: la guarda comprueba existencia, nunca el flag activo — un cliente puede legítimamente estar en un ciclo luego desactivado |
| 6 | Crear o actualizar un `billing-run` (CRUD directo, no el lanzamiento) con `billingCycleId` inexistente | Se rechaza igual que en `customer`, por el mismo motivo: sin esta guarda un run quedaría apuntando a un ciclo que no existe |
| 7 | Borrar un `billing-cycle` referenciado por al menos un `customer` | Se rechaza con `ConflictException` que cuenta clientes y runs; el ciclo sigue existiendo |
| 8 | Borrar un `billing-cycle` que ningún cliente referencia pero sí algún `billing-run` | Se rechaza igual: un run cuyo ciclo desaparece no podría reportar qué facturó |
| 9 | Borrar un `billing-cycle` que nadie referencia | Se borra |
| 10 | Borrado masivo (`deleteBillingCycles`) que incluye al menos un ciclo referenciado | Se rechaza el LOTE completo; no se borra ningún ciclo del lote, aunque otros no estuvieran referenciados |
| 11 | El boot encuentra la tabla de ciclos vacía o parcialmente sembrada | Crea `C01` y `GENERAL` fila a fila, decidiendo por el id fijo de cada uno; una fila ya existente nunca se toca (sobrevive el nombre o el `isActive` que el operador haya editado) |
| 12 | La migración encuentra clientes y runs con el código de cliente `billing_cycle`/`cycle` existente | Cada fila pasa a referenciar la fila de ciclo cuyo `code` coincide; una fila sin código (o cuyo código no casa con ningún ciclo) pasa a referenciar `GENERAL` |

### Implementa

- `cliter/biller/billing-cycle.aurora.yaml:27-32` — `code`, único: la clave natural contra la que se
  resuelven clientes y runs.
- `cliter/biller/customer.aurora.yaml:108-111` — `billingCycleId`, `type: id`, `nullable: false`: la
  referencia obligatoria (todo cliente pertenece exactamente a un ciclo).
- `backend/src/@app/biller/customer/application/create/biller-create-customer.handler.ts:29-37` —
  existencia del ciclo antes de crear el cliente (caso 1); el comentario explica por qué un ciclo
  inactivo se acepta aquí.
- `backend/src/@app/biller/customer/application/create/biller-create-customers.handler.ts:24-37` —
  validación por lote de los ids DISTINTOS referenciados (caso 2).
- `backend/src/@app/biller/customer/application/update/biller-update-customer-by-id.handler.ts:36-47` —
  la comprobación corre SOLO cuando `payload.billingCycleId` está presente (casos 3 y 4).
- `backend/src/@app/biller/customer/application/update/biller-update-customers.handler.ts:31-41` —
  mismo patrón en la actualización por lote.
- `backend/src/@app/biller/billing-run/application/create/biller-create-billing-run.handler.ts:29-38` —
  la misma guarda para el alta directa de `billing-run` (caso 6), separada de la validación de
  actividad que hace el lanzamiento (BR-BILLER-028).
- `backend/src/@app/biller/billing-run/application/create/biller-create-billing-runs.handler.ts:24-37` —
  la misma guarda por lote.
- `backend/src/@app/biller/billing-run/application/update/biller-update-billing-run-by-id.handler.ts:36-46` —
  la misma guarda en la actualización, solo cuando el `billingCycleId` cambia.
- `backend/src/@app/biller/billing-cycle/application/delete/biller-delete-billing-cycle-by-id.handler.ts:40-53` —
  la guarda de borrado por id: consulta clientes y runs referenciantes en paralelo y rechaza si hay
  alguno (casos 7, 8, 9).
- `backend/src/@app/biller/billing-cycle/application/delete/biller-delete-billing-cycles.handler.ts:76-92` —
  la misma guarda para el borrado masivo, sobre el lote entero (caso 10).
- `backend/src/@app/biller/shared/services/biller-billing-cycle.seed.ts:12-25` —
  `BILLER_DEFAULT_BILLING_CYCLES`: los ids fijos de `C01` y `GENERAL`, los mismos que escribe el
  backfill de la migración.
- `backend/src/@app/biller/shared/services/biller-billing-cycle.seeder.ts:25-54` — crea solo el
  default que falta, decidiendo por su id fijo; nunca pisa una fila ya existente (caso 11).
- `backend/src/database/migrations/drizzle/20260914212920_add-biller-billing-cycle-master/migration.sql:20-45` —
  el backfill: inserta `C01`/`GENERAL` con id fijo y después resuelve `billing_cycle_id` de cada
  cliente y run por coincidencia de código, con `GENERAL` como destino cuando no hay coincidencia
  (caso 12).

### Tests

- `backend/src/@app/biller/customer/application/create/biller-create-customer.handler.spec.ts:41` —
  `'refuses a customer that references a billing cycle no cycle row carries, and creates nothing'`.
- `...handler.spec.ts:53` — `'accepts a customer whose billing cycle exists, even when that cycle is inactive'`.
- `backend/src/@app/biller/customer/application/create/biller-create-customers.handler.spec.ts:42` —
  `'refuses the whole batch when ANY referenced billing cycle does not exist, and creates nothing'`.
- `...handler.spec.ts:54` — `'validates every DISTINCT billing cycle referenced across the batch in one call'`.
- `backend/src/@app/biller/customer/application/update/biller-update-customer-by-id.handler.spec.ts:36` —
  `'refuses moving a customer to a billing cycle no cycle row carries, and updates nothing'`.
- `...handler.spec.ts:49` — `'accepts moving a customer to a billing cycle that exists, even when that cycle is inactive'`.
- `...handler.spec.ts:58` — `'does not check the billing cycle at all when the update leaves it untouched'`.
- `backend/src/@app/biller/customer/application/update/biller-update-customers.handler.spec.ts:27` —
  `'refuses moving the whole matched batch onto a billing cycle no cycle row carries, and updates nothing'`.
- `backend/src/@app/biller/billing-run/application/create/biller-create-billing-run.handler.spec.ts:39` —
  `'refuses a billing run that references a billing cycle no cycle row carries, and creates nothing'`.
- `backend/src/@app/biller/billing-run/application/update/biller-update-billing-run-by-id.handler.spec.ts:33` —
  `'refuses moving a billing run to a billing cycle no cycle row carries, and updates nothing'`.
- `backend/src/@app/biller/billing-cycle/application/delete/biller-delete-billing-cycle-by-id.handler.spec.ts:43` —
  `'deletes a billing cycle referenced by no customer and no run'`.
- `...handler.spec.ts:60` — `'refuses to delete a billing cycle referenced by a customer, and leaves it intact'`.
- `...handler.spec.ts:69` — `'refuses to delete a billing cycle referenced only by a run, and leaves it intact'`.
- `backend/src/@app/biller/billing-cycle/application/delete/biller-delete-billing-cycles.handler.spec.ts:57` —
  `'refuses the whole batch when one matched cycle is still referenced by a customer'`.
- `...handler.spec.ts:71` — `'refuses the whole batch when one matched cycle is still referenced only by a run'`.
- `backend/src/@app/biller/shared/services/biller-billing-cycle.seeder.spec.ts:35` —
  `'creates the missing default when the table only holds the other one'`.
- `...seeder.spec.ts:45` — `'leaves an edited default row untouched, because presence is decided on id alone'`.
- `...seeder.spec.ts:56` — `'recreates a single deleted default and leaves the other default untouched'`.

El caso 12 (backfill de la migración) no tiene test propio: es SQL ejecutado una vez sobre el dataset
entregado, fuera del alcance de los tests unitarios de este módulo. Lo que sí está verificado es el
mecanismo del que depende — los dos ids fijos que el seeder reutiliza (caso 11) y que el propio
`migration.sql` inserta antes de resolver las referencias.

### Reglas relacionadas

- **BR-BILLER-004** — vive en [`tariff.md`](./tariff.md) y aplica la misma política de sembrado
  (crear lo que falta, no tocar lo que existe) que el caso 11 de esta regla.
- **BR-BILLER-028** — la ejecución referencia el ciclo que esta regla protege; su validación de
  actividad (`isActive`) en el lanzamiento es adicional a la existencia que aquí se exige.

