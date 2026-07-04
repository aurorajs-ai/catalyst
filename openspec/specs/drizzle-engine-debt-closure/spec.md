# drizzle-engine-debt-closure Specification

## Purpose

F1 through F4 shipped the Drizzle engine while accumulating a small, known ledger of INFO-level follow-ups and one engine defect discovered late — during the F4 smoke test — that no later change was ever going to pick up on its own. This is the program's last chance to settle that ledger before the closing major ships: some items have a real fix with a reasonable return (a multi-relation crash in the relation assembly, an asymmetric guard between join validation and relation collection, a numeric-coercion gap in grouped aggregation, and a base repository that was only ever covered indirectly through its subclasses), so those get fixed under TDD and gain a dedicated regression test each. Everything else — order-by-relation for TO-MANY relations, `keysetPaginate`/`getRaw` with zero consumers, and UPSERTED auditing with empty old/new deltas — has no reasonable return on implementation effort right now, so instead of being implemented it gets explicitly re-labeled as a permanent limitation with its rationale, closing the ambiguity of "is this still open debt?" for good.

## Requirements

### Requirement: Fix del crash multi-relación (`targetTable`)

El motor Drizzle SHALL cargar varias relaciones simultáneas en una misma query sin lanzar `Cannot read properties of undefined (reading 'targetTable')` en `buildRelationalQuery`. La raíz MUST investigarse en la ensambladura de relaciones (`resolveRelationsContext` / el paso del bloque `relations` a RQB v2), distinta de la limitación ya documentada de order-by-relation. El fix MUST cubrirse con un test que reproduzca el crash exacto (varias relaciones a la vez, p. ej. `{user,client,roles,tenants}`) y verifique que todas cargan.

#### Scenario: Varias relaciones simultáneas cargan sin crash

- **WHEN** una query pide varias relaciones a la vez vía el nodo `relations` del DSL
- **THEN** todas se cargan correctamente y no se lanza el error `targetTable`

#### Scenario: El test reproduce el crash antes del fix

- **WHEN** se ejecuta el test de reproducción contra el motor sin el fix
- **THEN** falla con el crash `targetTable`, y pasa una vez aplicado el fix (no tautológico)

### Requirement: Simetría del guard `assertSingleColumnJoin` / `collectNeededRelations`

El motor Drizzle SHALL gatear `assertSingleColumnJoin` de forma simétrica a `collectNeededRelations`, de modo que la validación de join multi-columna y la recolección de relaciones necesarias operen sobre el mismo conjunto de relaciones. MUST NO existir un camino en el que una relación se recolecte pero no se valide (o al revés).

#### Scenario: El guard y la recolección ven el mismo conjunto de relaciones

- **WHEN** una query requiere joins de relación resueltos por el core-fallback
- **THEN** cada relación recolectada como necesaria pasa por el guard de join, y ninguna queda sin validar

### Requirement: Coerción numérica en el camino de agregación agrupada

El motor Drizzle SHALL coercer a número los resultados de agregación (`sum`/`avg`, y `max`/`min` sobre columnas numéricas) también en el camino de agregación con `groupBy`, no solo en los métodos de puerto `max`/`min`/`sum`. Cierra la limitación (c) de F1 (sin consumidor conocido).

#### Scenario: Un bloque de agregación con `groupBy` devuelve números, no strings del driver

- **WHEN** se ejecuta un bloque de agregación con `groupBy` que incluye `sum`/`avg`
- **THEN** los valores agregados llegan coercidos a `number`, no como strings del driver pg

### Requirement: Suite de specs dedicada a `drizzle-base.repository.ts`

El paquete SHALL incorporar una suite de specs dedicada (`drizzle-base.repository.spec.ts`) que ejercite directamente la lógica del base repo — core-fallback, `resolveRelationsContext`, `resolveRelationJoins`, `attachRelations` y el conteo distinct de `paginate()` — en vez de cubrirla solo indirectamente por las subclases. La suite MUST servir de canary de los internals de deep-import (`db._.relations`) que protegen el pin de `drizzle-orm@1.0.0-rc.4`.

#### Scenario: La base repo se cubre directamente

- **WHEN** se corre `pnpm test -- drizzle-base.repository.spec.ts`
- **THEN** ejercita el core-fallback, la resolución de relaciones/joins, el attach y el paginate distinct del base repo, con el `db` mockeado (sin Postgres vivo)

### Requirement: Re-documentación de las limitaciones permanentes

El diseño del motor SHALL re-etiquetar como limitaciones PERMANENTES (no bugs abiertos) los gaps sin retorno razonable: order-by-relation TO-MANY (limitación (a) de F1, ya guardada por rechazo descriptivo en F4), `keysetPaginate`/`getRaw` (gap (e) de F1, cero consumidores), y la auditoría UPSERTED con `oldValue`/`newValue` vacíos (nota de paridad de F1, sin consumidor de los deltas). MUST NO implementarse en F5.

#### Scenario: Las limitaciones permanentes quedan documentadas como tales

- **WHEN** se revisa la documentación de limitaciones del motor tras F5
- **THEN** order-by-relation to-many, keyset/getRaw y UPSERTED old/new figuran como limitaciones permanentes con su justificación, no como deuda abierta

#### Scenario: order-by-relation to-many sigue rechazándose con error descriptivo

- **WHEN** una query ordena por una dot-path que nombra una relación TO-MANY
- **THEN** se rechaza con el error descriptivo que cita la duplicación de padres (guard heredado de F4), no un throw opaco
